"""Tests for the personal-information leak check and NIST grader."""
from app.services.leak_check import check_personal_info
from app.services.nist import grade_nist


def test_finds_first_name_case_insensitive():
    result = check_personal_info("PRIYA2001!", {"first_name": "priya"})
    assert result["leaked"] is True
    assert result["matches"][0]["field"] == "first_name"


def test_finds_pet_name_hidden_with_leetspeak():
    result = check_personal_info("Br4v0#77", {"pet_name": "Bravo"})
    assert result["leaked"] is True


def test_finds_birth_year_and_multiword_team():
    result = check_personal_info("realmadrid1999", {"birth_year": "1999", "favourite_team": "Real Madrid"})
    fields = {m["field"] for m in result["matches"]}
    assert fields == {"birth_year", "favourite_team"}


def test_no_match_and_short_values_ignored():
    result = check_personal_info("Lantern-Orbit-73!", {"first_name": "Al", "city": "Pune"})
    assert result["leaked"] is False
    assert result["checked"] == ["city"]  # "Al" is too short to check reliably


def test_response_contains_field_names_not_values():
    result = check_personal_info("bruno123", {"pet_name": "Bruno"})
    assert result["matches"] == [{"field": "pet_name", "label": "Pet name"}]
    assert "bruno" not in str(result).lower()


def test_nist_grader_pass_and_fail():
    bad = grade_nist("password1")
    assert bad["compliant"] is False
    failed = {c["id"] for c in bad["checks"] if not c["passed"]}
    assert "not_common" in failed and "no_context_words" in failed

    good = grade_nist("Lantern-Orbit-Velvet-Mango-73!")
    assert good["compliant"] is True


def test_nist_includes_breach_result_when_known():
    result = grade_nist("Lantern-Orbit-Velvet-Mango-73!", breached=True)
    breach_check = next(c for c in result["checks"] if c["id"] == "not_breached")
    assert breach_check["passed"] is False
    assert result["compliant"] is False
