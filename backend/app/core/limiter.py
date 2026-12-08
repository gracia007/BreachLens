"""
Rate limiting with slowapi.

A rate limit caps how many requests one client (identified by IP address) can make
in a time window. It slows down brute-force login attempts and protects the server
from being overloaded. Every endpoint gets the default limit; login gets a stricter one.
"""
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.config import get_settings

limiter = Limiter(
    key_func=get_remote_address,                       # "who" = client IP
    default_limits=[get_settings().default_rate_limit],  # e.g. 60/minute for every route
)
