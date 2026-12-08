# 🔍 BreachLens

**An AI-powered password security analyzer and attack simulator.**
See your password the way a hacker does — then fix it.

![Python](https://img.shields.io/badge/Python-3.11-blue) ![FastAPI](https://img.shields.io/badge/FastAPI-0.115-teal) ![React](https://img.shields.io/badge/React-18-61dafb) ![Tests](https://img.shields.io/badge/tests-61%20passing-brightgreen)

---

## The problem

Weak, reused and breached passwords are behind a large share of account takeovers. Two gaps make this worse:

1. **Individuals don't understand *how* passwords get cracked.** "P@ssw0rd1!" *looks* complex, so people think it's safe — but cracking tools try exactly those substitutions first.
2. **Companies struggle to audit password hygiene** without handling employees' actual passwords.

**BreachLens** shows users how each real-world attack would fare against their password, checks breaches *privately* using k-anonymity, generates strong memorable passphrases, and lets admins audit password **hashes** — never plaintext.

## Features

| | Feature | What it does |
|---|---|---|
| 📊 | **Password Analyzer** | Live (debounced) strength meter, zxcvbn score 0–4 next to our own ML model's prediction, entropy in bits, and a plain-English list of weaknesses (too short, common word, keyboard pattern, repeats, years, leetspeak…) |
| ⚔ | **Attack Simulator** | Animated log-scale chart of time-to-crack under dictionary, rule-based/hybrid, smart (zxcvbn), credential-stuffing and brute-force attacks — brute force at 4 attacker speeds from 100/hour to 10 billion/second |
| 🎯 | **Personal Info Leak Check** | Warns if the password contains your name, birth year, pet, city or team — including leetspeak variants. Never stored |
| 🔒 | **Private Breach Check** | SHA-1 is computed **in the browser**; only the first 5 hex chars go to HaveIBeenPwned. Includes a "How does this protect me?" diagram |
| 🤖 | **AI Passphrase Generator** | Gemini or Groq LLM (or an offline `secrets`-based generator) creates passphrases; every one is re-checked and only zxcvbn score-4 results are shown |
| 📋 | **NIST Policy Grader** | Pass/fail checklist against NIST SP 800-63B |
| 🏢 | **Company Audit (admin)** | Upload `employee_id, sha1_hash` CSV → % weak/breached, 10×10 pixel grid, flagged table, PDF/CSV report |
| 📈 | **Accounts & History** | JWT auth, bcrypt hashing, user/admin roles; history stores only score, length, entropy and weakness codes |
| 🧠 | **About the Model** | Accuracy, precision, recall, F1, confusion matrix, LogReg vs Random Forest, top n-grams and honest limitations |

## Screenshots

> Add your own screenshots to `docs/screenshots/` and they'll show up here.

| Analyzer | Attack Simulator | Company Audit |
|---|---|---|
| ![Analyzer](docs/screenshots/analyzer.png) | ![Attack simulator](docs/screenshots/attacks.png) | ![Audit](docs/screenshots/audit.png) |

## Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser — React + Vite + Tailwind + Recharts"]
        UI[Pages & components]
        SHA[Web Crypto SHA-1<br/>k-anonymity]
    end
    subgraph API["FastAPI backend"]
        MW[Middleware: CORS · CSP/HSTS headers ·<br/>slowapi rate limit · log redaction]
        R[Routers]
        S[Services: zxcvbn · attacks · leak check ·<br/>NIST · ML · generator · audit]
        DB[(SQLite dev /<br/>PostgreSQL prod)]
        ML[[TF-IDF + LogReg<br/>model.joblib]]
    end
    HIBP[(HaveIBeenPwned range API)]
    LLM[(Gemini / Groq — optional)]
    UI -- "HTTPS + JWT" --> MW --> R --> S
    S --> DB
    S --> ML
    SHA -- "5-char hash prefix only" --> HIBP
    S -- "interests only" --> LLM
```

More diagrams (request flow, k-anonymity sequence, data model): [`docs/architecture.md`](docs/architecture.md)

## Tech stack

| Layer | Tools |
|---|---|
| Backend | Python 3.11, FastAPI, Pydantic v2, SQLAlchemy 2 |
| Database | SQLite (local), PostgreSQL (production, via `DATABASE_URL`) |
| Password analysis | zxcvbn, custom pattern checks, HaveIBeenPwned range API |
| ML | scikit-learn (TF-IDF char n-grams + Logistic Regression, Random Forest comparison), pandas, joblib |
| Auth & security | JWT (python-jose), bcrypt (passlib), slowapi rate limiting, CSP/HSTS headers, log redaction |
| LLM | Google Gemini or Groq via REST (`httpx`), offline fallback |
| Frontend | React 18, Vite, Tailwind CSS, Recharts, React Router |
| DevOps | Docker, docker-compose, nginx, GitHub Actions, Render blueprint, AWS EC2 guide |

## Project structure

```
BreachLens/
├── backend/
│   ├── app/
│   │   ├── main.py          # app wiring: middleware, routers, startup
│   │   ├── core/            # config, database, security (bcrypt/JWT), deps (RBAC), headers, limiter, log redaction
│   │   ├── models/          # SQLAlchemy tables: User, AnalysisHistory, AuditReport
│   │   ├── schemas/         # Pydantic request/response shapes (validation)
│   │   ├── services/        # the actual logic (strength, attacks, nist, ml, generator, hibp, audit...)
│   │   ├── routers/         # HTTP endpoints
│   │   └── data/            # top-10k common passwords, passphrase wordlist
│   ├── tests/               # 61 pytest tests
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/{pages,components,api,utils}
│   ├── nginx.conf
│   └── Dockerfile
├── ml/                      # train.py, generate_synthetic.py, model.joblib, metrics.json
├── scripts/                 # make_demo_audit_csv.py
├── samples/                 # demo_employees.csv
├── docs/                    # architecture.md, screenshots/
├── docker-compose.yml  render.yaml  .env.example
└── README.md  LEARNING.md  INTERVIEW_PREP.md
```

## Run it locally

**Prerequisites:** Python 3.11+, Node.js 20+.

```bash
# 1. Configure
cp .env.example .env            # then edit JWT_SECRET_KEY and ADMIN_PASSWORD

# 2. Backend
cd backend
python3.11 -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python ../ml/train.py           # optional: model.joblib is already included
uvicorn app.main:app --reload   # API on http://localhost:8000  (docs: /docs)

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev                     # UI on http://localhost:5173
```

Log in as the admin with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from your `.env` to use Company Audit. Try it with `samples/demo_employees.csv`, or make a fresh one:

```bash
python scripts/make_demo_audit_csv.py --count 100
```

**Run the tests:**

```bash
cd backend && pytest -v
```

### Enable the AI generator (optional)

Get a free key from [Google AI Studio](https://aistudio.google.com/app/apikey) or [Groq](https://console.groq.com/keys), then in `.env`:

```
LLM_PROVIDER=gemini          # or groq
GEMINI_API_KEY=your-key      # or GROQ_API_KEY
```

Without a key the app silently uses the offline generator, so it always works.

### Use the real Kaggle dataset (optional)

Download the [Password Strength Classifier dataset](https://www.kaggle.com/datasets/bhavikbb/password-strength-classifier-dataset), save it as `ml/data/data.csv`, and re-run `python ml/train.py`. Without it, training uses a synthetic zxcvbn-labelled dataset.

## Run with Docker

```bash
cp .env.example .env     # edit secrets
docker compose up --build
```

Open **http://localhost:8080**. Compose starts PostgreSQL, the API, and nginx (which serves React and proxies `/api`).

## Deployment

### Option A — Render (free tier)

1. Push this repo to GitHub.
2. In Render: **New → Blueprint**, pick the repo. `render.yaml` creates the PostgreSQL DB, the API (Docker) and the static frontend.
3. After the first deploy, set the env vars marked "sync: false":
   - API: `FRONTEND_ORIGIN=https://<your-frontend>.onrender.com`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, optional LLM keys.
   - Frontend: `VITE_API_URL=https://<your-api>.onrender.com`, then **Manual Deploy → Clear cache & deploy** (Vite bakes this in at build time).
4. Render provides HTTPS automatically. `ENVIRONMENT=production` turns on HSTS.

> Free Render services sleep after inactivity, so the first request can take ~30 s.

### Option B — AWS EC2

1. **Launch** an Ubuntu 24.04 `t3.small` (or `t2.micro` for testing). Security group: allow SSH (22) from *your IP only*, HTTP (80) and HTTPS (443) from anywhere.
2. **Install Docker:**
   ```bash
   sudo apt update && sudo apt install -y docker.io docker-compose-v2 git
   sudo usermod -aG docker ubuntu && newgrp docker
   ```
3. **Get the code and configure:**
   ```bash
   git clone https://github.com/<you>/BreachLens.git && cd BreachLens
   cp .env.example .env && nano .env   # strong JWT_SECRET_KEY, ADMIN_PASSWORD, POSTGRES_PASSWORD,
                                       # ENVIRONMENT=production, FRONTEND_ORIGIN=https://your-domain
   ```
4. **Expose on port 80:** in `docker-compose.yml` change the frontend port to `"80:80"`, then `docker compose up -d --build`.
5. **HTTPS:** point a domain at the instance's Elastic IP and put Caddy or Certbot+nginx in front (e.g. run Caddy with `reverse_proxy localhost:8080` and keep compose on 8080). Then enable the HSTS line in `frontend/nginx.conf`.
6. **Updates:** `git pull && docker compose up -d --build`.

## API endpoints

Interactive docs: `http://localhost:8000/docs`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/analyze` | optional | Full analysis: score, entropy, weaknesses, ML, attacks, leak check, NIST. `save_history: true` saves derived numbers |
| POST | `/api/generate` | — | 3 passphrases (zxcvbn score 4) from optional interests |
| POST | `/api/auth/register` | — | Create user account → JWT |
| POST | `/api/auth/login` | — | Log in → JWT (rate limited 5/min) |
| GET | `/api/auth/me` | user | Current user |
| GET | `/api/history` | user | Your saved analyses |
| DELETE | `/api/history` | user | Clear your history |
| POST | `/api/audit/upload` | **admin** | Upload `employee_id,sha1_hash` CSV |
| GET | `/api/audit` | **admin** | List audits |
| GET | `/api/audit/{id}` | **admin** | Audit details |
| GET | `/api/audit/{id}/report.csv` · `.pdf` | **admin** | Download report |
| GET | `/api/model/metrics` | — | ML training metrics |
| GET | `/api/health` | — | Health check |

## Security design

- **Passwords are never stored, logged or returned.** Responses contain only derived data; history has no password column; a test hunts for a "canary" password in responses, logs and every DB row.
- **Log redaction**: access logs never include bodies, and a logging filter scrubs `password`, `token`, personal-info fields from any log line.
- **k-anonymity** for breach checks — the full hash never leaves the browser.
- **bcrypt** for account passwords; constant-time login path for unknown emails (no user enumeration).
- **JWT** with expiry; **RBAC** via `require_admin` dependency.
- **Rate limiting** (slowapi): 60/min default, 120/min analyze, 5/min login, 10/min register/audit, 20/min generate.
- **Pydantic validation**: max lengths everywhere; CSV size/row limits; plaintext-password columns rejected.
- **CORS** restricted to the frontend origin; **security headers** (CSP, X-Frame-Options, nosniff, HSTS in production, no-store).
- **Secrets only from environment variables**; `.env` is git-ignored.
- **`secrets` module** for all security-relevant randomness.

## Future improvements

- Store JWT in an HttpOnly cookie (+ CSRF token) instead of localStorage
- Alembic database migrations
- Redis-backed rate limiter for multiple server instances
- Async HIBP lookups for large audits, run as a background job
- Train on the full Kaggle dataset; add length/character-class features to the ML model
- Browser extension that warns on weak passwords at sign-up forms
- Multi-factor authentication and account lockout notifications
- HIBP NTLM-hash support for real Active Directory audits

## Learn more

- 📘 [`LEARNING.md`](LEARNING.md) — a beginner's tour of the codebase
- 🎤 [`INTERVIEW_PREP.md`](INTERVIEW_PREP.md) — 30 interview Q&As and a 60-second pitch

> ⚠️ Educational project. Use only demo data in the Company Audit. Crack-time numbers are estimates for comparison, not guarantees.
