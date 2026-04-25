import io
from supabase import create_client, Client
from app.config import SUPABASE_URL, SUPABASE_KEY
from app.logger import get_logger

log = get_logger("backend.storage")

# Only initialize if credentials exist
supabase: Client | None = None
if SUPABASE_URL and SUPABASE_KEY:
    supabase = create_client(SUPABASE_URL, SUPABASE_KEY)
else:
    log.warning("SUPABASE_URL or SUPABASE_KEY is missing. Cloud storage will fail.")

BUCKET_NAME = "cerebro-docs"

def upload_file_to_cloud(file_bytes: bytes, filename: str) -> str:
    """Uploads a file to Supabase Object Storage."""
    if not supabase:
        raise RuntimeError("Cloud storage is not configured.")
        
    try:
        # Check if bucket exists, log warning if not (create_bucket requires service_role which we don't have)
        # Using upsert=True to overwrite if exists
        res = supabase.storage.from_(BUCKET_NAME).upload(
            path=filename,
            file=file_bytes,
            file_options={"cache-control": "3600", "upsert": "true"}
        )
        log.info(f"Successfully uploaded {filename} to Supabase bucket {BUCKET_NAME}.")
        return filename
    except Exception as e:
        log.error(f"Failed to upload {filename} to cloud: {e}")
        raise

def download_file_from_cloud(filename: str) -> io.BytesIO:
    """Downloads a file from Supabase Object Storage into a BytesIO stream."""
    if not supabase:
        raise RuntimeError("Cloud storage is not configured.")
        
    try:
        response = supabase.storage.from_(BUCKET_NAME).download(filename)
        # Assuming download returns the raw bytes
        return io.BytesIO(response)
    except Exception as e:
        log.error(f"Failed to download {filename} from cloud: {e}")
        raise

def delete_file_from_cloud(filename: str) -> bool:
    """Deletes a file from Supabase Object Storage."""
    if not supabase:
        return False
        
    try:
        supabase.storage.from_(BUCKET_NAME).remove([filename])
        log.info(f"Deleted {filename} from cloud bucket.")
        return True
    except Exception as e:
        log.error(f"Failed to delete {filename} from cloud: {e}")
        return False
