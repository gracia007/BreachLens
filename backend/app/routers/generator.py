"""POST /api/generate - create 3 strong, memorable passphrases."""
from fastapi import APIRouter, Request

from app.core.limiter import limiter
from app.schemas.generator import GenerateRequest, GenerateResponse
from app.services.generator import generate_passphrases

router = APIRouter(prefix="/api", tags=["generator"])


@router.post("/generate", response_model=GenerateResponse)
@limiter.limit("20/minute")  # LLM calls cost quota, so a tighter limit
def generate(request: Request, body: GenerateRequest):
    return generate_passphrases(body.interests)
