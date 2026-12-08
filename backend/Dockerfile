# BreachLens API image
# Build from the PROJECT ROOT (it needs both backend/ and ml/):
#   docker build -f backend/Dockerfile -t breachlens-api .
FROM python:3.11-slim

# Don't write .pyc files; print logs immediately
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Install dependencies first (this layer is cached until requirements.txt changes)
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

# Copy the code and the trained model
COPY backend/ backend/
COPY ml/model.joblib ml/metrics.json ml/

# Run as a non-root user (if the app is ever compromised, the attacker isn't root)
RUN useradd --create-home appuser && chown -R appuser /app
USER appuser

WORKDIR /app/backend
EXPOSE 8000

# --proxy-headers: trust X-Forwarded-For from the reverse proxy so rate limiting
# sees the real client IP instead of the proxy's IP.
# ${PORT:-8000}: Render tells us which port to use via $PORT.
CMD uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips="*"
