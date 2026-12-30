# ── Backend-only Dockerfile (frontend deployed on Vercel) ─────────────────────
FROM python:3.12-slim

WORKDIR /app

# System deps (for pdfplumber, etc.)
RUN apt-get update && \
    apt-get install -y --no-install-recommends build-essential && \
    rm -rf /var/lib/apt/lists/*

# Install Python dependencies (production-only, no Windows/GUI packages)
COPY requirements.deploy.txt .
COPY scripts/build-backend.sh scripts/start-backend.sh ./scripts/
RUN bash scripts/build-backend.sh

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
CMD ["bash", "scripts/start-backend.sh"]
