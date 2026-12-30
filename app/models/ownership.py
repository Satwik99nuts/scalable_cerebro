"""Separate ownership tables; do not claim legacy unverified data."""
from sqlalchemy import Column, String, Integer, ForeignKey
from sqlalchemy.exc import IntegrityError
from app.models.database import Base
from app.models.student import Student

class StudentOwner(Base):
    __tablename__ = "verified_student_owners"
    owner = Column(String, primary_key=True)
    student_id = Column(Integer, ForeignKey("students.id"), unique=True, nullable=False)

class TaskOwner(Base):
    __tablename__ = "verified_task_owners"
    task_id = Column(String, primary_key=True)
    owner = Column(String, nullable=False, index=True)

def owned_student(db, user_id):
    row = db.get(StudentOwner, user_id)
    if row:
        return db.get(Student, row.student_id)
    try:
        student = Student(name="Student", interests=[], current_subject="High School Physics")
        db.add(student)
        db.flush()
        db.add(StudentOwner(owner=user_id, student_id=student.id))
        db.commit()
        return student
    except IntegrityError:
        db.rollback()
        row = db.get(StudentOwner, user_id)
        if row is None:
            raise
        return db.get(Student, row.student_id)


class FlashcardSchedule(Base):
    # Separate mapping avoids altering existing flashcards table in place.
    __tablename__ = "verified_flashcard_schedules"
    card_id = Column(Integer, ForeignKey("flashcards.id"), primary_key=True)
    step = Column(Integer, nullable=True)
