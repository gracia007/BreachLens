"""Tests for the passphrase generator."""
import inspect

from app.services import generator


def test_offline_generator_returns_three_very_strong_passphrases():
    result = generator.generate_passphrases(["cricket", "chai"])
    assert result["source"] == "offline"
    assert len(result["passphrases"]) == 3
    assert all(p["score"] == 4 for p in result["passphrases"])


def test_generator_uses_secrets_not_random():
    source = inspect.getsource(generator)
    assert "import secrets" in source
    assert "import random" not in source


def test_llm_failure_falls_back_to_offline(monkeypatch):
    monkeypatch.setattr(generator, "active_provider", lambda: "groq")

    def broken_llm(prompt):
        raise RuntimeError("quota exceeded")
    monkeypatch.setattr(generator, "call_groq", broken_llm)

    result = generator.generate_passphrases(["music"])
    assert result["source"] == "offline"
    assert len(result["passphrases"]) == 3


def test_weak_llm_suggestions_are_filtered_out(monkeypatch):
    monkeypatch.setattr(generator, "active_provider", lambda: "gemini")
    monkeypatch.setattr(generator, "call_gemini",
                        lambda prompt: ["password123456", "Velvet-Comet-Mango-Harbor-58!"])
    result = generator.generate_passphrases([])
    phrases = [p["passphrase"] for p in result["passphrases"]]
    assert "password123456" not in phrases
    assert "Velvet-Comet-Mango-Harbor-58!" in phrases
    assert result["source"] == "gemini"
