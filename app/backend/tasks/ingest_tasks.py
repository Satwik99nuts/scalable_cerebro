import os
import asyncio
from app.backend.celery_app import celery_app
from app.ingestion.chunker import ingest
from app.logger import get_logger

log = get_logger("backend.tasks.ingest")

@celery_app.task(bind=True, name="ingest_document")
def ingest_document_task(self, cloud_filename: str, original_filename: str):
    """
    Background job to ingest a document from Supabase Cloud Storage.
    """
    log.info(f"Task {self.request.id} started: Downloading '{original_filename}' from cloud...")
    temp_path = f"temp_{original_filename}"
    try:
        from app.backend.storage import download_file_from_cloud
        file_io = download_file_from_cloud(cloud_filename)
        
        # Save temp file for chunker
        with open(temp_path, "wb") as f:
            f.write(file_io.read())
            
        # Run synchronous chunker code on the temp file
        log.info(f"Task {self.request.id}: Extracting text from temp file...")
        try:
            chunks_added = ingest(temp_path, original_filename=original_filename)
        finally:
            # Cleanup temp file reliably
            if os.path.exists(temp_path):
                os.remove(temp_path)
        

            
        if chunks_added == -1:
            return {"status": "error", "reason": "scanned_image_no_text"}

        return {
            "status": "success", 
            "original_filename": original_filename, 
            "chunks_added": chunks_added
        }
    except Exception as e:
        log.error(f"Task {self.request.id} failed: {e}")
        return {"status": "error", "reason": str(e)}
