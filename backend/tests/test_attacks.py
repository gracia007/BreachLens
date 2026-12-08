"""Tests for the attack simulator maths."""
import pytest

from app.services.attacks import (SCENARIO_SPEED, brute_force, credential_stuffing,
                                  dictionary_attack, humanize_seconds, hybrid_attack,
                                  simulate_attacks)


@pytest.mark.parametrize("seconds, expected", [
    (0.2, "instantly"),
    (1, "1 second"),
    (45, "45 seconds"),
    (3 * 3600, "3 hours"),
    (2 * 86400, "2 days"),
    (5 * 86400 * 365, "5 years"),
    (1e12, "centuries"),
])
def test_humanize_seconds(seconds, expected):
    assert humanize_seconds(seconds) == expected


def test_dictionary_attack_uses_rank_in_list():
    result = dictionary_attack("password")  # #1 most common
    assert result["crackable"] is True
    assert result["guesses"] == 1
    assert result["time_display"] == "instantly"
    assert dictionary_attack("Zq8#vLm2!pW")["crackable"] is False


def test_hybrid_attack_cracks_word_plus_numbers_and_symbols():
    for pw in ["Rahul@123", "Summer2024!", "P@ssw0rd1"]:
        assert hybrid_attack(pw)["crackable"] is True, pw


def test_hybrid_attack_resists_random_password():
    assert hybrid_attack("x7#Kp!2qLm9z")["crackable"] is False


def test_brute_force_formula():
    # "abc": pool 26, length 3 -> keyspace 26^3 = 17,576 -> average 8,788 guesses
    results, keyspace_log10 = brute_force("abc")
    online = next(r for r in results if r["id"] == "online_unthrottled")  # 10 guesses/s
    assert online["seconds"] == pytest.approx(26 ** 3 / 2 / 10)
    throttled = next(r for r in results if r["id"] == "online_throttled")  # 100/hour
    assert throttled["seconds"] == pytest.approx(26 ** 3 / 2 / (100 / 3600))


def test_brute_force_huge_keyspace_does_not_overflow():
    results, _ = brute_force("A" * 50 + "b" * 50 + "!" * 28)  # 128 chars
    assert all(r["time_display"] == "centuries" for r in results)


def test_credential_stuffing_states():
    assert credential_stuffing(True)["time_display"] == "instantly"
    assert credential_stuffing(False)["crackable"] is False
    assert credential_stuffing(None)["time_display"] == "not checked"


def test_overall_time_is_the_fastest_successful_attack():
    sim = simulate_attacks("password", zxcvbn_guesses=2, breached=None)
    assert sim["overall_time_display"] == "instantly"
    strong = simulate_attacks("Lantern-Orbit-Velvet-Mango-73!", zxcvbn_guesses=1e20)
    assert strong["overall_time_display"] == "centuries"
    assert SCENARIO_SPEED == 1e4
