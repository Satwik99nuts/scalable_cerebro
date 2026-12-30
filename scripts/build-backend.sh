#!/usr/bin/env bash
set -euo pipefail
python -m pip install --disable-pip-version-check --no-cache-dir -r requirements.deploy.txt
python -m pip check
python scripts/prepare-embedding-model.py
