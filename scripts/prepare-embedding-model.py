#!/usr/bin/env python3
"""Download only checksum-pinned public MiniLM assets, never user content."""
from hashlib import file_digest
from pathlib import Path
import os
import tempfile
import urllib.request

REVISION = "1110a243fdf4706b3f48f1d95db1a4f5529b4d41"
BASE = f"https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2/resolve/{REVISION}"
ASSETS = {
    "tokenizer.json": "be50c3628f2bf5bb5e3a7f17b1f74611b2561a3a27eeab05e5aa30f411572037",
    "onnx/model_quint8_avx2.onnx": "b941bf19f1f1283680f449fa6a7336bb5600bdcd5f84d10ddc5cd72218a0fd21",
}
DEFAULT_DIR = Path(__file__).resolve().parents[1] / ".model-cache" / "minilm"


def digest(path: Path) -> str:
    with path.open("rb") as stream:
        return file_digest(stream, "sha256").hexdigest()


def main():
    target_dir = Path(os.environ.get("CEREBRO_EMBEDDING_DIR", DEFAULT_DIR))
    target_dir.mkdir(parents=True, exist_ok=True)
    for asset, expected in ASSETS.items():
        destination = target_dir / Path(asset).name
        if destination.is_file() and digest(destination) == expected:
            continue
        with tempfile.NamedTemporaryFile(dir=target_dir, delete=False) as handle:
            temp = Path(handle.name)
        try:
            with temp.open("wb") as handle, urllib.request.urlopen(f"{BASE}/{asset}", timeout=90) as response:
                while block := response.read(1024 * 1024):
                    handle.write(block)
            if digest(temp) != expected:
                raise RuntimeError(f"Embedding artifact checksum mismatch: {asset}")
            temp.replace(destination)
        finally:
            temp.unlink(missing_ok=True)
        print(f"Verified {asset}")
    print("Pinned MiniLM assets ready")


if __name__ == "__main__":
    main()
