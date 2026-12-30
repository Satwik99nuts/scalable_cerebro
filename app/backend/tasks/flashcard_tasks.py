import asyncio
from typing import Dict, Any

from app.backend.celery_app import celery_app
from app.models.database import SessionLocal
from app.models.student import Student
from app.models.flashcard import Flashcard
from app.learning.flashcard_engine import generate_flashcards_from_text, initialize_fsrs_card
from app.logger import get_logger

log = get_logger("backend.tasks.flashcard")

@celery_app.task(bind=True, name="generate_flashcards")
def generate_flashcards_task(self, filename: str, count: int, question_type: str, student_id: int) -> Dict[str, Any]:
    """
    Background job to generate flashcards from a specific document.
    """
    log.info(f"Task {self.request.id} started: Generating {count} flashcards for {filename}")
    
    # Establish a fresh DB session for the worker
    db = SessionLocal()
    try:
        student = db.get(Student, student_id)
        if not student:
            return {"status": "error", "message": "No student profile found"}
            
        from app.rag import vector_store
        # Get chunks from vector store synchronously
        results = vector_store._col.get(where={"source": filename})
        if not results or not results["documents"]:
            return {"status": "error", "message": f"Document '{filename}' not found in vector store"}
            
        docs = results["documents"]
        num_chunks = len(docs)
        
        if num_chunks <= 10:
            sample_chunks = docs
        else:
            step = num_chunks // 6
            sample_chunks = docs[:2] + docs[2:-2:step] + docs[-2:]
            
        sample_text = "\n\n".join(sample_chunks)
        topic_name = f"Key Concepts in {filename}"
        
        # Call the async function using asyncio
        cards_data = asyncio.run(
            generate_flashcards_from_text(
                sample_text, 
                topic_name, 
                card_count=count, 
                question_type=question_type
            )
        )
        
        if not cards_data:
            return {"status": "error", "message": "AI could not extract flashcards from chunks"}
            
        new_cards = []
        for card in cards_data:
            fsrs_card = initialize_fsrs_card()
            new_card = Flashcard(
                student_id=student.id,
                source_file=filename,
                front=card.front,
                back=card.back,
                state=fsrs_card.state.value,
                difficulty=fsrs_card.difficulty or 0.0,
                stability=fsrs_card.stability or 0.0,
                due_date=fsrs_card.due,
                last_review=fsrs_card.last_review
            )
            db.add(new_card)
            new_cards.append({
                "front": card.front,
                "back": card.back
            })
            
        db.commit()
        log.info(f"Task {self.request.id} finished: saved {len(new_cards)} flashcards")
        return {"status": "success", "generated_count": len(new_cards), "cards": new_cards}
    
    except Exception as e:
        db.rollback()
        log.error(f"Task {self.request.id} failed: {e}")
        return {"status": "error", "message": str(e)}
    finally:
        db.close()
