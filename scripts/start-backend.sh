#!/usr/bin/env bash
set -euo pipefail
export LITELLM_LOCAL_MODEL_COST_MAP=True
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 TOKENIZERS_PARALLELISM=false
exec python -m uvicorn app.backend.main:app --host 0.0.0.0 --port "${PORT:-8000}" --workers 1
