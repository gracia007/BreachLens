"""
The most important tests in the project: a plaintext password must never
appear in API responses, logs, or the database.
"""
import logging

from sqlalchemy import inspect, text

from app.core.database import engine
from app.core.logging_redact import RedactingFilter, redact

SECRET = "Unique-Canary-Pa55word-4821!"  # a "canary" value we hunt for afterwards


def test_redact_function_hides_sensitive_values():
    line = '{"email": "a@b.com", "password": "hunter2", "pet_name": "Rex"}'
    out = redact(line)
    assert "hunter2" not in out and "Rex" not in out
    assert "a@b.com" in out  # non-sensitive data is kept
    assert "password=***REDACTED***" in redact("password=hunter2&x=1")


def test_logging_filter_redacts_accidental_logging(caplog):
    logger = logging.getLogger("test.accident")
    logger.addFilter(RedactingFilter())
    with caplog.at_level(logging.INFO):
        logger.info("debug payload: %s", {"password": SECRET})
    assert SECRET not in caplog.text
    assert "REDACTED" in caplog.text


def test_password_never_in_response_logs_or_database(client, user_headers, caplog):
    with caplog.at_level(logging.DEBUG):
        # analyse (and save to history), register, and log in with the canary value
        r1 = client.post("/api/analyze", headers=user_headers,
                         json={"password": SECRET, "save_history": True,
                               "personal_info": {"pet_name": "Canarypet"}})
        r2 = client.post("/api/auth/register", json={"email": "c@example.com", "password": SECRET})
        r3 = client.post("/api/auth/login", json={"email": "c@example.com", "password": SECRET})

    # 1. Responses
    for r in (r1, r2, r3):
        assert r.status_code in (200, 201)
        assert SECRET not in r.text
    assert "Canarypet" not in r1.text

    # 2. Logs
    assert SECRET not in caplog.text
    assert "Canarypet" not in caplog.text

    # 3. Database: dump every row of every table and search it
    with engine.connect() as conn:
        for table in inspect(engine).get_table_names():
            for row in conn.execute(text(f"SELECT * FROM {table}")):
                assert SECRET not in str(row)
                assert "Canarypet" not in str(row)
