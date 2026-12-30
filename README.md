# 🧠 CereBro — AI-Powered Personalized Learning Companion

[![Python 3.10+](https://img.shields.io/badge/Python-3.10%2B-blue?logo=python)](https://python.org)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110-green?logo=fastapi)](https://fastapi.tiangolo.com)
[![Groq](https://img.shields.io/badge/Groq-Cloud%20LLM-orange)](https://groq.com)
[![LangGraph](https://img.shields.io/badge/LangGraph-Multi--Agent-purple)](https://langchain-ai.github.io/langgraph/)
[![ChromaDB](https://img.shields.io/badge/ChromaDB-Vector%20Store-purple)](https://www.trychroma.com)
[![License](https://img.shields.io/badge/License-MIT-yellow)](LICENSE)

CereBro is a **privacy-first, AI-powered personalized learning companion** that adapts to your knowledge level. Upload your study material, receive a personalized diagnostic quiz, and get a custom learning path with spaced-repetition flashcards — all powered by a cloud-native LLM backend with multi-provider fallback support.

---

## 🏗️ System Architecture

```mermaid
graph TB
    subgraph "Frontend (Next.js 16)"
        A["🌐 Hero — Upload / Subject Prompt"] --> B["💬 Tutor Chat (WebSocket)"]
        A --> C["🗂️ Study Tools Sidebar"]
        C --> D["📊 Progress Dashboard"]
        C --> E["🧩 Flashcard Review (FSRS)"]
        C --> F["🏔️ Learning Path"]
        C --> G["🔬 Diagnostic Quiz"]
        C --> SG["✨ Study Group (Multi-Agent)"]
        C --> WB["🎨 Interactive Whiteboard"]
    end

    subgraph "Backend (FastAPI)"
        B --> H["⚡ FastAPI — localhost:8000"]
        H --> I["📚 LiteLLM Gateway"]
        H --> J["🔍 RAG Engine (Hybrid Search)"]
        H --> K["🗃️ PostgreSQL / SQLAlchemy"]
        H --> CW["⚙️ Celery Workers (Redis)"]
    end

    subgraph "LLM Layer (Multi-Provider)"
        I --> L["☁️ Groq (llama-3.3-70b) — Primary"]
        I --> M["🟣 Gemini (1.5 Flash) — Fallback"]
        I --> N["🟢 OpenAI (GPT-4o-mini) — Fallback"]
    end

    subgraph "Multi-Agent Orchestration"
        SG --> DIR["🎬 Director Agent"]
        DIR --> PROF["🎓 Professor Agent"]
        DIR --> PEER["🙋 Peer Student Agent"]
    end

    subgraph "RAG Pipeline"
        J --> O["Vector Search (ChromaDB)"]
        J --> P["BM25 Keyword Search"]
        O --> Q["Reciprocal Rank Fusion → FlashRank Reranker"]
        P --> Q
    end

    subgraph "Cloud Infrastructure"
        K --> SUP["Supabase PostgreSQL"]
        CW --> RED["Redis Broker"]
        H --> STO["Supabase Object Storage"]
    end
```

---

## ✨ Key Features

### 🎓 Adaptive Learning System
- **Diagnostic Quiz**: Bloom's Taxonomy-aligned questions assess your knowledge gaps before you begin
- **Personalized Learning Path**: Topics ordered by mastery score — focus on what needs work, skip what you know
- **FSRS Spaced Repetition**: Flashcards scheduled using the state-of-the-art Free Spaced Repetition Scheduler algorithm
- **Mastery Tracking**: Per-topic mastery scores updated from quiz results and tutor interactions

### 📚 Document-Driven Study (NotebookLM-style)
- Upload a **PDF, TXT, DOCX, or Markdown** file and instantly ground the AI to your material
- **Hybrid RAG**: Combines ChromaDB vector search + BM25 keyword matching via Reciprocal Rank Fusion
- **Neural Reranker**: FlashRank (ms-marco-TinyBERT) reranks retrieved chunks for precision
- **RAG Debug Panel**: Inspect retrieval scores, latency, and query rewrites beneath every AI response
- **Multi-document scoping**: Attach multiple documents to scope your RAG queries

### 🤖 Academic Tutor Persona
- CereBro is strictly scoped to **educational topics** — it will redirect off-topic queries back to studying
- Supports **analogies**, **concept breakdowns**, and **Socratic questioning** as teaching strategies
- Study-focused **system prompt** enforced across all interactions

### ✨ Multi-Agent Study Group (LangGraph)
- **Professor Agent**: Expert educator using RAG context, Socratic questioning, and structured explanations
- **Peer Student Agent**: Relatable companion who asks follow-up questions and explains concepts simply
- **Director Agent**: Orchestrates the conversation flow, deciding which agent speaks next
- Toggle between **1-on-1 Tutor** and **Study Group** modes from the sidebar

### 📊 Progress & Parent Dashboard
- Visual mastery breakdown per topic with animated progress bars
- Study streak, total study time, topics mastered
- **Parent / Teacher view** for monitoring a student's progress

### 🔬 RAG Evaluation Pipeline
- Offline eval with **Precision@K**, **Recall@K**, **MRR**, **Keyword Hit Rate**, **Latency**

### 🛡️ LLM Gateway (Enterprise-Grade)
- **LiteLLM Router**: Load-balanced, automatic fallback across Groq → Gemini → OpenAI
- **Latency-based routing**: Requests route to the fastest available provider
- **3 retries** with 30s timeout before falling back to the next provider

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Web Frontend** | Next.js 16, TypeScript, Tailwind CSS v4, Framer Motion |
| **Backend API** | FastAPI, WebSockets, Uvicorn |
| **Database** | PostgreSQL (Supabase) + SQLAlchemy / SQLite (local dev) |
| **Cloud LLM** | Groq (llama-3.3-70b-versatile) via LiteLLM Gateway |
| **LLM Fallbacks** | Google Gemini 1.5 Flash, OpenAI GPT-4o-mini |
| **Multi-Agent** | LangGraph + LangChain Core |
| **Vector Store** | ChromaDB (local + remote HttpClient support) |
| **Keyword Search** | rank-bm25 (BM25Okapi) |
| **Reranker** | FlashRank (ms-marco-TinyBERT-L-2-v2) |
| **Spaced Repetition** | FSRS algorithm (py-fsrs) |
| **Background Jobs** | Celery + Redis |
| **File Storage** | Supabase Object Storage |
| **Testing** | pytest |

---

## 🚀 Quick Start

### Prerequisites

1. **Python 3.10+**
2. **Node.js 18+**
3. **Redis** (for Celery background tasks) — [Download here](https://redis.io/download)

### Installation

```bash
# Clone the repository
git clone https://github.com/Satwik99nuts/scalable_cerebro.git
cd CereBro

# Create virtual environment
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # Mac/Linux

# Install Python dependencies
pip install -r requirements.txt

# Install web UI dependencies
cd web-ui
npm install
cd ..
```

### Configuration

Create a `.env` file in the root directory:
```env
# Required
GROQ_API_KEY=your_groq_api_key_here    # Get free at https://console.groq.com
GROQ_MODEL=llama-3.3-70b-versatile

# Optional — LLM Fallbacks
GEMINI_API_KEY=your_gemini_key         # Fallback 1
OPENAI_API_KEY=your_openai_key         # Fallback 2

# Database (defaults to SQLite if not set)
DATABASE_URL=postgresql://user:pass@host:5432/dbname

# Cloud Storage (optional)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your_supabase_anon_key

# Background Jobs
REDIS_URL=redis://localhost:6379/0
```

### Running

```bash
# Terminal 1 — Start backend
venv\Scripts\activate
python -m uvicorn app.backend.main:app --host 0.0.0.0 --port 8000

# Terminal 2 — Start Celery worker
venv\Scripts\activate
celery -A app.backend.celery_app worker --loglevel=info --pool=solo

# Terminal 3 — Start frontend
cd web-ui
npm run dev
```

Open **http://localhost:3000** in your browser.

> **One-click launch**: Double-click `start_cerebro.bat` to start all services together.

---

## 📂 Project Structure

```
├── app/
│   ├── backend/
│   │   ├── main.py              # FastAPI server (30+ endpoints)
│   │   ├── llm_client.py        # Groq streaming via LiteLLM Gateway
│   │   ├── gateway.py           # Multi-provider LLM router (Groq/Gemini/OpenAI)
│   │   ├── celery_app.py        # Background task worker config
│   │   ├── storage.py           # Supabase Object Storage client
│   │   └── tasks/
│   │       ├── ingest_tasks.py  # Async document processing
│   │       └── flashcard_tasks.py # Async flashcard generation
│   ├── orchestration/
│   │   └── study_group.py       # LangGraph multi-agent orchestration
│   ├── ingestion/chunker.py     # Document loader + recursive chunker
│   ├── vectorstore/store.py     # ChromaDB + BM25 hybrid search
│   ├── learning/
│   │   ├── diagnostic.py        # Bloom's Taxonomy quiz generator
│   │   ├── adaptive_quiz.py     # Mastery-based adaptive difficulty
│   │   ├── curriculum_generator.py # AI curriculum creation
│   │   ├── flashcard_engine.py  # FSRS spaced repetition engine
│   │   ├── learning_path.py     # Personalized learning path
│   │   └── analogy.py           # Personalized analogy generation
│   ├── memory/                  # Chat session persistence
│   ├── models/                  # SQLAlchemy ORM (Student, Topic, Flashcard)
│   ├── tools/                   # Query rewriter, safety checker
│   ├── prompts/                 # System + QA prompt templates
│   ├── rag.py                   # RAG orchestrator + reranker + LRU cache
│   └── config.py                # Centralized configuration
├── web-ui/                      # Next.js 16 frontend
│   └── src/
│       ├── app/                 # Main page + layout + global styles
│       ├── components/          # 14 React components
│       │   ├── ChatArea.tsx     # Streaming markdown chat
│       │   ├── Sidebar.tsx      # Navigation + study group toggle
│       │   ├── Hero.tsx         # Landing page with subject search
│       │   ├── InputBar.tsx     # Message input with file upload
│       │   ├── Dashboard.tsx    # Progress tracking
│       │   ├── FlashcardView.tsx # FSRS flashcard review
│       │   ├── DiagnosticQuiz.tsx # Bloom's quiz UI
│       │   ├── LearningPath.tsx # Visual learning roadmap
│       │   ├── SubjectExplorer.tsx # Subject deep-dive
│       │   ├── InteractiveWhiteboard.tsx # Canvas-based whiteboard
│       │   └── ...more
│       ├── hooks/useChatWebSocket.ts # WebSocket + study group mode
│       └── lib/api.ts           # Centralized API config
├── eval/                        # RAG evaluation pipeline
├── tests/                       # pytest test suite
├── Dockerfile                   # Multi-stage Docker build
├── docker-compose.yml           # Docker orchestration
├── start_cerebro.bat            # One-click startup (Backend + Celery + Frontend)
└── requirements.txt             # 28 Python dependencies
```

---

## 🧪 Running Tests

```bash
python -m pytest tests/ -v
```

---

## 📊 Running RAG Evaluation

```bash
python -m eval.evaluate_rag --verbose
python -m eval.evaluate_rag --top_k 10 --rerank_top_k 5
```

---

## 🌐 Cloud Deployment

CereBro uses a three-tier cloud architecture:

| Component | Platform | Status |
|-----------|----------|--------|
| **Frontend** | Vercel | ✅ Live at `scalable-cerebro.vercel.app` |
| **Backend** | Render | Configured |
| **Database** | Supabase PostgreSQL | ✅ Live |
| **File Storage** | Supabase Storage | ✅ Live |

### Environment Variables (Cloud)

Set `NEXT_PUBLIC_BACKEND_URL` in Vercel to point to your Render backend URL.

---

## 🔒 Privacy & Security

- **Cloud-first with privacy controls**: Data stored in your own Supabase instance
- **No telemetry**: Zero data collection or external tracking
- **Safety checker**: Built-in command safety checker blocks destructive system commands
- **Academic guardrails**: AI strictly scoped to educational content

---

## 📜 License

MIT License — see [LICENSE](LICENSE) for details.

### Authenticated resource ownership (review branch)

Configure the backend with the exact Clerk issuer HTTPS origin, comma-separated
Clerk allowed browser origins in CLERK_AUTHORIZED_PARTIES, and a newly generated
stable random CEREBRO_AUTH_NAMESPACE secret (at least 32 characters).
Do not commit secrets. Configure BACKEND_URL (or NEXT_PUBLIC_BACKEND_URL) on
Vercel to the backend's public HTTPS address. For direct chat WebSockets
NEXT_PUBLIC_BACKEND_URL must also be that address.

Existing session files and global vector sources are deliberately not imported:
previous unauthenticated ownership claims cannot be trusted. Existing data is
not deleted. Verify legitimate ownership before any migration, and verify the
Supabase bucket is private with restricted service credentials. New document
uploads are processed synchronously to avoid an unscoped ingestion worker;
flashcard tasks are tied to a verified account. Rollout needs the backend,
frontend and Celery worker updated together. The new student/task ownership
tables are created by existing startup metadata creation.

### Render backend deployment (review branch)

Use Python 3.12, root directory at the Git repository root, **Build Command**
`bash scripts/build-backend.sh`, **Start Command**
`bash scripts/start-backend.sh`, health path `/health`.
Do not use the example Django WSGI command or desktop dependency list.
The build uses ONNX Runtime and tokenizers, not PyTorch, and verifies the public
23 MB quantized MiniLM model and tokenizer against pinned SHA-256 checksums.
The ASGI server uses one worker and platform-provided PORT; inference uses
one CPU thread, microbatches of four and normalized 384-dimensional mean pooling.
Document text stays local for embedding. Upload requests accept up to five files
of at most 5 MiB, and reject documents whose extracted text exceeds 250,000
characters or 500 chunks; split longer study materials into smaller files.
Run `python scripts/prepare-embedding-model.py` before local ingestion, or set
`CEREBRO_EMBEDDING_DIR` consistently at build and runtime to a directory containing
the verified assets. The pinned AVX2 model is for x86-64 CPU deployment; re-index
previously embedded documents if retrieval quality changes, since quantization
can change distances slightly. The first retrieval may initialize the existing
compact FlashRank model. Validate on a staging instance with representative
documents; the memory budget of a 512 MiB instance is not guaranteed. Configure
persistent storage or a separate secured Chroma service for shared vector access. Flashcard generation uses a bounded in-process job queue by default, with
one active job per student, two active jobs per instance, 110-second generation
timeout and temporary status records (15 minutes). Jobs may be interrupted by
free-tier restarts; retry if the task expires. No Redis is required. Optional
worker deployments must explicitly set `CEREBRO_FLASHCARD_WORKER=true`, a real
`REDIS_URL`, shared `CHROMA_HOST` and a shared persistent database. A separate
Celery worker uses `celery -A app.backend.celery_app worker --loglevel=info --pool=solo`
with the same database and Redis service. Do not rely on local ephemeral SQLite,
Chroma or session files for a multi-instance production service.

Use the Clerk and ownership variables above and the exact public Render HTTPS
origin in Vercel. Never publish API keys or reuse an old unauthenticated resource
namespace. Health only indicates the ASGI process started; it does not guarantee
database, Redis, model, embedding or end-to-end functionality.

Gateway provider order: configured Groq primary, then configured Gemini, then existing configured OpenAI. Optional `GEMINI_MODEL` overrides the documented default `gemini-3.8-flash`. Gemini omits the optional temperature field; the gateway preserves structured-output parameters. Streaming fallback occurs only before any chunk is emitted. A provider error is reported generically to the UI without upstream request, response or secret details.
