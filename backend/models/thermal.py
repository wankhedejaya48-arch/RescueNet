from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

HeatIndexMethod = Literal["simple", "rothfusz"]
ThermalStressLevel = Literal["normal", "caution", "extreme_caution", "danger", "extreme_danger"]
UTCIStressLevel = Literal[
    "extreme_cold_stress",
    "very_strong_cold_stress",
    "strong_cold_stress",
    "moderate_cold_stress",
    "slight_cold_stress",
    "no_thermal_stress",
    "moderate_heat_stress",
    "strong_heat_stress",
    "very_strong_heat_stress",
    "extreme_heat_stress",
]


class ThermalInputs(BaseModel):
    """Normalized meteorological inputs used by the thermal engine."""

    air_temperature_c: float = Field(ge=-90, le=70)
    relative_humidity_percent: float = Field(ge=0, le=100)
    wind_speed_kph: float = Field(ge=0)
    surface_pressure_hpa: float = Field(gt=0)
    solar_radiation_w_m2: float = Field(ge=0)
    direct_radiation_w_m2: float = Field(ge=0)
    diffuse_radiation_w_m2: float = Field(ge=0)
    observed_at: datetime
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    dew_point_c: float | None = None


class ThermalContext(BaseModel):
    """Compatibility context retained for the existing risk-service boundary."""

    air_temperature_c: float
    relative_humidity_percent: int
    wind_speed_kph: float
    source: str


class ThermalMethodology(BaseModel):
    heat_index: str
    wbgt: str
    utci: str = "Universal Thermal Climate Index (UTCI) 6th order regression"
    limitations: list[str]


class ThermalStressResponse(BaseModel):
    # Core scientific metrics
    heat_index_c: float
    heat_index_method: HeatIndexMethod
    estimated_wbgt_c: float
    natural_wet_bulb_temperature_c: float
    estimated_globe_temperature_c: float
    utci_c: float = 0.0
    mean_radiant_temperature_c: float = 0.0
    thermal_stress_level: ThermalStressLevel
    utci_stress_level: str = "no_thermal_stress"
    thermal_stress_factors: list[str]
    methodology: ThermalMethodology

    # Unified API convenience fields
    temperature: float | None = None
    humidity: float | None = None
    wind_speed: float | None = None
    solar_radiation: float | None = None
    heat_index: float | None = None
    wbgt: float | None = None
    utci: float | None = None
    risk_level: str | None = None
