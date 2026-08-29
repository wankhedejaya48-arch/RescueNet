from fastapi import APIRouter, HTTPException
from models.survey import SurveyListResponse, SurveyResponse, SurveySubmission
from services.survey_service import get_all_surveys, save_survey

router = APIRouter(tags=["Surveys"])


@router.post("/api/survey", response_model=SurveyResponse)
@router.post("/survey", response_model=SurveyResponse)
async def submit_survey_response(survey: SurveySubmission):
    """
    Submit a citizen heat impact survey response.
    Persists data for municipal policy and heat action planning.
    """
    try:
        return save_survey(survey)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/api/survey", response_model=SurveyListResponse)
@router.get("/survey", response_model=SurveyListResponse)
async def list_survey_responses():
    """
    Retrieve all survey responses and aggregated statistics for dashboard/admin use.
    """
    try:
        return get_all_surveys()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
