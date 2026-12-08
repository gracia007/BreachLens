"""API tests: analyze endpoint, auth, RBAC, rate limiting and security headers."""
from app.core.database import SessionLocal
from app.core.limiter import limiter
from app.models.user import User

GOOD_PASSWORD = "Velvet-Comet-Mango-Harbor-58!"


# ----------------------------- analyze --------------------------------------
def test_analyze_endpoint_returns_full_report(client):
    r = client.post("/api/analyze", json={"password": "Rahul@123",
                                          "personal_info": {"first_name": "Rahul"}})
    assert r.status_code == 200
    data = r.json()
    for key in ["score", "entropy_bits", "weaknesses", "ml", "attacks", "personal_info", "nist"]:
        assert key in data
    assert data["personal_info"]["leaked"] is True
    assert "word_plus_affix" in {w["code"] for w in data["weaknesses"]}


def test_analyze_rejects_too_long_and_empty_passwords(client):
    assert client.post("/api/analyze", json={"password": "a" * 129}).status_code == 422
    assert client.post("/api/analyze", json={"password": ""}).status_code == 422


def test_security_headers_present(client):
    r = client.get("/api/health")
    assert r.headers["X-Content-Type-Options"] == "nosniff"
    assert r.headers["X-Frame-Options"] == "DENY"
    assert "default-src" in r.headers["Content-Security-Policy"]


def test_cors_allows_only_frontend_origin(client):
    ok = client.options("/api/analyze", headers={"Origin": "http://localhost:5173",
                                                 "Access-Control-Request-Method": "POST"})
    assert ok.headers.get("access-control-allow-origin") == "http://localhost:5173"
    evil = client.options("/api/analyze", headers={"Origin": "https://evil.example",
                                                   "Access-Control-Request-Method": "POST"})
    assert "access-control-allow-origin" not in evil.headers


# ----------------------------- auth -----------------------------------------
def test_register_login_and_me(client):
    r = client.post("/api/auth/register", json={"email": "Neo@Example.com", "password": GOOD_PASSWORD})
    assert r.status_code == 201
    r = client.post("/api/auth/login", json={"email": "neo@example.com", "password": GOOD_PASSWORD})
    assert r.status_code == 200
    token = r.json()["access_token"]
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.json()["email"] == "neo@example.com"
    assert me.json()["role"] == "user"
    assert "password" not in me.text and "hashed" not in me.text


def test_password_is_stored_as_bcrypt_hash(client):
    client.post("/api/auth/register", json={"email": "a@example.com", "password": GOOD_PASSWORD})
    with SessionLocal() as db:
        stored = db.query(User).first().hashed_password
    assert stored != GOOD_PASSWORD
    assert stored.startswith("$2b$")  # bcrypt identifier


def test_wrong_password_and_unknown_email_give_same_error(client):
    client.post("/api/auth/register", json={"email": "a@example.com", "password": GOOD_PASSWORD})
    wrong = client.post("/api/auth/login", json={"email": "a@example.com", "password": "nope-nope"})
    unknown = client.post("/api/auth/login", json={"email": "z@example.com", "password": "nope-nope"})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_weak_account_password_rejected(client):
    r = client.post("/api/auth/register", json={"email": "b@example.com", "password": "password1"})
    assert r.status_code == 400


def test_tampered_token_is_rejected(client, user_headers):
    token = user_headers["Authorization"].split()[1]
    tampered = token[:-4] + ("AAAA" if not token.endswith("AAAA") else "BBBB")
    r = client.get("/api/auth/me", headers={"Authorization": f"Bearer {tampered}"})
    assert r.status_code == 401


def test_login_is_rate_limited(client):
    limiter.enabled = True
    codes = [client.post("/api/auth/login", json={"email": "x@example.com", "password": "whatever1"}
                         ).status_code for _ in range(7)]
    limiter.enabled = False
    assert codes[:5] == [401] * 5   # first 5 attempts allowed (and fail normally)
    assert 429 in codes[5:]         # then "Too Many Requests"


# ----------------------------- history --------------------------------------
def test_history_saved_without_password(client, user_headers):
    client.post("/api/analyze", headers=user_headers,
                json={"password": "Summer2024!", "save_history": True})
    items = client.get("/api/history", headers=user_headers).json()
    assert len(items) == 1
    assert items[0]["length"] == 11
    assert "Summer2024!" not in str(items)


def test_history_requires_login(client):
    assert client.get("/api/history").status_code == 401


# ----------------------------- RBAC / audit ---------------------------------
CSV = (
    "employee_id,sha1_hash\n"
    "E001,5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8\n"   # "password" -> common
    "E002,0000000000000000000000000000000000000001\n"   # random -> ok
    "E003,not-a-hash\n"                                  # invalid row
)


def test_normal_user_cannot_access_audit(client, user_headers):
    r = client.post("/api/audit/upload", headers=user_headers,
                    files={"file": ("demo.csv", CSV, "text/csv")})
    assert r.status_code == 403
    assert client.get("/api/audit").status_code == 401  # no token at all


def test_admin_audit_flow_with_reports(client, admin_headers):
    r = client.post("/api/audit/upload", headers=admin_headers,
                    data={"check_breaches": "false"},
                    files={"file": ("demo.csv", CSV, "text/csv")})
    assert r.status_code == 200, r.text
    result = r.json()
    assert result["summary"]["total"] == 2
    assert result["summary"]["common"] == 1
    assert result["summary"]["invalid_rows"] == 1
    assert "5BAA61E4" not in r.text  # hashes are not echoed back or stored

    csv_report = client.get(f"/api/audit/{result['id']}/report.csv", headers=admin_headers)
    assert csv_report.status_code == 200 and "E001,common" in csv_report.text
    pdf_report = client.get(f"/api/audit/{result['id']}/report.pdf", headers=admin_headers)
    assert pdf_report.content.startswith(b"%PDF")


def test_audit_rejects_plaintext_password_column(client, admin_headers):
    bad = "employee_id,sha1_hash,password\nE1,5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8,password\n"
    r = client.post("/api/audit/upload", headers=admin_headers,
                    files={"file": ("bad.csv", bad, "text/csv")})
    assert r.status_code == 400
