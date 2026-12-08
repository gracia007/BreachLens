"""
Log redaction.

Rule #1 of this project: a plaintext password must NEVER end up in a log file.

We protect against that in two layers:
1. We never log request bodies at all (the access-log middleware below logs only
   method, path, status and timing).
2. A logging *filter* is attached to every log handler. If any log message ever
   contains something that looks like `"password": "..."` (for example a developer
   accidentally does `logger.info(payload)`), the value is replaced with ***REDACTED***.
"""
import logging
import re
import time

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

# Field names whose VALUES must never be printed.
SENSITIVE_KEYS = [
    "password", "new_password", "current_password",
    "first_name", "birth_year", "pet_name", "city", "favourite_team",
    "access_token", "token", "authorization",
]

# Matches things like:  'password': 'abc'   "password": "abc"   password=abc
_key_group = "|".join(SENSITIVE_KEYS)
_REDACT_PATTERN = re.compile(
    rf"""(?P<key>["']?(?:{_key_group})["']?\s*[:=]\s*)(?P<quote>["']?)(?P<value>[^"',&\s}}]+)""",
    re.IGNORECASE,
)


def redact(text: str) -> str:
    """Replace the value of any sensitive key in `text` with ***REDACTED***."""
    return _REDACT_PATTERN.sub(r"\g<key>\g<quote>***REDACTED***", text)


class RedactingFilter(logging.Filter):
    """A logging filter that rewrites every record so secrets are hidden."""

    def filter(self, record: logging.LogRecord) -> bool:
        # getMessage() merges the message with its arguments ("%s" formatting)
        message = record.getMessage()
        record.msg = redact(message)
        record.args = ()  # already merged into msg above
        return True  # True = keep the (now redacted) record


def setup_logging() -> None:
    """Configure the root logger once, with the redacting filter attached."""
    root = logging.getLogger()
    if not root.handlers:
        handler = logging.StreamHandler()
        handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(name)s: %(message)s"))
        root.addHandler(handler)
    root.setLevel(logging.INFO)
    for handler in root.handlers:
        if not any(isinstance(f, RedactingFilter) for f in handler.filters):
            handler.addFilter(RedactingFilter())
    # Also protect uvicorn's own loggers
    for name in ("uvicorn", "uvicorn.access", "uvicorn.error"):
        for handler in logging.getLogger(name).handlers:
            handler.addFilter(RedactingFilter())


access_logger = logging.getLogger("breachlens.access")
access_logger.addFilter(RedactingFilter())


class SafeAccessLogMiddleware(BaseHTTPMiddleware):
    """Logs one line per request WITHOUT the body (bodies may contain passwords)."""

    async def dispatch(self, request: Request, call_next):
        start = time.perf_counter()
        response = await call_next(request)
        ms = (time.perf_counter() - start) * 1000
        # Note: only the PATH is logged, never the query string or the body.
        access_logger.info("%s %s -> %s (%.1f ms)", request.method, request.url.path,
                           response.status_code, ms)
        return response
