"""Start the actual ASGI entrypoint with synthetic configuration; no live services."""
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory(prefix="cerebro-startup-") as folder:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    # Deliberately reconstruct environment rather than inheriting real credentials.
    env = {
        "PATH": str(Path(sys.executable).parent) + os.pathsep + os.defpath,
        "HOME": folder, "PYTHONPATH": str(ROOT), "PORT": str(port),
        "DATABASE_URL": f"sqlite:///{folder}/smoke.sqlite", "LOG_FILE": f"{folder}/smoke.log",
        "CLERK_ISSUER": "https://example.invalid", "CLERK_AUTHORIZED_PARTIES": "https://example.invalid",
        "CEREBRO_AUTH_NAMESPACE": "synthetic-test-namespace-only-not-production",
        "GROQ_API_KEY": "", "OPENAI_API_KEY": "", "GEMINI_API_KEY": "", "SUPABASE_URL": "", "SUPABASE_KEY": "",
        "PYTHONDONTWRITEBYTECODE": "1",
    }
    # Use an isolated working directory so any files and optional dotenv load are synthetic.
    with open(Path(folder) / "server.log", "w+") as server_log:
        proc = subprocess.Popen(["bash", str(ROOT / "scripts/start-backend.sh")],
                                cwd=folder, env=env, stdout=server_log, stderr=subprocess.STDOUT)
        try:
            url = f"http://127.0.0.1:{port}"
            for _ in range(100):
                if proc.poll() is not None:
                    raise RuntimeError("Backend exited during startup")
                try:
                    with urllib.request.urlopen(url + "/health", timeout=1) as response:
                        assert response.status == 200 and json.load(response) == {"status": "ok"}
                        break
                except (OSError, urllib.error.URLError):
                    time.sleep(0.2)
            else:
                raise RuntimeError("Health endpoint did not become ready")
            for endpoint in ("/sessions", "/documents"):
                try:
                    urllib.request.urlopen(url + endpoint, timeout=2)
                except urllib.error.HTTPError as error:
                    assert error.code == 401
                else:
                    raise AssertionError(f"{endpoint} unexpectedly accepted unauthenticated request")
            print("ASGI startup smoke: /health 200, /sessions 401, /documents 401.")
        except Exception:
            server_log.seek(0)
            print(server_log.read(), file=sys.stderr)
            raise
        finally:
            proc.terminate()
            proc.wait(timeout=10)
