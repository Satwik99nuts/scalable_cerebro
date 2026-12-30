"""
Chat session storage — ChatGPT-style.
Each conversation is saved as its own JSON file in chat_sessions/<user_id>/.
Files are named by session UUID and contain a title + messages.
"""
import json
import os
import uuid
import re
from datetime import datetime
from typing import List, Optional

from app.logger import get_logger
from app.memory.models import Message

log = get_logger("storage")

SESSIONS_DIR = "chat_sessions"
ANONYMOUS_USER = "anonymous"


def _user_dir(user_id: Optional[str] = None) -> str:
    """Returns the directory for a given user's sessions."""
    uid = (user_id or ANONYMOUS_USER).strip() or ANONYMOUS_USER
    if not re.fullmatch(r"[A-Za-z0-9_-]+", uid):
        raise ValueError("Invalid session owner")
    return os.path.join(SESSIONS_DIR, uid)


def _ensure_dir(user_id: Optional[str] = None) -> None:
    os.makedirs(_user_dir(user_id), exist_ok=True)


# ── Session file helpers ────────────────────────────────────────────────────

def session_path(session_id: str, user_id: Optional[str] = None) -> str:
    if not re.fullmatch(r"[A-Za-z0-9_-]+", session_id):
        raise ValueError("Invalid session identifier")
    return os.path.join(_user_dir(user_id), f"{session_id}.json")


def new_session_id() -> str:
    return str(uuid.uuid4())


def _make_title(first_user_message: str) -> str:
    """Generate a short, readable title from the first user message."""
    clean = re.sub(r"[^\w\s]", "", first_user_message).strip()
    words = clean.split()
    title = " ".join(words[:8])
    if len(title) > 50:
        title = title[:47] + "…"
    return title.title() if title else "Untitled Chat"


# ── Save / load ──────────────────────────────────────────────────────────────

def save_session(session_id: str, title: str, messages: List[Message], attached_document: Optional[str] = None, user_id: Optional[str] = None) -> None:
    """Save the full session (title + messages + docs) to its JSON file."""
    _ensure_dir(user_id)
    data = {
        "id":         session_id,
        "title":      title,
        "updated_at": datetime.now().isoformat(),
        "attached_document": attached_document,
        "user_id":    user_id or ANONYMOUS_USER,
        "messages":   [{"role": m.role, "content": m.content} for m in messages],
    }
    try:
        json_data = json.dumps(data, indent=2, ensure_ascii=False)
        from app.config import SUPABASE_URL
        if SUPABASE_URL:
            from app.backend.storage import supabase
            if supabase:
                supabase.storage.from_("cerebro-docs").upload(
                    path=f"chat_sessions/{user_id or ANONYMOUS_USER}/{session_id}.json",
                    file=json_data.encode("utf-8"),
                    file_options={"cache-control": "3600", "upsert": "true"}
                )
                log.info("Saved session %s to Supabase cloud.", session_id)

        # Always save locally as fallback/cache
        with open(session_path(session_id, user_id), "w", encoding="utf-8") as f:
            f.write(json_data)
    except Exception as e:
        log.error("Failed to save session %s: %s", session_id, e)


def load_session(session_id: str, user_id: Optional[str] = None) -> Optional[dict]:
    """Load a session dict {id, title, updated_at, messages: [Message]}."""
    path = session_path(session_id, user_id)
    if not os.path.exists(path):
        from app.config import SUPABASE_URL
        if SUPABASE_URL:
            from app.backend.storage import download_file_from_cloud
            try:
                cloud_path = f"chat_sessions/{user_id or ANONYMOUS_USER}/{session_id}.json"
                file_io = download_file_from_cloud(cloud_path)
                data = json.loads(file_io.read().decode("utf-8"))
                # Save locally for future use
                _ensure_dir(user_id)
                with open(path, "w", encoding="utf-8") as f:
                    json.dump(data, f, indent=2, ensure_ascii=False)
            except Exception as e:
                log.warning("Could not find session %s in cloud: %s", session_id, e)
                return None
        else:
            return None
    else:
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
        except Exception as e:
            log.error("Failed to load local session %s: %s", session_id, e)
            return None
            
    try:
        data["messages"] = [
            Message(role=m["role"], content=m["content"])
            for m in data.get("messages", [])
            if "role" in m and "content" in m
        ]
        return data
    except Exception as e:
        log.error("Failed to load session %s: %s", session_id, e)
        return None


def list_sessions(user_id: Optional[str] = None) -> List[dict]:
    """Return sessions for a specific user sorted newest-first."""
    user_dir = _user_dir(user_id)
    os.makedirs(user_dir, exist_ok=True)
    results = []
    for fname in os.listdir(user_dir):
        if not fname.endswith(".json"):
            continue
        path = os.path.join(user_dir, fname)
        try:
            with open(path, "r", encoding="utf-8") as f:
                data = json.load(f)
            results.append({
                "id":         data.get("id", fname[:-5]),
                "title":      data.get("title", "Untitled Chat"),
                "updated_at": data.get("updated_at", ""),
                "attached_document": data.get("attached_document"),
            })
        except Exception:
            pass
    results.sort(key=lambda x: x["updated_at"], reverse=True)
    return results


def delete_session(session_id: str, user_id: Optional[str] = None) -> None:
    path = session_path(session_id, user_id)
    try:
        from app.config import SUPABASE_URL
        if SUPABASE_URL:
            from app.backend.storage import delete_file_from_cloud
            if not delete_file_from_cloud(f"chat_sessions/{user_id or ANONYMOUS_USER}/{session_id}.json"):
                raise RuntimeError("Could not delete cloud session")
        if os.path.exists(path):
            os.remove(path)
    except Exception as e:
        log.error("Failed to delete session %s: %s", session_id, e)


def rename_session(session_id: str, new_title: str, user_id: Optional[str] = None) -> None:
    path = session_path(session_id, user_id)
    if not os.path.exists(path):
        return
    try:
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
        data["title"] = new_title
        save_session(session_id, new_title, [Message(role=m["role"], content=m["content"]) for m in data["messages"]], attached_document=data.get("attached_document"), user_id=user_id)
    except Exception as e:
        log.error("Failed to rename session %s: %s", session_id, e)



