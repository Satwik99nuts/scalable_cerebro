import os
from dotenv import load_dotenv

load_dotenv()

# ─── LLM Gateway & Providers ───────────────────────────────────────────────────
GROQ_API_KEY       = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL         = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
GEMINI_API_KEY     = os.getenv("GEMINI_API_KEY", "")
OPENAI_API_KEY     = os.getenv("OPENAI_API_KEY", "")
GATEWAY_ROUTING_STRATEGY = os.getenv("GATEWAY_ROUTING_STRATEGY", "latency-based-routing")

# ─── Memory ──────────────────────────────────────────────────────────────────
MAX_HISTORY_TURNS  = int(os.getenv("MAX_HISTORY_TURNS", "10"))

# ─── Vector Store ─────────────────────────────────────────────────────────────
CHROMA_PATH        = os.getenv("CHROMA_PATH", "chroma_db")
CHROMA_COLLECTION  = os.getenv("CHROMA_COLLECTION", "assistant_docs")

# ─── Voice ────────────────────────────────────────────────────────────────────
TTS_RATE           = int(os.getenv("TTS_RATE", "170"))
TTS_VOICE          = os.getenv("TTS_VOICE", "")
SPEECH_LANGUAGE    = os.getenv("SPEECH_LANGUAGE", "en-in")

# ─── Logging ──────────────────────────────────────────────────────────────────
LOG_LEVEL          = os.getenv("LOG_LEVEL", "INFO")
LOG_FILE           = os.getenv("LOG_FILE", "logs/assistant.log")

# ─── Database ─────────────────────────────────────────────────────────────────
DATABASE_URL       = os.getenv("DATABASE_URL")
if not DATABASE_URL and SUPABASE_URL:
    # If using Supabase but no direct DB URL, we can't easily guess it, but we can assume user provides DATABASE_URL
    pass
if not DATABASE_URL:
    DATABASE_URL = "sqlite:///./cerebro.db"

DEFAULT_SUBJECT    = os.getenv("DEFAULT_SUBJECT", "High School Physics")

# ─── Background Jobs / Celery ─────────────────────────────────────────────────
REDIS_URL          = os.getenv("REDIS_URL", "redis://localhost:6379/0")

# ─── Supabase Cloud Storage ───────────────────────────────────────────────────
SUPABASE_URL       = os.getenv("SUPABASE_URL")
SUPABASE_KEY       = os.getenv("SUPABASE_KEY")
