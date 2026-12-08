# BreachLens

See your password the way an attacker does.

**Live demo:** [breachlens-web.onrender.com](https://breachlens-web.onrender.com) *(free hosting, so the first load can take ~30 s)*

![Python](https://img.shields.io/badge/Python-3.11-blue) ![FastAPI](https://img.shields.io/badge/FastAPI-0.115-teal) ![React](https://img.shields.io/badge/React-18-61dafb) ![Tests](https://img.shields.io/badge/tests-61%20passing-brightgreen)

## Features

- **Analyzer**: zxcvbn score, an ML model's prediction, entropy and a list of weaknesses
- **Attack simulator**: time to crack under dictionary, rule-based, smart, credential-stuffing and brute-force attacks
- **Private breach check**: the password is hashed in the browser and only 5 characters of the hash are sent (k-anonymity)
- **Personal info check**: flags your name, birth year, pet and similar details, including leetspeak versions
- **Passphrase generator**: Gemini or Groq, with an offline fallback, and every result is verified as very strong
- **NIST SP 800-63B grader**
- **Company audit (admin)**: upload SHA-1 hashes, never passwords, and get a PDF/CSV report

## Tech stack

- **Backend:** FastAPI · SQLAlchemy · PostgreSQL · scikit-learn · JWT + bcrypt
- **Frontend:** React · Vite · Tailwind
- **DevOps:** Docker · GitHub Actions · Render

## Security

- Passwords are never stored, logged or returned. A test checks responses, logs and the database for a planted password.
- Breach checks use k-anonymity, so the full hash never leaves the browser.
- bcrypt for account passwords, JWT with role-based access control, and rate limiting on login.
- Input validation, CORS restricted to the frontend, CSP/HSTS headers, and secrets kept only in environment variables.

## Run locally

```bash
cp .env.example .env              # set JWT_SECRET_KEY and ADMIN_PASSWORD

cd backend && python3.11 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload     # http://localhost:8000/docs
```

In a second terminal:

```bash
cd frontend && npm install && npm run dev   # http://localhost:5173
```

Run the tests with `cd backend && pytest`. Use `samples/demo_employees.csv` to try the company audit.

## More

- [Architecture](docs/architecture.md)
- [How the code works](LEARNING.md)
- [Interview notes](INTERVIEW_PREP.md)

> Educational project. Crack times are estimates, not guarantees.
