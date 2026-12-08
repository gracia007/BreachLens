"""
Tests for the k-anonymity breach check.
The real HIBP API is NEVER called: we plug in a fake HTTP transport.
"""
import httpx

from app.services.hibp import breach_count_for_hash, parse_range_response, sha1_hex, split_hash

PASSWORD_SHA1 = "5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8"  # SHA-1 of "password"


def test_sha1_and_split():
    assert sha1_hex("password") == PASSWORD_SHA1
    prefix, suffix = split_hash(PASSWORD_SHA1)
    assert prefix == "5BAA6"
    assert len(suffix) == 35 and prefix + suffix == PASSWORD_SHA1


def test_parse_range_drops_padding_lines():
    text = "1E4C9B93F3F0682250B6CF8331B7EE68FD8:3730471\r\nAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA:0\r\n"
    assert parse_range_response(text) == {"1E4C9B93F3F0682250B6CF8331B7EE68FD8": 3730471}


def _fake_client(requests_seen: list):
    """An httpx client whose 'network' is this function."""
    def handler(request: httpx.Request) -> httpx.Response:
        requests_seen.append(request)
        body = "1E4C9B93F3F0682250B6CF8331B7EE68FD8:3730471\nFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF:0\n"
        return httpx.Response(200, text=body)
    return httpx.Client(transport=httpx.MockTransport(handler))


def test_only_the_5_char_prefix_is_sent():
    seen = []
    count = breach_count_for_hash(PASSWORD_SHA1, client=_fake_client(seen))
    assert count == 3730471
    url = str(seen[0].url)
    assert url.endswith("/range/5BAA6")
    assert PASSWORD_SHA1[5:] not in url              # the suffix never leaves
    assert seen[0].headers["Add-Padding"] == "true"  # padding requested


def test_unknown_hash_returns_zero_and_cache_avoids_second_request():
    seen, cache = [], {}
    client = _fake_client(seen)
    other_hash = "5BAA6" + "0" * 35
    assert breach_count_for_hash(other_hash, cache, client) == 0
    assert breach_count_for_hash(PASSWORD_SHA1, cache, client) == 3730471
    assert len(seen) == 1  # same prefix -> served from cache
