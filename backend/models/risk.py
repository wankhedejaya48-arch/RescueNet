from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

RiskLevel = Literal["low", "moderate", "high", "severe", "extreme"]


class RiskDriver(BaseModel):
    name: str
    value: str
    description: str


class VulnerabilityBreakdown(BaseModel):
    elderly: str = "MODERATE"
    outdoor_workers: str = "HIGH"
    children: str = "MODERATE"
    limited_cooling_access: str = "MODERATE"
    density_level: str = "MODERATE"
    vulnerability_score: int = Field(default=50, ge=0, le=100)


class PeakHeatWindow(BaseModel):
    time: datetime
    formatted_time: str
    risk_score: int = Field(ge=0, le=100)
    risk_level: RiskLevel
    temperature_c: float | None = None
    apparent_temperature_c: float | None = None
    humidity_percent: int | None = None
    uv_index: float | None = None
    estimated_wbgt_c: float | None = None
    utci_c: float | None = None


class RiskResponse(BaseModel):
    location: str
    assessed_at: datetime
    level: RiskLevel
    risk_category: str = "MODERATE"
    score: int = Field(ge=0, le=100, description="Deterministic weather and thermal risk score (0-100)")
    explanation: str = "Composite assessment of thermal indicators, environmental heat exposure, and population vulnerability."
    recommended_actions: list[str] = Field(default_factory=list)
    drivers: list[RiskDriver] = Field(default_factory=list)
    vulnerability: VulnerabilityBreakdown | None = None
    temperature_c: float | None = None
    humidity_percent: int | None = None
    heat_index_c: float | None = None
    wbgt_c: float | None = None
    utci_c: float | None = None
    source: str = "open-meteo+thermal"
    peak_window: PeakHeatWindow | None = None


class LocationRisk(BaseModel):
    id: str
    name: str
    ward: str
    latitude: float
    longitude: float
    risk_level: RiskLevel
    risk_score: int = Field(ge=0, le=100)
    temperature_c: float | None = None
    wbgt_c: float | None = None
    utci_c: float | None = None
    heat_index_c: float | None = None
    vulnerability_level: str = "MODERATE"
    recommended_action: str = "Maintain hydration and standard precautions."


class LocationsResponse(BaseModel):
    locations: list[LocationRisk]
    source: str = "open-meteo+thermal"


class WardDetail(BaseModel):
    id: str
    name: str
    ward_no: str
    latitude: float
    longitude: float
    temperature_c: float
    humidity_percent: int
    heat_index_c: float
    wbgt_c: float
    utci_c: float
    risk_score: int
    risk_level: str
    vulnerability_level: str
    vulnerability: VulnerabilityBreakdown
    recommended_action: str
    explanation: str
    facilities: list[dict] = Field(default_factory=list)


class WardsResponse(BaseModel):
    wards: list[WardDetail]
    city_average_risk: int = 50
    active_alerts_count: int = 0
    source: str = "open-meteo+thermal"
