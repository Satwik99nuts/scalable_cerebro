#!/usr/bin/env bash
set -euo pipefail
# Avoid pulling CUDA libraries for this CPU-hosted web service.
python -m pip install --disable-pip-version-check --no-cache-dir --index-url https://download.pytorch.org/whl/cpu 'torch==2.10.0+cpu'
python -m pip install --disable-pip-version-check --no-cache-dir -r requirements.deploy.txt
python -m pip check
