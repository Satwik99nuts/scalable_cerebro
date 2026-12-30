"""Local regression tests with synthetic JWT keys and in-memory vector/storage doubles."""
import os
import sys
import types
import time
import uuid
from pathlib import Path
from unittest.mock import Mock
import pytest
import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient

@pytest.fixture
def setup(monkeypatch, tmp_path):
    monkeypatch.chdir(tmp_path)
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'test.db'}")
    monkeypatch.setenv("CLERK_ISSUER", "https://clerk.example.test")
    monkeypatch.setenv("CLERK_AUTHORIZED_PARTIES", "https://app.example.test")
    monkeypatch.setenv("CEREBRO_AUTH_NAMESPACE", "test-secret-" * 4)
    monkeypatch.delenv("SUPABASE_URL", raising=False)
    from app import config
    monkeypatch.setattr(config, "SUPABASE_URL", None)
    # No real AI, cloud or vector service is used; API handlers and JWT
    # verification remain real. Stub unrelated heavyweight imports.
    from app.backend import auth
    from app.memory import storage
    monkeypatch.setattr(storage, "SESSIONS_DIR", str(tmp_path / "sessions"))
    private = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    wrong = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    signer = Mock()
    signer.get_signing_key_from_jwt.return_value = types.SimpleNamespace(key=private.public_key())
    monkeypatch.setattr(auth, "jwks_client", lambda issuer: signer)
    def token(user="user_A", **changes):
        now = int(time.time())
        claims = dict(sub=user, iss="https://clerk.example.test", azp="https://app.example.test",
                      iat=now, nbf=now-1, exp=now+60)
        key = changes.pop("key", private)
        claims.update(changes)
        return jwt.encode(claims, key, algorithm="RS256", headers={"kid":"synthetic"})
    class Vector:
        def __init__(self):
            self.sources = {"legacy.txt"}
            self._col = types.SimpleNamespace(delete=self.delete)
        def list_sources(self): return sorted(self.sources)
        def delete(self, where): self.sources.remove(where["source"])
    vector = Vector()
    fake = types.ModuleType("app.rag")
    fake.vector_store = vector
    monkeypatch.setitem(sys.modules, "app.rag", fake)
    cloud = types.ModuleType("app.backend.storage"); cloud.supabase = None
    cloud.upload_file_to_cloud = Mock(); cloud.delete_file_from_cloud = Mock()
    monkeypatch.setitem(sys.modules, "app.backend.storage", cloud)
    llm = types.ModuleType("app.backend.llm_client")
    async def process(question, history, send, source_filter=None):
        assert source_filter is not None
        return ("synthetic answer", [])
    llm.process_chat = process
    monkeypatch.setitem(sys.modules, "app.backend.llm_client", llm)
    from app.backend import main
    def fake_ingest(path, original_filename):
        assert Path(path).is_file()
        vector.sources.add(original_filename)
        return 1
    monkeypatch.setattr(main, "ingest", fake_ingest)
    def headers(user="user_A", **claims): return {"Authorization": "Bearer " + token(user, **claims)}
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    engine = create_engine(f"sqlite:///{tmp_path / 'isolated.db'}", connect_args={"check_same_thread": False})
    factory = sessionmaker(bind=engine)
    monkeypatch.setattr(main, "engine", engine)
    def database():
        with factory() as session:
            yield session
    main.app.dependency_overrides[main.get_db] = database
    try:
        with TestClient(main.app) as client:
            yield client, headers, token, wrong, vector, auth
    finally:
        main.app.dependency_overrides.pop(main.get_db, None)
        engine.dispose()

def test_auth_rejects_forged_and_expired_tokens(setup):
    c, h, token, wrong, _, _ = setup
    for headers in [{}, {"X-User-Id":"user_A"}, h(key=wrong), h(exp=0), h(azp="https://evil.example"), h(iss="https://evil.example")]:
        assert c.get("/documents", headers=headers).status_code == 401
        assert c.get("/sessions", headers=headers).status_code == 401
    assert c.get("/health").status_code == 200

def test_session_crud_and_cross_user_ws(setup):
    c,h,token,_,_,auth = setup
    from app.memory.storage import save_session
    from app.memory.models import Message
    sid = str(uuid.uuid4())
    save_session(sid, "private", [Message("user","secret")], user_id=auth.owner_key("user_A"))
    assert c.get("/sessions", headers=h()).json()["sessions"][0]["id"] == sid
    attacker = h("user_B") | {"X-User-Id":"user_A"}
    assert c.get("/sessions",headers=attacker).json()["sessions"] == []
    assert c.get("/sessions/"+sid,headers=attacker).status_code == 404
    assert c.put("/sessions/"+sid,headers=attacker,json={"title":"hijack"}).status_code == 404
    assert c.delete("/sessions/"+sid,headers=attacker).status_code == 404
    assert c.get("/sessions/"+sid,headers=h()).json()["title"] == "private"
    from starlette.websockets import WebSocketDisconnect
    for endpoint in ["/chat/stream","/study-group/stream"]:
        with c.websocket_connect(endpoint) as ws:
            ws.send_json({"token":token("user_B"),"user_id":"user_A","session_id":sid,"question":"fake"})
            with pytest.raises(WebSocketDisconnect) as err: ws.receive_json()
            assert err.value.code == 1008
    assert c.put("/sessions/"+sid,headers=h(),json={"title":"renamed"}).status_code == 200
    assert c.get("/sessions/"+sid,headers=h()).json()["title"] == "renamed"
    assert c.delete("/sessions/"+sid,headers=h()).status_code == 200
    assert c.get("/sessions/"+sid,headers=h()).status_code == 404

def test_document_ownership_and_name_validation(setup):
    c,h,_,_,vector,auth=setup
    assert c.get("/documents",headers=h()).json() == {"documents":[]}
    assert c.post("/upload", files={"files":("same.txt",b"A")}).status_code == 401
    assert c.post("/upload",headers=h(),files={"files":("../evil.txt",b"A")}).status_code == 400
    assert c.post("/upload",headers=h(),files={"files":("same.txt",b"A")}).status_code == 200
    assert c.get("/documents",headers=h()).json()["documents"] == ["same.txt"]
    assert c.get("/documents",headers=h("user_B")).json()["documents"] == []
    assert c.delete("/documents/same.txt",headers=h("user_B")).status_code == 404
    assert c.post("/upload",headers=h("user_B"),files={"files":("same.txt",b"B")}).status_code == 200
    assert auth.scoped_sources("user_A",[]) == [auth.source_key("user_A","same.txt")]
    assert auth.scoped_sources("user_B",[]) == [auth.source_key("user_B","same.txt")]
    assert c.delete("/documents/same.txt",headers=h()).status_code == 200
    assert auth.source_key("user_B","same.txt") in vector.sources
    assert "legacy.txt" in vector.sources

def test_student_profiles_are_separate(setup):
    c,h,_,_,_,_=setup
    assert c.post("/student/profile",headers=h(),json={"name":"A"}).status_code == 200
    assert c.get("/student/profile",headers=h("user_B")).json()["name"] == "Student"
    assert c.post("/student/profile",headers=h("user_B"),json={"name":"B"}).status_code == 200
    assert c.get("/student/profile",headers=h()).json()["name"] == "A"

def test_rag_empty_scope_and_no_cross_user_cache(monkeypatch, tmp_path):
    import importlib.util
    import logging
    from app import logger
    monkeypatch.setattr(logger, "get_logger", logging.getLogger)
    from pathlib import Path
    flashrank = types.ModuleType("flashrank")
    flashrank.RerankRequest = lambda **kwargs: kwargs
    monkeypatch.setitem(sys.modules, "flashrank", flashrank)
    src = Path(__file__).resolve().parents[1] / "app/rag.py"
    spec = importlib.util.spec_from_file_location("test_actual_rag_module", src)
    rag = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(rag)
    store = Mock()
    store.count.return_value = 2
    store.hybrid_search.side_effect = lambda query, top_k, where: [{"text":where["source"], "source":where["source"], "page":1}]
    store.search.side_effect = AssertionError("Unexpected fallback")
    monkeypatch.setattr(rag, "_get_vector_store", lambda: store)
    ranker = Mock()
    ranker.rerank.side_effect = lambda request: request["passages"]
    monkeypatch.setattr(rag, "_get_ranker", lambda: ranker)
    assert rag.retrieve_context("same question", source_filter=[]) == []
    store.hybrid_search.assert_not_called()
    assert rag.retrieve_context("same question", source_filter=["alice"]) [0]["source"] == "alice"
    assert rag.retrieve_context("same question", source_filter=["bob"]) [0]["source"] == "bob"
    assert store.hybrid_search.call_count == 2

def test_scoped_bm25_does_not_reuse_global_index(monkeypatch):
    import importlib.util
    import logging
    from app import logger
    monkeypatch.setattr(logger, "get_logger", logging.getLogger)
    chromadb = types.ModuleType("chromadb"); cfg = types.ModuleType("chromadb.config")
    cfg.Settings = object
    monkeypatch.setitem(sys.modules, "chromadb", chromadb)
    monkeypatch.setitem(sys.modules, "chromadb.config", cfg)
    src = Path(__file__).resolve().parents[1] / "app/vectorstore/store.py"
    spec = importlib.util.spec_from_file_location("test_actual_vector_store", src)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    store = module.VectorStore.__new__(module.VectorStore)
    store._bm25 = Mock()
    store._bm25_docs = [{"text":"shared private data","source":"alice"}]
    def get(**kwargs):
        assert kwargs["where"] == {"source":"bob"}
        return {"documents":["public test phrase repeated phrase", "unrelated example content", "alternative example content"],
                "metadatas":[{"source":"bob"}]*3}
    store._col = types.SimpleNamespace(get=get)
    results = store.bm25_search("repeated", where={"source":"bob"})
    assert results and all(item["source"] == "bob" for item in results)
    store._bm25.get_scores.assert_not_called()

def test_system_prompt_does_not_list_global_documents(monkeypatch):
    import importlib.util
    import logging
    from app import logger
    monkeypatch.setattr(logger, "get_logger", logging.getLogger)
    gateway = types.ModuleType("app.backend.gateway")
    gateway.gateway_acompletion = Mock()
    monkeypatch.setitem(sys.modules, "app.backend.gateway", gateway)
    rag = types.ModuleType("app.rag")
    rag.vector_store = Mock()
    rag.vector_store.list_sources.side_effect = AssertionError("Global source listing forbidden")
    rag.retrieve_context = Mock()
    monkeypatch.setitem(sys.modules, "app.rag", rag)
    rewrite = types.ModuleType("app.tools.query_rewriter")
    rewrite.rewrite_query = Mock()
    monkeypatch.setitem(sys.modules, "app.tools.query_rewriter", rewrite)
    src = Path(__file__).resolve().parents[1] / "app/backend/llm_client.py"
    spec = importlib.util.spec_from_file_location("test_actual_llm_client", src)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    assert "private-A.txt" in module._build_system_prompt(["ownerA|private-A.txt"])
    assert "private-A.txt" not in module._build_system_prompt(["ownerB|private-B.txt"])
    assert "private-B.txt" in module._build_system_prompt(["ownerB|private-B.txt"])
    rag.vector_store.list_sources.assert_not_called()

def test_flashcard_review_matches_pinned_fsrs_and_respects_owner(setup, monkeypatch):
    import logging
    from app import logger
    monkeypatch.setattr(logger, "get_logger", logging.getLogger)
    c,h,_,_,_,_=setup
    from app.backend import main
    from app.models.ownership import owned_student, FlashcardSchedule
    from app.models.flashcard import Flashcard
    gateway = types.ModuleType("app.backend.gateway")
    gateway.gateway_acompletion = Mock()
    monkeypatch.setitem(sys.modules, "app.backend.gateway", gateway)
    db_gen = main.app.dependency_overrides[main.get_db]()
    db = next(db_gen)
    try:
        owner = owned_student(db, "user_A")
        card = Flashcard(student_id=owner.id, front="Test", back="Answer", state=1, stability=0, difficulty=0)
        db.add(card)
        db.commit()
        card_id = card.id
    finally:
        db_gen.close()
    assert c.post("/flashcards/review", headers=h("user_B"), json={"id":card_id,"rating":"good"}).json()["status"] == "error"
    response = c.post("/flashcards/review", headers=h(), json={"id":card_id,"rating":"good"})
    assert response.status_code == 200 and response.json()["status"] == "success"
    db_gen = main.app.dependency_overrides[main.get_db]()
    db = next(db_gen)
    try:
        assert db.get(Flashcard, card_id).reps == 1
        assert db.get(FlashcardSchedule, card_id) is not None
    finally:
        db_gen.close()

def test_chat_cold_start_does_not_block_health(setup, monkeypatch):
    """Hold each synchronous cold-start stage while health must still respond."""
    import importlib.util
    import logging
    import threading
    from app import logger
    from app.backend import main
    c, _, token, _, _, _ = setup
    monkeypatch.setattr(logger, "get_logger", logging.getLogger)
    gateway_spec = importlib.util.spec_from_file_location("real_gateway_cold_test", Path(__file__).resolve().parents[1] / "app/backend/gateway.py")
    gateway = importlib.util.module_from_spec(gateway_spec)
    gateway_spec.loader.exec_module(gateway)
    monkeypatch.setattr(gateway, "GROQ_API_KEY", "synthetic")
    started = {name: threading.Event() for name in ("scope", "import", "router")}
    release = {name: threading.Event() for name in started}
    router_calls = []
    def hold_stage(name):
        started[name].set()
        if not release[name].wait(timeout=3):
            raise RuntimeError(f"{name} did not release")
    def slow_scope(identity, attached):
        assert identity == "user_A" and attached == []
        hold_stage("scope")
        return []
    class SyntheticRouter:
        async def acompletion(self, *args, **kwargs):
            return "synthetic answer"
    def slow_init():
        router_calls.append(1)
        hold_stage("router")
        return SyntheticRouter()
    async def process_chat(question, history, send, source_filter):
        assert source_filter == []
        answer = await gateway.gateway_acompletion(messages=[])
        await send('{"type":"token","content":"synthetic answer"}')
        return answer, []
    original_import = main.import_module
    def slow_import(name):
        if name == "app.backend.llm_client":
            hold_stage("import")
            return types.SimpleNamespace(process_chat=process_chat)
        return original_import(name)
    monkeypatch.setattr(main, "scoped_sources", slow_scope)
    monkeypatch.setattr(main, "import_module", slow_import)
    monkeypatch.setattr(gateway, "initialize_router", slow_init)
    try:
        with c.websocket_connect("/chat/stream") as ws:
            ws.send_json({"token": token(), "question": "Synthetic question"})
            for name in ("scope", "import", "router"):
                assert started[name].wait(timeout=2), f"{name} did not start"
                then = time.monotonic()
                try:
                    assert c.get("/health").status_code == 200
                    assert time.monotonic() - then < 1.5, f"{name} blocked health"
                finally:
                    release[name].set()
            assert ws.receive_json()["content"] == "synthetic answer"
            assert ws.receive_json()["type"] == "session_meta"
            assert ws.receive_json()["type"] == "done"
            assert len(router_calls) == 1
    finally:
        for event in release.values():
            event.set()


def test_concurrent_gateway_calls_share_one_cold_initializer(monkeypatch):
    import asyncio
    import importlib.util
    import logging
    from app import logger
    monkeypatch.setattr(logger, "get_logger", logging.getLogger)
    spec = importlib.util.spec_from_file_location("gateway_concurrent_test", Path(__file__).resolve().parents[1] / "app/backend/gateway.py")
    gateway = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(gateway)
    monkeypatch.setattr(gateway, "GROQ_API_KEY", "synthetic")
    calls = []
    class SyntheticRouter:
        async def acompletion(self, *args, **kwargs):
            return "ok"
    def slow_initializer():
        time.sleep(0.15)
        calls.append(1)
        return SyntheticRouter()
    monkeypatch.setattr(gateway, "initialize_router", slow_initializer)
    async def check():
        results = await asyncio.gather(*(gateway.gateway_acompletion(messages=[]) for _ in range(3)))
        assert results == ["ok"] * 3
    asyncio.run(check())
    assert len(calls) == 1

def _synthetic_gateway(monkeypatch):
    import importlib.util
    import logging
    from app import logger
    monkeypatch.setattr(logger, "get_logger", logging.getLogger)
    spec = importlib.util.spec_from_file_location("gateway_provider_test", Path(__file__).resolve().parents[1] / "app/backend/gateway.py")
    gateway = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(gateway)
    monkeypatch.setattr(gateway, "GROQ_API_KEY", "synthetic-groq")
    monkeypatch.setattr(gateway, "GROQ_MODEL", "openai/gpt-oss-120b")
    monkeypatch.setattr(gateway, "GEMINI_API_KEY", "synthetic-gemini")
    monkeypatch.setattr(gateway, "GEMINI_MODEL", "gemini-3.8-flash")
    monkeypatch.setattr(gateway, "OPENAI_API_KEY", "")
    return gateway


def test_provider_groups_are_distinct_and_configurable(monkeypatch):
    gateway = _synthetic_gateway(monkeypatch)
    module = types.ModuleType("litellm")
    module.Router = Mock()
    monkeypatch.setitem(sys.modules, "litellm", module)
    monkeypatch.setattr(gateway, "GEMINI_MODEL", "gemini/selected-model")
    gateway.initialize_router()
    options = module.Router.call_args.kwargs
    assert options["fallbacks"] == [] and options["num_retries"] == 0
    assert [(m["model_name"], m["litellm_params"]["model"]) for m in options["model_list"]] == [
        ("groq-primary", "groq/openai/gpt-oss-120b"),
        ("gemini-fallback", "gemini/selected-model"),
    ]


def test_groq_primary_and_gemini_param_omission(monkeypatch):
    import asyncio
    gateway = _synthetic_gateway(monkeypatch)
    calls = []
    class FakeRouter:
        fail = False
        async def acompletion(self, **kwargs):
            calls.append(kwargs)
            if self.fail and kwargs["model"] == "groq-primary":
                raise RuntimeError("provider secret details")
            return kwargs["model"]
    router = FakeRouter()
    monkeypatch.setattr(gateway, "router", router)
    params = {"messages":[], "temperature":0.7, "response_format":{"type":"json_object"}}
    assert asyncio.run(gateway.gateway_acompletion(model="groq/openai/gpt-oss-120b", **params)) == "groq-primary"
    assert len(calls) == 1 and calls[0]["temperature"] == 0.7
    router.fail = True
    calls.clear()
    assert asyncio.run(gateway.gateway_acompletion(**params)) == "gemini-fallback"
    assert [c["model"] for c in calls] == ["groq-primary","gemini-fallback"]
    assert calls[0]["temperature"] == 0.7 and "temperature" not in calls[1]
    assert calls[1]["response_format"] == params["response_format"]
    assert params["temperature"] == 0.7


def test_stream_can_fallback_before_first_chunk_and_not_after(monkeypatch):
    import asyncio
    gateway = _synthetic_gateway(monkeypatch)
    calls = []
    class FakeRouter:
        partial = False
        async def acompletion(self, **kwargs):
            calls.append(kwargs)
            async def chunks():
                if kwargs["model"] == "groq-primary":
                    if self.partial:
                        yield "original"
                    raise RuntimeError("sensitive upstream request")
                yield "fallback"
            return chunks()
    router = FakeRouter()
    monkeypatch.setattr(gateway, "router", router)
    async def full():
        stream = await gateway.gateway_acompletion(messages=[], stream=True, temperature=0.3)
        return [chunk async for chunk in stream]
    assert asyncio.run(full()) == ["fallback"]
    assert [c["model"] for c in calls] == ["groq-primary","gemini-fallback"]
    assert "temperature" not in calls[1]
    calls.clear()
    router.partial = True
    async def partial():
        stream = await gateway.gateway_acompletion(messages=[], stream=True)
        assert await anext(stream) == "original"
        with pytest.raises(gateway.GatewayUnavailable) as err:
            await anext(stream)
        assert "sensitive" not in str(err.value)
    asyncio.run(partial())
    assert [c["model"] for c in calls] == ["groq-primary"]


def test_failure_and_safety_errors_are_sanitized(monkeypatch, caplog):
    import asyncio
    gateway = _synthetic_gateway(monkeypatch)
    calls = []
    class ContentPolicyViolationError(Exception): pass
    class FakeRouter:
        failure = RuntimeError
        async def acompletion(self, **kwargs):
            calls.append(kwargs["model"])
            raise self.failure("sensitive-upstream-content synthetic-groq")
    router = FakeRouter()
    monkeypatch.setattr(gateway, "router", router)
    with pytest.raises(gateway.GatewayUnavailable) as err:
        asyncio.run(gateway.gateway_acompletion(messages=[]))
    assert "sensitive" not in str(err.value)
    assert "sensitive-upstream-content" not in caplog.text
    assert "synthetic-groq" not in caplog.text
    assert calls == ["groq-primary","gemini-fallback"]
    calls.clear()
    router.failure = ContentPolicyViolationError
    with pytest.raises(gateway.GatewayUnavailable):
        asyncio.run(gateway.gateway_acompletion(messages=[]))
    assert calls == ["groq-primary"]


def test_local_flashcard_generation_without_redis(setup, monkeypatch):
    """Owner can upload, generate, poll, read, review; another owner cannot."""
    import asyncio
    import threading
    import logging
    from app import logger
    monkeypatch.setattr(logger, "get_logger", logging.getLogger)
    from sqlalchemy.orm import sessionmaker
    import app.backend.main as main
    from app.backend import local_flashcards
    from app.learning import flashcard_engine
    c, h, _, _, vector, auth = setup
    monkeypatch.delenv("REDIS_URL", raising=False)
    monkeypatch.delenv("CEREBRO_FLASHCARD_WORKER", raising=False)
    monkeypatch.setitem(sys.modules, "app.backend.tasks.flashcard_tasks", None)
    monkeypatch.setitem(sys.modules, "app.backend.celery_app", None)
    monkeypatch.setattr(local_flashcards, "_jobs", {})
    db_gen = main.app.dependency_overrides[main.get_db]()
    db = next(db_gen)
    factory = sessionmaker(bind=db.bind)
    db_gen.close()
    monkeypatch.setattr(local_flashcards, "SessionLocal", factory)
    source = auth.source_key("user_A", "study.txt")
    assert c.post("/upload",headers=h(),files={"files":("study.txt",b"Plants use sunlight.")}).status_code == 200
    # Stub only local vector contents; ownership and source selection remain real.
    vector._col.get = lambda where, include: {"documents": ["Plants use sunlight to make sugar."]} if where == {"source": source} else {"documents": []}
    entered, release = threading.Event(), threading.Event()
    async def provider(**kwargs):
        assert "Plants use sunlight" in kwargs["messages"][0]["content"]
        entered.set()
        while not release.is_set():
            await asyncio.sleep(.01)
        value = '{"cards":[{"front":"What do plants use?","back":"Sunlight."}]}'
        return types.SimpleNamespace(choices=[types.SimpleNamespace(message=types.SimpleNamespace(content=value))])
    monkeypatch.setattr(flashcard_engine, "gateway_acompletion", provider)
    try:
        assert c.post("/flashcards/generate?filename=study.txt",headers=h("user_B")).status_code == 404
        response = c.post("/flashcards/generate?filename=study.txt&count=1",headers=h())
        assert response.status_code == 200 and response.json()["status"] == "processing"
        task = response.json()["task_id"]
        assert task.startswith("local-") and entered.wait(5)
        assert c.get("/health").status_code == 200
        assert c.get("/tasks/status/"+task,headers=h("user_B")).status_code == 404
        assert c.post("/flashcards/generate?filename=study.txt",headers=h()).status_code == 409
        release.set()
        for _ in range(100):
            result = c.get("/tasks/status/"+task,headers=h()).json()
            if result["status"] in ("SUCCESS","FAILURE"): break
            time.sleep(.02)
        assert result == {"task_id": task, "status": "SUCCESS", "result": {"status":"success","generated_count":1}}
        cards = c.get("/flashcards/due?filename=study.txt",headers=h()).json()["cards"]
        assert len(cards) == 1 and cards[0]["back"] == "Sunlight."
        card_id = cards[0]["id"]
        assert c.get("/flashcards/due",headers=h("user_B")).json()["cards"] == []
        assert c.post("/flashcards/review",headers=h("user_B"),json={"id":card_id,"rating":"good"}).json()["status"] == "error"
        assert c.post("/flashcards/review",headers=h(),json={"id":card_id,"rating":"good"}).json()["status"] == "success"
    finally:
        release.set()


def test_document_diagnostic_uses_verified_material_and_rejects_fake_evidence(setup, monkeypatch):
    import json
    import logging
    from app import logger
    monkeypatch.setattr(logger, "get_logger", logging.getLogger)
    from app.learning import diagnostic, curriculum_generator
    c, h, _, _, vector, auth = setup
    source = auth.source_key("user_A", "facts.txt")
    text = "The Orion classroom experiment used seven blue marbles. The trial lasted 12 minutes."
    assert c.post("/upload",headers=h(),files={"files":("facts.txt",text.encode())}).status_code == 200
    vector._col.get = lambda where, include: {"documents": [text]} if where == {"source": source} else {"documents": []}
    async def curriculum(filename):
        assert filename == source
        return {"subject":"Classroom experiment","topics":[{"name":"Experiment","bloom_level":1}]}
    monkeypatch.setattr(curriculum_generator,"generate_curriculum_from_document",curriculum)
    fake = dict(id="q1",text="What was the purpose of this space mission?",options=["Mars","Sun","Earth","Moon"],correct_option="Mars",topic="Experiment",bloom_level=1,explanation="It was Mars.",evidence="The mission studied Mars.")
    good = dict(id="q2",text="What was the purpose of this space mission?",options=["seven blue marbles","red stones","coins","five balls"],correct_option="seven blue marbles",topic="Experiment",bloom_level=1,explanation="Made-up explanation",evidence="The Orion classroom experiment used seven blue marbles.")
    questions = [fake,good]
    async def provider(**kwargs):
        assert text in kwargs["messages"][0]["content"]
        value = json.dumps({"subject":"ignored","questions":questions})
        return types.SimpleNamespace(choices=[types.SimpleNamespace(message=types.SimpleNamespace(content=value))])
    monkeypatch.setattr(diagnostic, "gateway_acompletion", provider)
    assert c.post("/diagnostic/start?filename=facts.txt",headers=h("user_B")).status_code == 404
    result = c.post("/diagnostic/start?filename=facts.txt",headers=h())
    assert result.status_code == 200
    output = result.json()
    assert output["subject"] == "Classroom experiment" and len(output["questions"]) == 1
    question = output["questions"][0]
    assert question["id"] == "q2" and "_____" in question["text"] and "space mission" not in question["text"]
    assert question["explanation"] == good["evidence"]
    questions[:] = [fake]
    assert c.post("/diagnostic/start?filename=facts.txt",headers=h()).status_code == 422
