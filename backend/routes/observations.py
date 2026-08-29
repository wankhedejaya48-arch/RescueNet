from fastapi import APIRouter, HTTPException
from models.observation import FieldObservation, ObservationListResponse, ObservationResponse
from services.observation_service import get_all_observations, save_observation

router = APIRouter(tags=["Observations"])


@router.post("/api/observations", response_model=ObservationResponse)
@router.post("/api/heat-check", response_model=ObservationResponse)
@router.post("/observations", response_model=ObservationResponse)
async def submit_observation(observation: FieldObservation):
    """
    Submit a field observation / Heat Check from the mobile app.
    Persists data locally and in memory for Pune Heat Action Plan.
    """
    try:
        return save_observation(observation)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/api/observations", response_model=ObservationListResponse)
@router.get("/api/heat-check", response_model=ObservationListResponse)
@router.get("/observations", response_model=ObservationListResponse)
async def list_observations():
    """
    Retrieve all recorded Heat Check observations for dashboard & monitoring.
    """
    try:
        return get_all_observations()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
