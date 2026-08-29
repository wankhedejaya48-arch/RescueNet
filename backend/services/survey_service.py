from __future__ import annotations

import json
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path

from models.survey import SurveyListResponse, SurveyResponse, SurveyStats, SurveySubmission

DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"
SURVEY_FILE = DATA_DIR / "surveys.json"

# In-memory initial seed surveys for Pune Municipal Corporation
_IN_MEMORY_SURVEYS: list[SurveySubmission] = [
    SurveySubmission(
        survey_id="s1",
        ward="Shivajinagar",
        daily_sun_exposure_hours="4+ hours",
        commute_water_available="Sometimes",
        cooling_center_awareness="Yes / Always",
        improvement_feedback="More misting fans and ORS distribution near bus stands.",
        rating=4,
        timestamp=datetime.now(timezone.utc),
    ),
    SurveySubmission(
        survey_id="s1",
        ward="Hadapsar",
        daily_sun_exposure_hours="4+ hours",
        commute_water_available="No / Not sure",
        cooling_center_awareness="No / Not sure",
        improvement_feedback="Need shaded rest shelters along industrial belt.",
        rating=3,
        timestamp=datetime.now(timezone.utc),
    ),
    SurveySubmission(
        survey_id="s2",
        ward="Yerawada",
        daily_sun_exposure_hours="2-4 hours",
        commute_water_available="Yes / Always",
        cooling_center_awareness="Yes / Always",
        improvement_feedback="Drinking water is good, need more shaded benches.",
        rating=5,
        timestamp=datetime.now(timezone.utc),
    ),
]


def _ensure_storage() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not SURVEY_FILE.exists():
        with open(SURVEY_FILE, "w", encoding="utf-8") as f:
            json.dump([s.model_dump(mode="json") for s in _IN_MEMORY_SURVEYS], f, indent=2)


def save_survey(survey: SurveySubmission) -> SurveyResponse:
    _ensure_storage()
    _IN_MEMORY_SURVEYS.append(survey)
    try:
        data = [s.model_dump(mode="json") for s in _IN_MEMORY_SURVEYS]
        with open(SURVEY_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
    except Exception as e:
        print(f"Warning: Could not write survey to file: {e}")

    submission_id = str(uuid.uuid4())
    return SurveyResponse(
        submission_id=submission_id,
        message="Survey response recorded successfully in Pune civic database.",
    )


def get_all_surveys() -> SurveyListResponse:
    _ensure_storage()
    surveys: list[SurveySubmission] = _IN_MEMORY_SURVEYS
    if SURVEY_FILE.exists():
        try:
            with open(SURVEY_FILE, "r", encoding="utf-8") as f:
                raw = json.load(f)
                surveys = [SurveySubmission(**item) for item in raw]
        except Exception:
            surveys = _IN_MEMORY_SURVEYS

    total = len(surveys)
    if total == 0:
        stats = SurveyStats(
            total_surveys=0,
            hydration_access_rate=65.0,
            cooling_center_awareness_rate=58.0,
            high_sun_exposure_percentage=45.0,
            average_facility_rating=4.2,
        )
        return SurveyListResponse(total_responses=0, stats=stats, responses=[])

    water_yes = sum(1 for s in surveys if s.commute_water_available in ("Yes / Always", "Yes"))
    cooling_yes = sum(1 for s in surveys if s.cooling_center_awareness in ("Yes / Always", "Yes"))
    high_sun = sum(1 for s in surveys if s.daily_sun_exposure_hours in ("4+ hours", "Yes / Always"))
    ratings = [s.rating for s in surveys if s.rating is not None]
    avg_rating = round(sum(ratings) / len(ratings), 1) if ratings else 4.0

    stats = SurveyStats(
        total_surveys=total,
        hydration_access_rate=round((water_yes / total) * 100, 1),
        cooling_center_awareness_rate=round((cooling_yes / total) * 100, 1),
        high_sun_exposure_percentage=round((high_sun / total) * 100, 1),
        average_facility_rating=avg_rating,
    )

    return SurveyListResponse(total_responses=total, stats=stats, responses=surveys)
