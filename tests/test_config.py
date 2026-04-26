"""
Tests for centralized configuration module.
Ensures environment variables are loaded correctly and defaults are sane.
"""
import os
import pytest


class TestConfig:
    """Tests for app.config module."""

    def test_database_url_defaults_to_sqlite(self):
        """When DATABASE_URL is not set, it should fall back to SQLite."""
        from app.config import DATABASE_URL
        # DATABASE_URL should be a string
        assert isinstance(DATABASE_URL, str)
        # If no env var is set, it should default to sqlite
        if not os.getenv("DATABASE_URL"):
            assert "sqlite" in DATABASE_URL

    def test_groq_model_has_default(self):
        from app.config import GROQ_MODEL
        assert GROQ_MODEL is not None
        assert len(GROQ_MODEL) > 0

    def test_max_history_turns_is_int(self):
        from app.config import MAX_HISTORY_TURNS
        assert isinstance(MAX_HISTORY_TURNS, int)
        assert MAX_HISTORY_TURNS > 0

    def test_redis_url_has_default(self):
        from app.config import REDIS_URL
        assert REDIS_URL is not None
        assert "redis" in REDIS_URL.lower()

    def test_chroma_path_has_default(self):
        from app.config import CHROMA_PATH
        assert CHROMA_PATH is not None

    def test_log_level_has_default(self):
        from app.config import LOG_LEVEL
        assert LOG_LEVEL in ("DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL")

    def test_tts_rate_is_int(self):
        from app.config import TTS_RATE
        assert isinstance(TTS_RATE, int)
        assert TTS_RATE > 0

    def test_supabase_url_before_database_url(self):
        """Regression: SUPABASE_URL must be defined before DATABASE_URL reference.
        This test ensures the config module can be imported without NameError."""
        try:
            import importlib
            import app.config
            importlib.reload(app.config)
        except NameError as e:
            pytest.fail(f"Config has a NameError (likely SUPABASE_URL referenced before definition): {e}")


class TestGatewayConfig:
    """Tests for LLM gateway configuration."""

    def test_gateway_routing_strategy_has_default(self):
        from app.config import GATEWAY_ROUTING_STRATEGY
        assert GATEWAY_ROUTING_STRATEGY is not None
        assert len(GATEWAY_ROUTING_STRATEGY) > 0
