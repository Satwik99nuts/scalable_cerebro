# ── Backend-only Dockerfile (frontend deployed on Vercel) ─────────────────────
FROM python:3.10-slim

WORKDIR /app

# System deps (for pdfplumber, etc.)
RUN apt-get update && \
    apt-get install -y --no-install-recommends build-essential && \
    rm -rf /var/lib/apt/lists/*

# Install Python dependencies (production-only, no Windows/GUI packages)
COPY requirements.deploy.txt .
RUN pip install --no-cache-dir -r requirements.deploy.txt

# Copy application code
COPY app/ ./app/
COPY eval/ ./eval/
COPY tests/ ./tests/
# .env is NOT copied — env vars are injected at runtime by the hosting platform

# Create persistent directories
RUN mkdir -p chroma_db documents chat_sessions logs

# Expose port (Render sets $PORT dynamically)
EXPOSE 8000

# Start backend only (frontend is deployed separately on Vercel)
CMD ["sh", "-c", "python -m uvicorn app.backend.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
