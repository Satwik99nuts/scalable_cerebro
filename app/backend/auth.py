"""Clerk identity verification and safe per-account resource names."""
import hashlib
import hmac
import os
import re
from functools import lru_cache
from urllib.parse import urlparse
import jwt
from fastapi import HTTPException, Request

@lru_cache(maxsize=8)
def jwks_client(issuer: str):
    return jwt.PyJWKClient(f"{issuer}/.well-known/jwks.json", timeout=5)

def verify_token(token: str) -> str:
    issuer = os.environ.get("CLERK_ISSUER", "").rstrip("/")
    parties = {p.strip() for p in os.environ.get("CLERK_AUTHORIZED_PARTIES", "").split(",") if p.strip()}
    parsed = urlparse(issuer)
    if parsed.scheme != "https" or not parsed.netloc or parsed.path or parsed.query or parsed.fragment or not parties:
        raise HTTPException(503, "Authentication is not configured")
    if not isinstance(token, str) or not token or len(token) > 8192:
        raise HTTPException(401, "Authentication required")
    try:
        key = jwks_client(issuer).get_signing_key_from_jwt(token)
        claims = jwt.decode(token, key.key, algorithms=["RS256"], issuer=issuer,
                            options={"require": ["exp", "iat", "nbf", "iss", "sub", "azp"],
                                     "verify_aud": False})
        if (claims.get("azp") not in parties or not re.fullmatch(r"user_[A-Za-z0-9]+", str(claims["sub"]))
                or claims.get("sts") == "pending"):
            raise ValueError("invalid principal")
        return claims["sub"]
    except (jwt.PyJWTError, ValueError, TypeError):
        raise HTTPException(401, "Invalid session token") from None

def principal(request: Request) -> str:
    scheme, _, token = request.headers.get("authorization", "").partition(" ")
    if scheme.lower() != "bearer":
        raise HTTPException(401, "Authentication required")
    return verify_token(token)

def owner_key(user_id: str) -> str:
    namespace = os.environ.get("CEREBRO_AUTH_NAMESPACE", "")
    if len(namespace) < 32:
        raise HTTPException(503, "Resource ownership is not configured")
    return "verified_" + hmac.new(namespace.encode(), user_id.encode(), hashlib.sha256).hexdigest()

def checked_session_id(value: str) -> str:
    if not isinstance(value,str) or not re.fullmatch(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", value):
        raise HTTPException(404, "Session not found")
    return value

def checked_filename(value: str) -> str:
    if (not isinstance(value,str) or not value or len(value)>200 or value in {".",".."}
        or any(c in value for c in "/\\|:\x00") or any(ord(c)<32 for c in value)):
        raise HTTPException(400, "Invalid filename")
    return value

def source_key(user_id: str, filename: str) -> str:
    return owner_key(user_id) + "|" + checked_filename(filename)

def owned_sources(user_id: str) -> list[str]:
    from app.rag import vector_store
    prefix = owner_key(user_id) + "|"
    return [s for s in vector_store.list_sources() if s.startswith(prefix)]

def allowed_source(user_id: str, filename: str) -> str:
    source = source_key(user_id, filename)
    if source not in owned_sources(user_id):
        raise HTTPException(404, "Document not found")
    return source

def scoped_sources(user_id: str, filenames: list[str]) -> list[str]:
    if not isinstance(filenames,list):
        raise HTTPException(400, "Invalid documents")
    sources = owned_sources(user_id)
    if not filenames:
        return sources
    requested = [source_key(user_id, name) for name in filenames]
    if any(s not in sources for s in requested):
        raise HTTPException(404, "Document not found")
    return requested
