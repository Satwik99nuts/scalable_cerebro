#!/usr/bin/env bash
set -euo pipefail
export LITELLM_LOCAL_MODEL_COST_MAP=True
exec python -m uvicorn app.backend.main:app --host 0.0.0.0 --port "${PORT:-8000}" --workers 1
