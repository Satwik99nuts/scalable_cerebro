import os
import uuid
import asyncio
from contextlib import asynccontextmanager
from typing import List
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, UploadFile, File, HTTPException, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.models.database import engine, Base, get_db, SessionLocal
import app.models.student
import app.models.topic
import app.models.flashcard

from app.logger import get_logger
from app.backend.llm_client import process_chat
from app.ingestion.chunker import ingest

log = get_logger("backend.main")

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        from app.models.student import Student
        if not db.query(Student).first():
            db.add(Student(name="Satwik", interests=["Technology"], current_subject="AI Learning"))
            db.commit()
    yield

app = FastAPI(title="CereBro Learning API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1",
        "http://localhost",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "https://scalable-cerebro.vercel.app",
    ],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SettingsUpdate(BaseModel):
    groq_model: str = None
    tts_rate: str = None
    tts_voice: str = None

@app.get("/health")
async def health_check():
    return {"status": "ok"}

@app.post("/upload")
async def upload_documents(files: List[UploadFile] = File(...)):
    """Accepts documents, saves them to Cloud Storage, and queues background ingestion (with local fallback)."""
    task_ids = []
    try:
        from app.backend.storage import supabase, upload_file_to_cloud
        use_cloud = bool(supabase)
        
        for file in files:
            original_name = file.filename
            file_bytes = await file.read()
            
            if use_cloud:
                try:
                    from app.backend.tasks.ingest_tasks import ingest_document_task
                    upload_file_to_cloud(file_bytes, original_name)
                    task = ingest_document_task.delay(original_name, original_name)
                    task_ids.append({"filename": original_name, "task_id": task.id})
                    continue
                except Exception as cloud_err:
                    log.warning(f"Cloud ingestion unavailable ({cloud_err}), falling back to direct ingestion.")

            # Local fallback: save temp file and ingest directly
            from pathlib import Path
            temp_dir = Path("temp_uploads")
            temp_dir.mkdir(parents=True, exist_ok=True)
            temp_file = temp_dir / original_name
            with open(temp_file, "wb") as f:
                f.write(file_bytes)

            try:
                chunks = await asyncio.to_thread(ingest, str(temp_file), original_filename=original_name)
                task_ids.append({"filename": original_name, "status": "completed", "chunks": chunks})
            finally:
                if temp_file.exists():
                    try:
                        temp_file.unlink(missing_ok=True)
                    except Exception:
                        pass

        return {"status": "success" if not use_cloud else "processing", "tasks": task_ids}
    except Exception as e:
        log.error("Upload dispatcher failed: %s", e)
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/documents")
async def list_documents():
    """Returns the list of ingested, persisted documents."""
    from app.ingestion.chunker import _load_registry
    return {"documents": list(_load_registry())}

@app.delete("/documents/{filename:path}")
async def delete_document(filename: str):
    """Deletes a document from ChromaDB and the ingested registry."""
    from app.rag import vector_store
    from app.ingestion.chunker import _load_registry, _save_registry

    try:
        # Delete from ChromaDB
        vector_store._col.delete(where={"source": filename})
        log.info("Deleted chunks for '%s' from vector store", filename)

        # Remove from ingested tracking registry
        registry = _load_registry()
        if filename in registry:
            registry.remove(filename)
            _save_registry(registry)
            log.info("Removed '%s' from ingestion registry", filename)

        return {"status": "success", "deleted": filename}
    except Exception as e:
        log.error("Failed to delete document '%s': %s", filename, e)
        raise HTTPException(status_code=500, detail=str(e))

# ── Voice Assistant Endpoints (STUB) ──────────────────────────────────────────

@app.get("/voice/status")
async def get_voice_status():
    return {"listening": False, "status": "not_implemented"}

@app.post("/voice/start")
async def start_voice():
    return {"status": "not_implemented"}

@app.post("/voice/stop")
async def stop_voice():
    return {"status": "not_implemented"}

@app.websocket("/voice/ws")
async def voice_ws_mock(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        pass

# ── Educational Endpoints ────────────────────────────────────────────────────

from app.models.student import Student

class StudentProfileUpdate(BaseModel):
    name: str = None
    interests: list = None
    current_subject: str = None

@app.post("/student/profile")
async def create_student_profile(profile: StudentProfileUpdate, db: Session = Depends(get_db)):
    student = db.query(Student).first()
    if not student:
        student = Student(name=profile.name or "Student", interests=profile.interests or [], current_subject=profile.current_subject or "High School Physics")
        db.add(student)
    else:
        if profile.name is not None: student.name = profile.name
        if profile.interests is not None: student.interests = profile.interests
        if profile.current_subject is not None: student.current_subject = profile.current_subject
    db.commit()
    db.refresh(student)
    return {"status": "success", "student": {"name": student.name, "interests": student.interests, "current_subject": student.current_subject}}

@app.get("/student/profile")
async def get_student_profile(db: Session = Depends(get_db)):
    student = db.query(Student).first()
    if not student:
        return {"name": "Student", "interests": ["coding", "gaming"], "current_subject": "High School Physics", "study_streak": 0}
    return {
        "name": student.name,
        "interests": student.interests,
        "current_subject": student.current_subject,
        "study_streak": student.study_streak
    }

@app.post("/diagnostic/start")
async def start_diagnostic(filename: str | None = None, db: Session = Depends(get_db)):
    from app.learning.diagnostic import generate_diagnostic_quiz
    from app.learning.curriculum_generator import generate_curriculum, generate_curriculum_from_document
    
    if filename:
        data = await generate_curriculum_from_document(filename)
    else:
        student = db.query(Student).first()
        subject = student.current_subject if student else "High School Physics"
        data = await generate_curriculum(subject)
        
    quiz = await generate_diagnostic_quiz(data["subject"], data["topics"])
    return quiz

def _update_streak_and_time(student, db: Session, minutes=5):
    from datetime import datetime, timezone
    if student:
        now = datetime.now(timezone.utc)
        student.total_study_time = (student.total_study_time or 0) + minutes
        
        if not student.last_study_date:
            student.study_streak = 1
        else:
            last = student.last_study_date
            if last.tzinfo is None:
                last = last.replace(tzinfo=timezone.utc)
            delta = now.date() - last.date()
            if delta.days == 1:
                student.study_streak = (student.study_streak or 0) + 1
            elif delta.days > 1:
                student.study_streak = 1
        
        student.last_study_date = now
        db.commit()

@app.post("/diagnostic/submit")
async def submit_diagnostic(request: Request, filename: str | None = None, db: Session = Depends(get_db)):
    from app.learning.diagnostic import analyze_diagnostic_results
    from app.learning.curriculum_generator import generate_curriculum, generate_curriculum_from_document
    
    if filename:
        data = await generate_curriculum_from_document(filename)
    else:
        student = db.query(Student).first()
        subject = student.current_subject if student else "High School Physics"
        data = await generate_curriculum(subject)
        
    topics_list = [t["name"] for t in data["topics"]]
    
    try:
        req_data = await request.json()
    except:
        req_data = {}
        
    mastery = analyze_diagnostic_results(req_data.get("answers", []), topics_list)
    
    student = db.query(Student).first()
    if student:
        current_mastery = dict(student.mastery_scores or {})
        current_mastery.update(mastery)
        student.mastery_scores = current_mastery
        student.current_subject = data["subject"]
        _update_streak_and_time(student, db, minutes=10)
        db.commit()
    
    return {"status": "success", "mastery_updated": mastery}

@app.get("/learning-path")
async def get_learning_path(filename: str | None = None, db: Session = Depends(get_db)):
    from app.learning.learning_path import generate_personalized_path
    from app.learning.curriculum_generator import generate_curriculum, generate_curriculum_from_document
    
    if filename:
        data = await generate_curriculum_from_document(filename)
    else:
        student = db.query(Student).first()
        subject = student.current_subject if student else "High School Physics"
        data = await generate_curriculum(subject)
    
    student = db.query(Student).first()
    
    mastery = student.mastery_scores if student and student.mastery_scores else {}
    
    path = generate_personalized_path(data["topics"], mastery)
    return {"path": path, "subject": data["subject"]}


class SubjectExploreRequest(BaseModel):
    subject: str

@app.post("/subject/explore")
async def explore_subject(request: SubjectExploreRequest):
    """Generate a rich exploration overview for any subject using Groq."""
    import json
    from pathlib import Path
    from app.backend.gateway import gateway_acompletion
    from app.config import GROQ_MODEL

    subject = request.subject.strip()
    if not subject:
        raise HTTPException(status_code=400, detail="Subject is required")

    # Check cache first
    cache_dir = Path("app/learning/topic_data")
    cache_dir.mkdir(parents=True, exist_ok=True)
    safe_name = "".join(c if c.isalnum() else "_" for c in subject.lower())
    cache_file = cache_dir / f"explore_{safe_name}.json"

    if cache_file.exists():
        try:
            with open(cache_file, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass



    prompt = f"""You are an expert educator and curriculum designer. A student wants to explore and understand the subject: "{subject}".

Generate a comprehensive, engaging overview. You MUST return ONLY a valid JSON object (no markdown, no comments) matching the exact structure below:

{{
  "subject": "{subject}",
  "description": "A 2-3 sentence engaging overview of what this subject is about and why it matters.",
  "key_concepts": [
    {{
      "name": "Concept Name",
      "description": "1-sentence explanation of this core concept",
      "icon_hint": "one of: atom, brain, code, flask, globe, chart, layers, zap, book, puzzle"
    }}
  ],
  "subtopics": [
    {{
      "name": "Subtopic Name",
      "description": "1-sentence description",
      "why_important": "1-sentence on why this matters",
      "bloom_level": 1,
      "prerequisites": []
    }}
  ],
  "real_world_applications": [
    {{
      "title": "Application Title",
      "description": "1-2 sentence description of the real-world use case"
    }}
  ],
  "focus_areas": [
    {{
      "name": "Focus Area Name",
      "description": "What this learning path covers",
      "icon_hint": "one of: book, brain, target, trophy, code, flask"
    }}
  ]
}}

Rules:
- Generate 4-6 key_concepts
- Generate 6-10 subtopics ordered from beginner to advanced
- bloom_level is an integer 1-6 (remember, understand, apply, analyze, evaluate, create)
- Generate 3-4 real_world_applications
- Generate 3-5 focus_areas like: "Theory Deep-Dive", "Exam Preparation", "Hands-On Practice", "Problem Solving", "Research & Beyond"
"""

    try:
        response = await gateway_acompletion(
            messages=[{"role": "user", "content": prompt}],
            model=GROQ_MODEL,
            temperature=0.4,
            response_format={"type": "json_object"}
        )
        data = json.loads(response.choices[0].message.content)

        # Cache for future use
        with open(cache_file, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)

        return data
    except Exception as e:
        log.error("Failed to generate subject exploration for '%s': %s", subject, e)
        raise HTTPException(status_code=500, detail=f"Failed to generate exploration: {str(e)}")


@app.post("/quiz/generate")
async def generate_quiz(request: Request, db: Session = Depends(get_db)):
    from app.learning.adaptive_quiz import generate_adaptive_question, AdaptiveQuizContext
    try:
        req_data = await request.json()
        topic_name = req_data.get("topic", "Units & Measurements")
    except:
        topic_name = "Units & Measurements"
        
    student = db.query(Student).first()
    current_mastery = student.mastery_scores.get(topic_name, 0.0) if student and student.mastery_scores else 0.0
    
    context = AdaptiveQuizContext(topic_name=topic_name, current_mastery=current_mastery)
    question = await generate_adaptive_question(context)
    
    if question:
        return {"status": "success", "question": question.model_dump()}
    else:
        return {"status": "error", "message": "Failed to generate question"}

@app.post("/quiz/submit")
async def submit_quiz(request: Request, db: Session = Depends(get_db)):
    from app.learning.adaptive_quiz import update_mastery
    try:
        req_data = await request.json()
    except:
        return {"status": "error"}
        
    topic_name = req_data.get("topic")
    is_correct = req_data.get("is_correct", False)
    difficulty = req_data.get("difficulty", 0.5)
    
    student = db.query(Student).first()
    if student and topic_name:
        current_mastery = student.mastery_scores.get(topic_name, 0.0) if student.mastery_scores else 0.0
        new_mastery = update_mastery(current_mastery, difficulty, is_correct)
        
        mastery_dict = dict(student.mastery_scores or {})
        mastery_dict[topic_name] = new_mastery
        student.mastery_scores = mastery_dict
        _update_streak_and_time(student, db, minutes=2)
        db.commit()
        return {"status": "success", "new_mastery": new_mastery}
        
    return {"status": "error", "message": "Student or topic not found"}

from datetime import datetime, timezone
from app.models.flashcard import Flashcard
from fsrs import Card as FSRSCard, State

@app.get("/flashcards/due")
async def get_due_flashcards(filename: str | None = None, db: Session = Depends(get_db)):
    try:
        student = db.query(Student).first()
        if not student:
            return {"cards": []}
        
        now = datetime.now(timezone.utc)
        query = db.query(Flashcard).filter(
            Flashcard.student_id == student.id,
            Flashcard.due_date <= now
        )
        if filename:
            query = query.filter(Flashcard.source_file == filename)
            
        due_cards = query.limit(20).all()
        
        cards_out = []
        for c in due_cards:
            cards_out.append({
                "id": c.id,
                "front": c.front,
                "back": c.back,
                "topic_id": getattr(c, "topic_id", None),
                "due": c.due_date.isoformat() if c.due_date else None,
                "reps": c.reps,
                "state": c.state
            })
        return {"cards": cards_out}
    except Exception as e:
        log.error("Error fetching due flashcards: %s", e, exc_info=True)
        return {"cards": []}

@app.post("/flashcards/generate")
async def generate_file_flashcards(filename: str, count: int = 5, question_type: str = "short", db: Session = Depends(get_db)):
    FREE_LIMIT = 5
    if count > FREE_LIMIT:
        return {"status": "upgrade_required", "message": f"Free tier supports up to {FREE_LIMIT} cards per generation. Upgrade to CereBro Pro!", "limit": FREE_LIMIT}
    
    count = max(1, min(count, FREE_LIMIT))
    if question_type not in ("short", "long", "tricky"):
        question_type = "short"
    
    student = db.query(Student).first()
    if not student:
        return {"status": "error", "message": "No student profile found"}
        
    log.info("Queueing flashcard task for document: %s", filename)
    from app.backend.tasks.flashcard_tasks import generate_flashcards_task
    
    # Dispatch background job
    task = generate_flashcards_task.delay(filename, count, question_type)
    return {"status": "processing", "task_id": task.id}

@app.get("/tasks/status/{task_id}")
async def get_task_status(task_id: str):
    """Common endpoint to poll the status of any Celery task by ID."""
    try:
        from celery.result import AsyncResult
        from app.backend.celery_app import celery_app
        
        result = AsyncResult(task_id, app=celery_app)
        
        state = result.state
        details = result.info
        
        response = {
            "task_id": task_id,
            "status": state
        }
        
        if state == "SUCCESS":
            response["result"] = details
        elif state == "FAILURE":
            response["result"] = str(details)
            
        return response
    except Exception as e:
        log.error("Failed to retrieve task status: %s", e)
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/flashcards/review")
async def review_flashcard_endpoint(request: Request, db: Session = Depends(get_db)):
    from app.learning.flashcard_engine import review_flashcard
    try:
        req_data = await request.json()
    except:
        return {"status": "error"}
    
    card_id = req_data.get("id")
    rating = req_data.get("rating", "good")
    
    db_card = db.query(Flashcard).filter(Flashcard.id == card_id).first()
    if not db_card:
        return {"status": "error", "message": "Card not found"}
        
    fsrs_card = FSRSCard()
    fsrs_card.due = db_card.due_date.replace(tzinfo=timezone.utc) if db_card.due_date else datetime.now(timezone.utc)
    fsrs_card.state = State(db_card.state)
    fsrs_card.difficulty = db_card.difficulty
    fsrs_card.stability = db_card.stability
    fsrs_card.reps = db_card.reps
    fsrs_card.lapses = db_card.lapses
    fsrs_card.last_review = db_card.last_review.replace(tzinfo=timezone.utc) if db_card.last_review else None
    
    updated_fsrs_card = review_flashcard(fsrs_card, rating)
    
    db_card.due_date = updated_fsrs_card.due
    db_card.state = updated_fsrs_card.state.value
    db_card.difficulty = updated_fsrs_card.difficulty
    db_card.stability = updated_fsrs_card.stability
    db_card.reps = updated_fsrs_card.reps
    db_card.lapses = updated_fsrs_card.lapses
    db_card.last_review = updated_fsrs_card.last_review
    
    student = db.query(Student).first()
    _update_streak_and_time(student, db, minutes=1)
    db.commit()
    return {"status": "success", "next_due": db_card.due_date.isoformat()}

@app.get("/dashboard/progress")
async def get_dashboard_progress(filename: str | None = None, db: Session = Depends(get_db)):
    from app.learning.curriculum_generator import generate_curriculum_from_document, generate_curriculum
    
    student = db.query(Student).first()
    if not student:
        return {"mastery": {}, "study_streak": 0}
        
    mastery = student.mastery_scores or {}
    subject = student.current_subject
    
    if filename:
        data = await generate_curriculum_from_document(filename)
        subject = filename
        if data and "topics" in data:
            doc_topics = [t["name"] for t in data["topics"]]
            mastery = {k: mastery.get(k, 0.0) for k in doc_topics}
        else:
            mastery = {}
    else:
        subject = subject or "High School Physics"
        data = await generate_curriculum(subject)
        if data and "topics" in data:
            doc_topics = [t["name"] for t in data["topics"]]
            mastery = {k: mastery.get(k, 0.0) for k in doc_topics}
            
    return {
        "mastery": mastery,
        "study_streak": student.study_streak,
        "total_study_time": student.total_study_time,
        "subject": subject
    }

@app.get("/dashboard/parent")
async def get_parent_view(db: Session = Depends(get_db)):
    student = db.query(Student).first()
    if not student:
        return {"summary": "No student data available."}
        
    mastered = sum(1 for m in (student.mastery_scores or {}).values() if m >= 0.8)
    in_progress = sum(1 for m in (student.mastery_scores or {}).values() if 0 < m < 0.8)
    
    return {
        "summary": f"Student is maintaining a {student.study_streak}-day streak.",
        "mastered_topics": mastered,
        "in_progress_topics": in_progress,
        "total_study_time_mins": student.total_study_time // 60 if student.total_study_time else 0
    }


# ── Chat Session Management ──────────────────────────────────────────────────

@app.get("/sessions")
async def get_sessions(request: Request):
    """Returns chat sessions for the authenticated user only."""
    user_id = request.headers.get("X-User-Id") or None
    from app.memory.storage import list_sessions
    return {"sessions": list_sessions(user_id=user_id)}

@app.get("/sessions/{session_id}")
async def get_session(session_id: str, request: Request):
    """Returns a specific chat session with its messages."""
    user_id = request.headers.get("X-User-Id") or None
    from app.memory.storage import load_session
    session = load_session(session_id, user_id=user_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session

@app.delete("/sessions/{session_id}")
async def delete_chat_session(session_id: str, request: Request):
    """Deletes a chat session."""
    user_id = request.headers.get("X-User-Id") or None
    from app.memory.storage import delete_session
    delete_session(session_id, user_id=user_id)
    return {"status": "success"}

@app.put("/sessions/{session_id}")
async def rename_chat_session(session_id: str, request: Request):
    """Renames a chat session."""
    user_id = request.headers.get("X-User-Id") or None
    data = await request.json()
    new_title = data.get("title")
    if not new_title:
        raise HTTPException(status_code=400, detail="Title is required")
    from app.memory.storage import rename_session
    rename_session(session_id, new_title, user_id=user_id)
    return {"status": "success"}


@app.post("/dashboard/mastery/increment")
async def increment_mastery(topic_id: str, amount: float = 0.2, db: Session = Depends(get_db)):
    from app.models.student import Student
    student = db.query(Student).first()
    if not student:
        raise HTTPException(status_code=404, detail="No student profile found")
    
    scores = student.mastery_scores or {}
    current = scores.get(topic_id, 0.0)
    scores[topic_id] = min(1.0, current + amount)
    
    # Reassign to trigger SQLAlchemy JSON mutation tracker
    student.mastery_scores = dict(scores)
    db.commit()
    
    return {"status": "success", "topic_id": topic_id, "new_score": scores[topic_id]}


# ── Study Group (Multi-Agent) Endpoint ────────────────────────────────────────

@app.websocket("/study-group/stream")
async def study_group_stream(websocket: WebSocket):
    """Multi-agent study group chat using LangGraph orchestration."""
    await websocket.accept()
    log.info("Study Group WebSocket connected.")

    try:
        while True:
            data = await websocket.receive_json()
            question = data.get("question", "")
            history = data.get("history", [])
            session_id = data.get("session_id")
            user_id = data.get("user_id") or None
            attached_documents = data.get("attached_documents") or []

            if not question:
                continue

            log.info("Study Group query: %s (docs: %s)", question, attached_documents)

            import json as _json

            try:
                from app.orchestration.study_group import study_group_app
                from langchain_core.messages import HumanMessage, AIMessage

                # Gather RAG context for the agents
                context_docs = ""
                try:
                    from app.rag import vector_store
                    from app.tools.query_rewriter import rewrite_query
                    if vector_store.count() > 0:
                        search_query = await rewrite_query(question, history)
                        source_filter = attached_documents if attached_documents else None
                        from app.rag import retrieve_context
                        results = retrieve_context(search_query, source_filter=source_filter)
                        if results:
                            context_docs = "\n\n".join(r["text"] for r in results)
                except Exception as e:
                    log.warning("Study Group RAG failed: %s", e)

                # Build the initial state
                lc_messages = []
                for m in history[-6:]:
                    if m["role"] == "user":
                        lc_messages.append(HumanMessage(content=m["content"]))
                    else:
                        lc_messages.append(AIMessage(content=m["content"]))
                lc_messages.append(HumanMessage(content=question))

                initial_state = {
                    "messages": lc_messages,
                    "context_docs": context_docs,
                    "next_speaker": "",
                    "turn_count": 0,
                }

                # Run the graph and stream each agent's response
                full_responses = []
                result = await study_group_app.ainvoke(initial_state)

                for msg in result["messages"]:
                    if isinstance(msg, AIMessage) and msg.content:
                        agent_name = getattr(msg, "name", "Professor") or "Professor"
                        agent_label = f"🎓 **Professor**" if agent_name == "Professor" else f"🙋 **Peer**"
                        formatted = f"{agent_label}\n\n{msg.content}"
                        full_responses.append(formatted)

                        await websocket.send_text(_json.dumps({
                            "type": "agent_message",
                            "agent": agent_name,
                            "content": formatted,
                        }))

                combined_response = "\n\n---\n\n".join(full_responses) if full_responses else "The study group couldn't generate a response. Try again!"

                # Send combined token for the full message
                await websocket.send_text(_json.dumps({
                    "type": "token",
                    "content": combined_response,
                    "model": "LangGraph Study Group • Professor + Peer"
                }))

            except Exception as e:
                log.error("Study Group orchestration failed: %s", e, exc_info=True)
                await websocket.send_text(_json.dumps({
                    "type": "token",
                    "content": f"⚠️ **Study Group Error:** {e}\n\nFalling back to normal chat mode."
                }))

            # Save session + done signal
            try:
                from app.memory.storage import save_session, new_session_id, _make_title
                from app.memory.models import Message as MemMessage

                if not session_id:
                    session_id = new_session_id()
                    title = f"📚 Study Group: {_make_title(question)}"
                else:
                    from app.memory.storage import load_session
                    existing = load_session(session_id)
                    title = existing.get("title", _make_title(question)) if existing else _make_title(question)

                full_messages = [MemMessage(role=m["role"], content=m["content"]) for m in history]
                full_messages.append(MemMessage(role="user", content=question))
                full_messages.append(MemMessage(role="assistant", content=combined_response))
                save_session(session_id, title, full_messages, user_id=user_id)

                await websocket.send_text(_json.dumps({"type": "session_meta", "session_id": session_id}))
            except Exception as e:
                log.error("Failed to save study group session: %s", e)

            await websocket.send_text(_json.dumps({"type": "done"}))

    except WebSocketDisconnect:
        log.info("Study Group WebSocket disconnected.")
    except Exception as e:
        log.error("Study Group WebSocket error: %s", e)


@app.websocket("/chat/stream")
async def chat_stream(websocket: WebSocket):
    await websocket.accept()
    log.info("WebSocket connected.")
    
    try:
        while True:
            data = await websocket.receive_json()
            question = data.get("question", "")
            history = data.get("history", [])
            session_id = data.get("session_id")
            user_id = data.get("user_id") or None
            # Support both single-doc (legacy) and multi-doc selection
            attached_documents = data.get("attached_documents") or []
            if not attached_documents:
                legacy = data.get("attached_document")  # backward compat
                if legacy:
                    attached_documents = [legacy]
            
            if not question:
                continue
                
            log.info("Received query: %s for session: %s (docs: %s)", question, session_id, attached_documents)
            
            # ── Safety Check ──────────────────────────────────────────────
            from app.tools.safety import is_safe_command, safety_warning
            is_safe, reason = is_safe_command(question)
            if not is_safe:
                import json
                warning_msg = safety_warning(question, reason)
                await websocket.send_text(json.dumps({"type": "token", "content": warning_msg}))
                await websocket.send_text(json.dumps({"type": "done"}))
                continue
            
            # Define chunk sender
            async def send_chunk(chunk_str: str):
                await websocket.send_text(chunk_str)
                
            # Process chat and stream back (with optional document scoping)
            source_filter = attached_documents if attached_documents else None
            response_text, _ = await process_chat(question, history, send_chunk, source_filter=source_filter)
            
            # Save the session
            try:
                from app.memory.storage import save_session, new_session_id, _make_title
                from app.memory.models import Message
                
                if not session_id:
                    session_id = new_session_id()
                    title = _make_title(question)
                else:
                    # Keep existing title if we can load it
                    from app.memory.storage import load_session
                    existing = load_session(session_id)
                    title = existing.get("title", _make_title(question)) if existing else _make_title(question)

                # Reconstruct full history list to save
                # The 'history' from UI only contains previous messages
                full_messages = [Message(role=m["role"], content=m["content"]) for m in history]
                full_messages.append(Message(role="user", content=question))
                full_messages.append(Message(role="assistant", content=response_text))
                
                save_session(session_id, title, full_messages, user_id=user_id)
                
                # Let the UI know what the session_id is string
                import json
                await websocket.send_text(json.dumps({"type": "session_meta", "session_id": session_id}))
            except Exception as e:
                log.error("Failed to save session: %s", e)
            
            # Send done signal
            import json
            await websocket.send_text(json.dumps({"type": "done"}))
            
    except WebSocketDisconnect:
        log.info("WebSocket disconnected.")
    except Exception as e:
        log.error("WebSocket error: %s", e)
        import json
        await websocket.send_text(json.dumps({"type": "error", "content": str(e)}))
