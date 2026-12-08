"""Tests for strength analysis: score, entropy and weakness detection."""
import math

import pytest

from app.services.strength import analyze_strength, calculate_entropy, character_pool_size


def codes(password: str) -> set[str]:
    return {w["code"] for w in analyze_strength(password)["weaknesses"]}


def test_pool_size_counts_each_character_class():
    assert character_pool_size("abc") == 26
    assert character_pool_size("abcABC") == 52
    assert character_pool_size("abc123") == 36
    assert character_pool_size("aB3!") == 26 + 26 + 10 + 33


def test_entropy_formula_length_times_log2_pool():
    # "hello123": length 8, pool 36 -> 8 * log2(36)
    assert calculate_entropy("hello123") == round(8 * math.log2(36), 1)
    assert calculate_entropy("") == 0.0


def test_common_password_scores_zero_and_is_flagged():
    result = analyze_strength("password")
    assert result["score"] == 0
    assert "common_password" in codes("password")


def test_strong_passphrase_scores_four():
    result = analyze_strength("Lantern-Orbit-Velvet-Mango-73!")
    assert result["score"] == 4
    assert "too_short" not in codes("Lantern-Orbit-Velvet-Mango-73!")


@pytest.mark.parametrize("password, expected_code", [
    ("abc", "too_short"),
    ("myqwertyKeyboard", "keyboard_pattern"),
    ("sunnnny!!!day", "repeated_chars"),
    ("Tiger1998rocks", "contains_year"),
    ("P@ssw0rd", "leetspeak"),
    ("12345678901", "only_digits"),
])
def test_weakness_detection(password, expected_code):
    assert expected_code in codes(password)


def test_result_never_contains_the_password():
    secret = "Sup3r-Secret-Value-99"
    result = analyze_strength(secret)
    assert secret not in str(result)
