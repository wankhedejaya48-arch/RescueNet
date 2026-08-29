from typing import Literal

from fastapi import APIRouter, Query

from services.advisory_service import MultilingualAdvisoryResponse, get_advisories

router = APIRouter(prefix="/api", tags=["Advisories"])


@router.get("/advisories", response_model=MultilingualAdvisoryResponse)
async def read_advisories(
    risk_level: str = Query(default="HIGH", description="Risk level (LOW, MODERATE, HIGH, VERY_HIGH, EXTREME)"),
    risk_score: int = Query(default=55, ge=0, le=100),
    language: Literal["en", "mr", "hi"] = Query(default="en", description="Language code: en (English), mr (Marathi), hi (Hindi)"),
) -> MultilingualAdvisoryResponse:
    """Generate dynamic multilingual health and occupational heat advisories in English, Marathi, or Hindi."""
    return get_advisories(risk_level=risk_level, risk_score=risk_score, language=language)
