from fastapi import APIRouter, HTTPException

from models.risk import WardDetail, WardsResponse
from services.ward_service import get_all_wards, get_ward_detail

router = APIRouter(prefix="/api", tags=["Wards"])


@router.get("/wards", response_model=WardsResponse)
async def read_wards() -> WardsResponse:
    """Retrieve ward-level GIS heat metrics, UTCI, WBGT, and demographic vulnerability across Pune."""
    try:
        return await get_all_wards()
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Ward heat data is currently unavailable.") from exc


@router.get("/wards/{ward_id}", response_model=WardDetail)
async def read_ward(ward_id: str) -> WardDetail:
    """Retrieve detailed heat-risk breakdown, vulnerability indicators, and facilities for a specific ward."""
    ward = await get_ward_detail(ward_id)
    if not ward:
        raise HTTPException(status_code=404, detail=f"Ward '{ward_id}' not found.")
    return ward
