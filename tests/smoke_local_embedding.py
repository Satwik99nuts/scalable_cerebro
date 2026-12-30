"""Real local ONNX/Chroma/ASGI smoke with synthetic data and JWTs.
Run python scripts/prepare-embedding-model.py first. Cloud storage is disabled;
the provider is not called; the reranker is mocked unless CEREBRO_SMOKE_REAL_RERANK=1.
"""
import os
import sys
import tempfile
import time
import types
from concurrent.futures import ThreadPoolExecutor
import resource
import numpy as np
import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient

with tempfile.TemporaryDirectory(prefix="cerebro-local-embedding-") as tmp:
    os.chdir(tmp)
    os.environ.update({
        "DATABASE_URL": f"sqlite:///{tmp}/test.sqlite", "CHROMA_PATH": f"{tmp}/chroma",
        "CLERK_ISSUER": "https://clerk.example.test", "CLERK_AUTHORIZED_PARTIES": "https://app.example.test",
        "CEREBRO_AUTH_NAMESPACE": "synthetic-namespace-for-embedding-only",
        "SUPABASE_URL": "", "SUPABASE_KEY": "", "GROQ_API_KEY": "", "GEMINI_API_KEY": "",
        "OPENAI_API_KEY": "", "ANONYMIZED_TELEMETRY": "False",
        "LOG_FILE": f"{tmp}/test.log", "TOKENIZERS_PARALLELISM": "false",
    })
    # Production has no Supabase configured; isolate this optional storage adapter.
    storage = types.ModuleType("app.backend.storage")
    storage.supabase = None
    storage.upload_file_to_cloud = lambda *_: None
    storage.delete_file_from_cloud = lambda *_: None
    sys.modules["app.backend.storage"] = storage
    from app.llm.embedding import get_embeddings_batch, get_embedding, _get_model
    from app.backend import auth, main
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    auth.jwks_client = lambda _: types.SimpleNamespace(
        get_signing_key_from_jwt=lambda _: types.SimpleNamespace(key=key.public_key()))
    def headers(user):
        now = int(time.time())
        token = jwt.encode({"iss":"https://clerk.example.test","azp":"https://app.example.test",
                            "sub":user,"exp":now+300,"iat":now,"nbf":now-1}, key, algorithm="RS256")
        return {"Authorization": f"Bearer {token}"}

    samples = ["Photosynthesis converts light energy into chemical energy.",
               "Plants make sugar using sunlight.", "A bicycle has wheels.",
               "A sentence about geography.", ""]
    vectors = np.asarray(get_embeddings_batch(samples))
    assert vectors.shape == (len(samples), 384)
    assert np.isfinite(vectors).all()
    np.testing.assert_allclose(np.linalg.norm(vectors,axis=1), 1, atol=1e-5)
    assert vectors[0] @ vectors[1] > vectors[0] @ vectors[2]
    with ThreadPoolExecutor(max_workers=3) as pool:
        result = list(pool.map(get_embedding, [samples[0]] * 3))
    np.testing.assert_allclose(result[0], result[1], atol=1e-6)
    np.testing.assert_allclose(result[0], result[2], atol=1e-6)
    assert _get_model() is _get_model()
    assert get_embeddings_batch([]) == []
    print(f"Actual ONNX: shape {vectors.shape}, all normalized; related cosine {vectors[0] @ vectors[1]:.3f}, unrelated {vectors[0] @ vectors[2]:.3f}; concurrent inference passed.")

    with TestClient(main.app) as c:
        a,b = headers("user_A"),headers("user_B")
        assert c.get("/health").status_code == 200
        assert c.get("/documents").status_code == 401
        assert c.post("/upload",headers=a,files={"files":("oversized.txt",b"x"*(5*1024*1024+1))}).status_code == 413
        assert c.get("/documents",headers=a).json() == {"documents":[]}
        assert c.post("/upload",headers=a,files={"files":("study.txt",samples[0].encode())}).status_code == 200
        assert c.post("/upload",headers=b,files={"files":("study.txt",samples[2].encode())}).status_code == 200
        assert c.get("/documents",headers=a).json() == {"documents":["study.txt"]}
        assert c.get("/documents",headers=b).json() == {"documents":["study.txt"]}
        assert c.post("/upload",headers=a,files={"files":("study.txt",b"duplicate")}).status_code == 409
        import app.rag as rag
        class Ranker:
            def rerank(self, request):
                assert len(request.passages) <= 4
                return [{**p, "score": 0.8} for p in request.passages]
        if os.environ.get("CEREBRO_SMOKE_REAL_RERANK") != "1":
            rag._ranker = Ranker()
        for user,expected in [("user_A", samples[0]),("user_B",samples[2])]:
            source=auth.source_key(user,"study.txt")
            result=rag.retrieve_context(expected, source_filter=[source])
            assert result and all(r["source"] == source for r in result)
            assert result[0]["text"] == expected
        assert c.delete("/documents/study.txt",headers=a).status_code == 200
        assert c.get("/documents",headers=a).json() == {"documents":[]}
        assert c.get("/documents",headers=b).json() == {"documents":["study.txt"]}
        assert c.get("/health").status_code == 200
        mode = "real TinyBERT" if os.environ.get("CEREBRO_SMOKE_REAL_RERANK") == "1" else "mocked"
        print(f"ASGI authenticated upload + actual Chroma hybrid retrieval + {mode} rerank, duplicate, size limit and ownership/delete isolation passed.")
    print(f"Peak RSS {resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024:.1f} MiB (Linux; model, ASGI, Chroma, {mode} reranker; no provider loaded)")
