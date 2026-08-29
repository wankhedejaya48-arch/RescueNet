from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal, Optional
from pydantic import BaseModel, Field


class FieldObservation(BaseModel):
    location_ward: str = Field(default="Pune", description="Ward name or current location")
    feeling: Literal["Comfortable", "Warm", "Hot", "Very Hot", "Extremely Hot"] = "Hot"
    shade_available: Literal["Yes", "Partially", "No"] = "Partially"
    water_available: Literal["Yes", "No", "Don't know"] = "Yes"
    cooling_location: Literal["Yes", "No", "Don't know"] = "Yes"
    temperature_c: Optional[float] = Field(default=None, description="Ambient air temperature in °C")
    humidity_percent: Optional[int] = Field(default=None, description="Relative humidity %")
    wind_speed_kph: Optional[float] = Field(default=None, description="Wind speed in km/h")
    solar_radiation_w_m2: Optional[float] = Field(default=None, description="Solar irradiance in W/m²")
    heat_index_c: Optional[float] = Field(default=None, description="NWS Heat Index in °C")
    wbgt_c: Optional[float] = Field(default=None, description="Wet Bulb Globe Temperature in °C")
    utci_c: Optional[float] = Field(default=None, description="Universal Thermal Climate Index in °C")
    risk_level: Optional[str] = Field(default="HIGH", description="Calculated risk level (LOW, MODERATE, HIGH, VERY_HIGH, EXTREME)")
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ObservationResponse(BaseModel):
    status: str = "ok"
    observation_id: str
    message: str = "Observation recorded successfully in Pune Heat Action Plan."
    stored_locally: bool = True
    recorded_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ObservationListResponse(BaseModel):
    total_observations: int
    observations: list[FieldObservation]
    summary: dict[str, object] = Field(default_factory=dict)
