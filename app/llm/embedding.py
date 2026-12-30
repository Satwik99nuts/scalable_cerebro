"""Local, bounded-memory, quantized ONNX MiniLM embeddings.

The 384-dimensional normalized mean-pooled interface is unchanged. No document
text is sent to a model hosting service. Pinned public assets are prepared during
deployment by scripts/prepare-embedding-model.py.
"""
from __future__ import annotations
import os
from pathlib import Path
from threading import Lock
from app.logger import get_logger

log = get_logger("embedding")
_MODEL_DIR = Path(__file__).resolve().parents[2] / ".model-cache" / "minilm"
_BATCH_SIZE = 4
_MAX_LENGTH = 256
_model = None
_model_lock = Lock()
inference_lock = Lock()


class OnnxMiniLM:
    def __init__(self, model_dir: Path):
        import onnxruntime as ort
        from tokenizers import Tokenizer

        ort.disable_telemetry_events()
        model_path = model_dir / "model_quint8_avx2.onnx"
        tokenizer_path = model_dir / "tokenizer.json"
        if not model_path.is_file() or not tokenizer_path.is_file():
            raise RuntimeError("Embedding model assets missing; run scripts/prepare-embedding-model.py")
        self.tokenizer = Tokenizer.from_file(str(tokenizer_path))
        self.tokenizer.enable_truncation(max_length=_MAX_LENGTH)
        self.tokenizer.enable_padding(pad_id=0, pad_token="[PAD]")
        options = ort.SessionOptions()
        options.intra_op_num_threads = 1
        options.inter_op_num_threads = 1
        options.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
        options.enable_cpu_mem_arena = False
        options.enable_mem_pattern = False
        self.session = ort.InferenceSession(
            str(model_path), sess_options=options, providers=["CPUExecutionProvider"]
        )
        self.input_names = {item.name for item in self.session.get_inputs()}
        if not {"input_ids", "attention_mask"} <= self.input_names:
            raise RuntimeError("Unexpected embedding model interface")

    def encode(self, texts: list[str]) -> list[list[float]]:
        import numpy as np
        vectors = []
        for offset in range(0, len(texts), _BATCH_SIZE):
            batch = self.tokenizer.encode_batch(texts[offset:offset + _BATCH_SIZE])
            masks = np.asarray([e.attention_mask for e in batch], dtype=np.int64)
            inputs = {
                "input_ids": np.asarray([e.ids for e in batch], dtype=np.int64),
                "attention_mask": masks,
            }
            if "token_type_ids" in self.input_names:
                inputs["token_type_ids"] = np.asarray([e.type_ids for e in batch], dtype=np.int64)
            hidden = self.session.run(["last_hidden_state"], inputs)[0]
            if hidden.ndim != 3 or hidden.shape[-1] != 384:
                raise RuntimeError("Unexpected embedding dimensions")
            expanded = masks[..., None].astype(np.float32)
            pooled = (hidden * expanded).sum(axis=1) / np.maximum(expanded.sum(axis=1), 1e-9)
            pooled /= np.maximum(np.linalg.norm(pooled, axis=1, keepdims=True), 1e-12)
            if not np.isfinite(pooled).all():
                raise RuntimeError("Non-finite embedding vector")
            vectors.extend(pooled.tolist())
        return vectors


def _get_model():
    global _model
    if _model is None:
        with _model_lock:
            if _model is None:
                log.info("Loading local quantized MiniLM embedding model")
                _model = OnnxMiniLM(Path(os.environ.get("CEREBRO_EMBEDDING_DIR", _MODEL_DIR)))
                log.info("Embedding model ready")
    return _model


def get_embedding(text: str) -> list[float]:
    return get_embeddings_batch([text])[0]


def get_embeddings_batch(texts: list[str]) -> list[list[float]]:
    if not texts:
        return []
    with inference_lock:
        return _get_model().encode(texts)
