"""Bounded single-worker flashcard jobs for deployments without a Redis worker."""
import asyncio
import time
import uuid
from dataclasses import dataclass
from typing import Any
from fastapi import HTTPException

from app.backend.auth import allowed_source
from app.models.database import SessionLocal
from app.models.flashcard import Flashcard
from app.models.ownership import StudentOwner, FlashcardSchedule
from app.logger import get_logger

log = get_logger("backend.local_flashcards")
MAX_ACTIVE = 2
MAX_RECORDS = 100
TTL_SECONDS = 900
JOB_TIMEOUT_SECONDS = 110


@dataclass
class Job:
    owner: str
    state: str = "PENDING"
    result: Any = None
    finished: float = 0.0
    task: asyncio.Task | None = None


# Only accessed on the ASGI event loop. The sole deployed worker owns these records.
_jobs: dict[str, Job] = {}


def _prune():
    now = time.monotonic()
    for task_id, job in list(_jobs.items()):
        if job.finished and now - job.finished > TTL_SECONDS:
            del _jobs[task_id]
    while len(_jobs) >= MAX_RECORDS:
        finished = [(j.finished, key) for key, j in _jobs.items() if j.finished]
        if not finished:
            break
        del _jobs[min(finished)[1]]


def _sample(owner: str, filename: str) -> tuple[str, str]:
    source = allowed_source(owner, filename)
    from app.rag import vector_store
    docs = vector_store._col.get(where={"source": source}, include=["documents"]).get("documents") or []
    if not docs:
        raise HTTPException(404, "Document not found")
    if len(docs) > 12:
        step = max(1, len(docs) // 8)
        docs = docs[:2] + docs[2:-2:step] + docs[-2:]
    text = "\n\n".join(docs)[:9000]
    if not text.strip():
        raise HTTPException(422, "Document has no extractable text")
    return source, text


def _persist(owner: str, filename: str, source: str, student_id: int, cards: list) -> int:
    # Re-check both resource ownership and existence after the model call.
    if allowed_source(owner, filename) != source:
        raise HTTPException(404, "Document not found")
    from app.learning.flashcard_engine import initialize_fsrs_card
    with SessionLocal() as db:
        row = db.get(StudentOwner, owner)
        if not row or row.student_id != student_id:
            raise HTTPException(404, "Student not found")
        try:
            for data in cards:
                card = initialize_fsrs_card()
                record = Flashcard(
                    student_id=student_id, source_file=source,
                    front=data.front, back=data.back, state=card.state.value,
                    difficulty=card.difficulty or 0.0, stability=card.stability or 0.0,
                    due_date=card.due, last_review=card.last_review,
                )
                db.add(record)
                db.flush()
                db.add(FlashcardSchedule(card_id=record.id, step=card.step))
            db.commit()
        except Exception:
            db.rollback()
            raise
    return len(cards)


async def _run(job: Job, filename: str, student_id: int, count: int, question_type: str):
    job.state = "STARTED"
    try:
        async with asyncio.timeout(JOB_TIMEOUT_SECONDS):
            source, text = await asyncio.to_thread(_sample, job.owner, filename)
            # Import/provider initialization must not block the ASGI event loop.
            from importlib import import_module
            engine = await asyncio.to_thread(import_module, "app.learning.flashcard_engine")
            cards = await engine.generate_flashcards_from_text(
                text, f"Key concepts in {filename}", card_count=count, question_type=question_type
            )
            cards = [card for card in cards[:count] if card.front.strip() and card.back.strip()]
            if not cards:
                raise ValueError("No usable flashcards")
        # Do not time out a committing DB worker, because cancelling to_thread
        # cannot abort an ongoing database transaction.
        saved = await asyncio.to_thread(_persist, job.owner, filename, source, student_id, cards)
        job.state = "SUCCESS"
        job.result = {"status": "success", "generated_count": saved}
    except asyncio.CancelledError:
        job.state = "FAILURE"
        job.result = "Generation interrupted. Please retry."
        raise
    except Exception as exc:
        log.warning("Local flashcard generation failed (%s)", type(exc).__name__)
        job.state = "FAILURE"
        job.result = "Could not generate flashcards. Please try again."
    finally:
        job.finished = time.monotonic()
        job.task = None


def start(owner: str, filename: str, student_id: int, count: int, question_type: str) -> str:
    _prune()
    active = [job for job in _jobs.values() if not job.finished]
    if any(job.owner == owner for job in active):
        raise HTTPException(409, "Flashcard generation is already in progress")
    if len(active) >= MAX_ACTIVE or len(_jobs) >= MAX_RECORDS:
        raise HTTPException(503, "Flashcard generation is busy. Please try again.")
    task_id = "local-" + str(uuid.uuid4())
    job = Job(owner=owner)
    _jobs[task_id] = job
    job.task = asyncio.create_task(_run(job, filename, student_id, count, question_type))
    return task_id


def status(owner: str, task_id: str) -> dict:
    _prune()
    job = _jobs.get(task_id)
    if not job or job.owner != owner:
        raise HTTPException(404, "Task not found or expired")
    response = {"task_id": task_id, "status": job.state}
    if job.finished:
        response["result"] = job.result
    return response
