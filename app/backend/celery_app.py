import os
from celery import Celery
from app.config import REDIS_URL
from app.logger import get_logger

log = get_logger("backend.celery")

celery_app = Celery(
    "cerebro_tasks",
    broker=REDIS_URL,
    backend=REDIS_URL,
    include=["app.backend.tasks.ingest_tasks", "app.backend.tasks.flashcard_tasks"]
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    # Avoid blocking worker threads infinitely on LLMs
    task_time_limit=300,        # hard kill at 5 mins
    task_soft_time_limit=240,   # raise SoftTimeLimitExceeded at 4 mins
)

log.info("Celery App Built. Waiting to process tasks...")
