# BreachLens Architecture

## System overview

```mermaid
flowchart LR
    subgraph Browser["User's browser (React + Vite)"]
        UI[Pages & components]
        SHA[Web Crypto SHA-1<br/>k-anonymity check]
    end

    subgraph Server["BreachLens API (FastAPI)"]
        MW[Middleware<br/>CORS · security headers ·<br/>rate limit · safe access log]
        R[Routers<br/>analyze · generate · auth ·<br/>history · audit · model]
        S[Services<br/>strength · attacks · leak_check ·<br/>nist · ml_model · generator ·<br/>hibp · audit]
        DB[(SQLite / PostgreSQL<br/>users · history · audits)]
        ML[[model.joblib<br/>TF-IDF + LogReg]]
    end

    HIBP[(HaveIBeenPwned<br/>range API)]
    LLM[(Gemini / Groq<br/>optional)]

    UI -- "HTTPS JSON + JWT" --> MW --> R --> S
    S --> DB
    S --> ML
    SHA -- "first 5 hex chars only" --> HIBP
    S -- "audit: 5-char prefixes" --> HIBP
    S -- "interests only" --> LLM
```

## Request flow: analysing a password

```mermaid
sequenceDiagram
    participant U as User
    participant FE as React (Analyzer.jsx)
    participant API as FastAPI /api/analyze
    participant SV as Services
    U->>FE: types "Rahul@123"
    Note over FE: useDebounce waits 400 ms<br/>after the last keystroke
    FE->>API: POST {password, personal_info, breached}
    Note over API: Pydantic validates (1-128 chars)<br/>rate limiter checks IP
    API->>SV: analyze_strength (zxcvbn, entropy, weaknesses)
    API->>SV: predict_strength (ML model)
    API->>SV: simulate_attacks (dictionary, hybrid, brute force...)
    API->>SV: check_personal_info + grade_nist
    SV-->>API: numbers & labels only
    API-->>FE: JSON report (no password field)
    FE-->>U: meter, charts, checklists
```

## Breach check (k-anonymity)

```mermaid
sequenceDiagram
    participant B as Browser
    participant H as api.pwnedpasswords.com
    B->>B: SHA-1("P@ssw0rd") = 21BD12DC183F740EE76F27B78EB39C8AD972A757
    B->>H: GET /range/21BD1   (Add-Padding: true)
    H-->>B: ~800 suffixes + counts (+ padding rows)
    B->>B: look for "2DC183F740EE76F27B78EB39C8AD972A757" locally
```

## Data model

```mermaid
erDiagram
    USERS ||--o{ ANALYSIS_HISTORY : has
    USERS ||--o{ AUDIT_REPORTS : creates
    USERS {
        int id
        string email
        string hashed_password "bcrypt"
        string role "user | admin"
    }
    ANALYSIS_HISTORY {
        int id
        datetime created_at
        int score
        int length
        float entropy_bits
        string ml_label
        json weaknesses "codes only"
    }
    AUDIT_REPORTS {
        string id "secrets.token_urlsafe"
        string filename
        json summary
        json rows "employee_id + flags, no hashes"
    }
```
