from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional
from pydantic import BaseModel, Field


class SurveySubmission(BaseModel):
    survey_id: str = Field(default="s1", description="Survey identifier (e.g. s1, s2)")
    ward: str = Field(default="Shivajinagar", description="Ward name")
    daily_sun_exposure_hours: Optional[str] = Field(default="2-4 hours", description="Hours of direct sun exposure daily")
    commute_water_available: Optional[str] = Field(default="Sometimes", description="Drinking water availability during commute")
    cooling_center_awareness: Optional[str] = Field(default="Yes / Always", description="Awareness of municipal cooling centers")
    improvement_feedback: Optional[str] = Field(default="", description="Suggestions for city heat action plan")
    rating: Optional[int] = Field(default=None, description="Rating from 1 to 5 for cooling centers")
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class SurveyResponse(BaseModel):
    status: str = "ok"
    submission_id: str
    message: str = "Survey response recorded successfully."
    recorded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class SurveyStats(BaseModel):
    total_surveys: int
    hydration_access_rate: float
    cooling_center_awareness_rate: float
    high_sun_exposure_percentage: float
    average_facility_rating: float


class SurveyListResponse(BaseModel):
    total_responses: int
    stats: SurveyStats
    responses: list[SurveySubmission]
