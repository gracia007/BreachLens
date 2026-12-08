"""
Security headers middleware.

These HTTP response headers tell the browser to turn on extra protections:

- Content-Security-Policy (CSP): which sources scripts/styles/connections may come
  from. Our API only returns JSON, so we lock it down completely.
- X-Content-Type-Options: nosniff -> browser must trust our Content-Type, not guess.
- X-Frame-Options: DENY -> nobody can embed us in an <iframe> (stops clickjacking).
- Strict-Transport-Security (HSTS): "only ever talk to me over HTTPS" (sent in production).
- Referrer-Policy: don't leak URLs to other sites.
"""
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request

from app.core.config import get_settings


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        path = request.url.path

        # The interactive API docs (/docs) need to load scripts from a CDN,
        # so they get a slightly relaxed CSP. Everything else is fully locked down.
        if path.startswith("/docs") or path.startswith("/openapi"):
            response.headers["Content-Security-Policy"] = (
                "default-src 'self'; img-src 'self' data: https://fastapi.tiangolo.com; "
                "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
                "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net"
            )
        else:
            response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"

        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        # Responses about passwords should never be cached by browsers or proxies
        response.headers["Cache-Control"] = "no-store"

        # HSTS only makes sense once we are served over HTTPS (production)
        if get_settings().environment == "production":
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return response
