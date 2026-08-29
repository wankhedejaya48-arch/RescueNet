from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from pathlib import Path

from models.observation import FieldObservation, ObservationListResponse, ObservationResponse

DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"
OBSERVATIONS_FILE = DATA_DIR / "observations.json"

_IN_MEMORY_OBSERVATIONS: list[FieldObservation] = [
    FieldObservation(
        location_ward="Shivajinagar",
        feeling="Hot",
        shade_available="Partially",
        water_available="Yes",
        cooling_location="Yes",
        temperature_c=32.4,
        humidity_percent=68,
        wind_speed_kph=12.5,
        solar_radiation_w_m2=650.0,
        heat_index_c=38.2,
        wbgt_c=28.7,
        utci_c=34.2,
        risk_level="HIGH",
        timestamp=datetime.now(timezone.utc),
    ),
    FieldObservation(
        location_ward="Hadapsar",
        feeling="Very Hot",
        shade_available="No",
        water_available="No",
        cooling_location="No",
        temperature_c=33.8,
        humidity_percent=65,
        wind_speed_kph=8.0,
        solar_radiation_w_m2=820.0,
        heat_index_c=40.5,
        wbgt_c=30.1,
        utci_c=36.8,
        risk_level="VERY_HIGH",
        timestamp=datetime.now(timezone.utc),
    ),
]


def _ensure_storage() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not OBSERVATIONS_FILE.exists():
        with open(OBSERVATIONS_FILE, "w", encoding="utf-8") as f:
            json.dump([o.model_dump(mode="json") for o in _IN_MEMORY_OBSERVATIONS], f, indent=2)


def save_observation(observation: FieldObservation) -> ObservationResponse:
    _ensure_storage()
    _IN_MEMORY_OBSERVATIONS.append(observation)
    try:
        data = [o.model_dump(mode="json") for o in _IN_MEMORY_OBSERVATIONS]
        with open(OBSERVATIONS_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
    except Exception as e:
        print(f"Warning: Could not write observation to file: {e}")

    obs_id = str(uuid.uuid4())
    return ObservationResponse(
        observation_id=obs_id,
        message="Observation recorded successfully in Pune Heat Action Plan.",
    )


def get_all_observations() -> ObservationListResponse:
    _ensure_storage()
    observations: list[FieldObservation] = _IN_MEMORY_OBSERVATIONS
    if OBSERVATIONS_FILE.exists():
        try:
            with open(OBSERVATIONS_FILE, "r", encoding="utf-8") as f:
                raw = json.load(f)
                observations = [FieldObservation(**item) for item in raw]
        except Exception:
            observations = _IN_MEMORY_OBSERVATIONS

    return ObservationListResponse(
        total_observations=len(observations),
        observations=observations,
        summary={
            "total": len(observations),
            "high_risk_count": sum(1 for o in observations if o.risk_level in ("HIGH", "VERY_HIGH", "EXTREME")),
            "shade_deficit_rate": round(
                (sum(1 for o in observations if o.shade_available == "No") / max(1, len(observations))) * 100, 1
            ),
        },
    )
