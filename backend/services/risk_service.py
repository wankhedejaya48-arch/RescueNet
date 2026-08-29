"""Deterministic human-centric heat health risk engine combining weather, thermal stress, and vulnerability."""

from __future__ import annotations

from datetime import UTC, datetime

from models.risk import (
    LocationRisk,
    LocationsResponse,
    PeakHeatWindow,
    RiskDriver,
    RiskLevel,
    RiskResponse,
    VulnerabilityBreakdown,
)
from models.thermal import ThermalStressResponse
from models.weather import WeatherResponse
from services.thermal_service import (
    ThermalCalculationError,
    calculate_thermal_stress,
    thermal_inputs_from_weather,
)
from services.weather_service import (
    DEFAULT_LATITUDE,
    DEFAULT_LONGITUDE,
    WeatherServiceError,
    format_pune_time,
    get_current_weather,
    get_forecast,
)

PUNE_WARDS = [
    {"id": "shivajinagar", "name": "Shivajinagar", "ward": "Ward 5", "latitude": 18.5308, "longitude": 73.8475},
    {"id": "yerawada", "name": "Yerawada", "ward": "Ward 12", "latitude": 18.5530, "longitude": 73.8765},
    {"id": "kothrud", "name": "Kothrud", "ward": "Ward 34", "latitude": 18.5074, "longitude": 73.8077},
    {"id": "hadapsar", "name": "Hadapsar", "ward": "Ward 21", "latitude": 18.5089, "longitude": 73.9260},
    {"id": "katraj", "name": "Katraj", "ward": "Ward 40", "latitude": 18.4575, "longitude": 73.8677},
    {"id": "baner", "name": "Baner", "ward": "Ward 9", "latitude": 18.5590, "longitude": 73.7868},
    {"id": "dhanori", "name": "Dhanori", "ward": "Ward 3", "latitude": 18.5832, "longitude": 73.8967},
    {"id": "khadki", "name": "Khadki", "ward": "Ward 7", "latitude": 18.5658, "longitude": 73.8415},
    {"id": "bibwewadi", "name": "Bibwewadi", "ward": "Ward 38", "latitude": 18.4721, "longitude": 73.8619},
    {"id": "vishrantwadi", "name": "Vishrantwadi", "ward": "Ward 4", "latitude": 18.5694, "longitude": 73.8762},
]


class RiskServiceError(Exception):
    """Raised when risk information cannot be prepared."""


async def get_risk_summary(
    location: str,
    latitude: float | None = None,
    longitude: float | None = None,
) -> RiskResponse:
    lat = latitude if latitude is not None else DEFAULT_LATITUDE
    lon = longitude if longitude is not None else DEFAULT_LONGITUDE
    try:
        weather = await get_current_weather(
            latitude=lat,
            longitude=lon,
            location=location,
        )
        thermal = calculate_thermal_stress(
            thermal_inputs_from_weather(
                weather, latitude=lat, longitude=lon
            )
        )
    except (WeatherServiceError, ThermalCalculationError) as exc:
        raise RiskServiceError("Weather or thermal data dependency failed") from exc

    score, level, drivers = calculate_risk_assessment(weather, thermal)
    category, explanation, rec_actions = _get_risk_metadata(score, level)

    # Vulnerability estimation for general city / ward
    vulnerability = VulnerabilityBreakdown(
        elderly="HIGH" if score >= 60 else "MODERATE",
        outdoor_workers="VERY_HIGH" if score >= 45 else "HIGH" if score >= 25 else "MODERATE",
        children="HIGH" if score >= 60 else "MODERATE",
        limited_cooling_access="HIGH" if score >= 55 else "MODERATE",
        density_level="HIGH",
        vulnerability_score=68 if score >= 60 else 52,
    )

    peak_window: PeakHeatWindow | None = None
    try:
        forecast_res = await get_forecast(latitude=lat, longitude=lon, location=location)
        today_date = weather.observed_at.date()
        today_hourly = [obs for obs in forecast_res.hourly if obs.observed_at.date() == today_date]
        if not today_hourly and forecast_res.hourly:
            today_hourly = forecast_res.hourly[:24]

        max_p_score = -1
        best_p_obs = None
        best_p_stress = None
        best_p_level: RiskLevel = "low"

        for obs in today_hourly:
            try:
                w_obs = WeatherResponse(
                    location=location,
                    observed_at=obs.observed_at,
                    conditions=obs,
                    source="open-meteo",
                )
                t_inputs = thermal_inputs_from_weather(w_obs, latitude=lat, longitude=lon)
                t_stress = calculate_thermal_stress(t_inputs)
                h_score, h_level, _ = calculate_risk_assessment(w_obs, t_stress)
                if h_score > max_p_score:
                    max_p_score = h_score
                    best_p_obs = obs
                    best_p_stress = t_stress
                    best_p_level = h_level
            except (ThermalCalculationError, ValueError):
                continue

        if best_p_obs and best_p_stress and max_p_score >= 0:
            formatted = format_pune_time(best_p_obs.observed_at)
            peak_window = PeakHeatWindow(
                time=best_p_obs.observed_at,
                formatted_time=formatted,
                risk_score=max_p_score,
                risk_level=best_p_level,
                temperature_c=best_p_obs.temperature_c,
                apparent_temperature_c=best_p_obs.apparent_temperature_c,
                humidity_percent=best_p_obs.humidity_percent,
                uv_index=best_p_obs.uv_index,
                estimated_wbgt_c=best_p_stress.estimated_wbgt_c,
                utci_c=best_p_stress.utci_c,
            )
    except (WeatherServiceError, ThermalCalculationError, ValueError):
        peak_window = None

    return RiskResponse(
        location=weather.location,
        assessed_at=datetime.now(UTC),
        level=level,
        risk_category=category,
        score=score,
        explanation=explanation,
        recommended_actions=rec_actions,
        drivers=drivers,
        vulnerability=vulnerability,
        temperature_c=weather.conditions.temperature_c,
        humidity_percent=weather.conditions.humidity_percent,
        heat_index_c=thermal.heat_index_c,
        wbgt_c=thermal.estimated_wbgt_c,
        utci_c=thermal.utci_c,
        source="open-meteo+thermal",
        peak_window=peak_window,
    )


def calculate_risk_assessment(
    weather: WeatherResponse, thermal: ThermalStressResponse
) -> tuple[int, RiskLevel, list[RiskDriver]]:
    """Score current exposure with multi-metric human thermal stress weighting; maximum score is 100."""
    conditions = weather.conditions

    # Multi-metric score breakdown:
    # 1. WBGT (0-30 points)
    # 2. UTCI (0-25 points)
    # 3. Heat Index (0-20 points)
    # 4. Air Temperature & Apparent Temperature (0-10 points)
    # 5. Solar Radiation / UV Index (0-10 points)
    # 6. Wind cooling penalty (0-5 points)

    score = 0
    drivers: list[RiskDriver] = []

    # WBGT contribution (up to 45 pts)
    wbgt = thermal.estimated_wbgt_c
    if wbgt >= 32:
        wbgt_pts = 45
    elif wbgt >= 30:
        wbgt_pts = 30
    elif wbgt >= 28:
        wbgt_pts = 20
    elif wbgt >= 26:
        wbgt_pts = 10
    else:
        wbgt_pts = 0
    score += wbgt_pts
    if wbgt_pts > 0:
        drivers.append(RiskDriver(
            name="Estimated WBGT",
            value=f"{wbgt:.1f}°C",
            description=f"Estimated outdoor WBGT component contributes {wbgt_pts} points.",
        ))

    # Heat Index contribution (up to 30 pts)
    hi = thermal.heat_index_c
    if hi >= 46:
        hi_pts = 30
    elif hi >= 39:
        hi_pts = 20
    elif hi >= 32:
        hi_pts = 12
    elif hi >= 27:
        hi_pts = 5
    else:
        hi_pts = 0
    score += hi_pts
    if hi_pts > 0:
        drivers.append(RiskDriver(
            name="Heat Index",
            value=f"{hi:.1f}°C",
            description=f"NWS Heat Index component contributes {hi_pts} points.",
        ))

    # UTCI contribution (up to 10 pts)
    utci = thermal.utci_c
    if utci >= 46:
        utci_pts = 10
    elif utci >= 38:
        utci_pts = 8
    elif utci >= 32:
        utci_pts = 5
    elif utci >= 26:
        utci_pts = 2
    else:
        utci_pts = 0
    score += utci_pts
    if utci_pts > 0:
        drivers.append(RiskDriver(
            name="Universal Thermal Climate Index (UTCI)",
            value=f"{utci:.1f}°C",
            description=f"UTCI equivalent temperature component contributes {utci_pts} points.",
        ))

    # Air temperature (up to 12 pts)
    temp = conditions.temperature_c or 25.0
    if temp >= 40:
        temp_pts = 12
    elif temp >= 35:
        temp_pts = 7
    elif temp >= 30:
        temp_pts = 3
    else:
        temp_pts = 0
    score += temp_pts
    if temp_pts > 0:
        drivers.append(RiskDriver(
            name="Air temperature",
            value=f"{temp:.1f}°C",
            description=f"Air temperature component contributes {temp_pts} points.",
        ))

    # Relative humidity (up to 5 pts)
    rh = conditions.humidity_percent or 50
    if rh >= 75:
        rh_pts = 5
    elif rh >= 60:
        rh_pts = 3
    elif rh >= 50:
        rh_pts = 1
    else:
        rh_pts = 0
    score += rh_pts
    if rh_pts > 0:
        drivers.append(RiskDriver(
            name="Relative humidity",
            value=f"{rh:.0f}%",
            description=f"Relative humidity component contributes {rh_pts} points.",
        ))

    # Solar & UV (up to 8 pts)
    uv = conditions.uv_index or 0.0
    solar = conditions.solar_radiation_w_m2 or 0.0
    sun_pts = 0
    if uv >= 8 or solar >= 700:
        sun_pts = 8
    elif uv >= 6 or solar >= 450:
        sun_pts = 5
    elif uv >= 3 or solar >= 200:
        sun_pts = 2
    score += sun_pts
    if sun_pts > 0:
        drivers.append(RiskDriver(
            name="Solar radiation & UV",
            value=f"UV {uv:.0f} • {solar:.0f} W/m²",
            description=f"Direct radiant load component contributes {sun_pts} points.",
        ))

    # Wind reduction factor (up to 5 pts)
    wind = conditions.wind_speed_kph if conditions.wind_speed_kph is not None else 10.0
    if wind <= 5:
        wind_pts = 5
    elif wind <= 10:
        wind_pts = 3
    elif wind <= 20:
        wind_pts = 1
    else:
        wind_pts = 0
    score += wind_pts
    if wind_pts > 0:
        drivers.append(RiskDriver(
            name="Wind speed",
            value=f"{wind:.1f} km/h",
            description=f"Low wind speed ({wind:.1f} km/h) contributes {wind_pts} points.",
        ))

    if not drivers:
        drivers.append(RiskDriver(
            name="Current conditions",
            value="Low contribution",
            description="All available weather and thermal component inputs are below scoring thresholds.",
        ))

    bounded_score = max(0, min(100, round(score)))

    # Determine risk level
    if bounded_score >= 81:
        level: RiskLevel = "severe"
    elif bounded_score >= 61:
        level = "severe"
    elif bounded_score >= 41:
        level = "high"
    elif bounded_score >= 21:
        level = "moderate"
    else:
        level = "low"

    return bounded_score, level, drivers


def _get_risk_metadata(score: int, level: RiskLevel) -> tuple[str, str, list[str]]:
    if score >= 81:
        category = "EXTREME"
        rec_actions = [
            "Issue emergency municipal heat advisory.",
            "Avoid all unnecessary outdoor activity and direct sun exposure.",
            "Halt outdoor manual labor during peak hours (11:30 AM - 4:30 PM).",
            "Open air-conditioned municipal cooling shelters.",
            "Maintain continuous hydration with electrolytes/ORS.",
        ]
        explanation = "Extreme heat stress: severe thermal index combined with intense solar exposure posing dangerous physiological strain."
    elif score >= 61:
        category = "VERY_HIGH"
        rec_actions = [
            "Limit outdoor activities, especially during peak afternoon hours.",
            "Mandate shaded rest breaks every 45 minutes for outdoor workers.",
            "Distribute ORS and drinking water at public transit stops.",
            "Monitor elderly individuals, pregnant women, and young children closely.",
            "Utilize municipal cooling zones and shaded areas.",
        ]
        explanation = "Very high thermal stress: elevated WBGT and UTCI indices significantly increase heat exhaustion and heat stroke risks."
    elif score >= 41:
        category = "HIGH"
        rec_actions = [
            "Limit prolonged outdoor exertion and direct sunlight exposure.",
            "Increase fluid and water intake before feeling thirsty.",
            "Provide shaded rest areas for field and construction staff.",
            "Check on vulnerable neighbors and pets.",
        ]
        explanation = "High heat load: ambient temperatures and humidity generate notable thermal discomfort and strain."
    elif score >= 21:
        category = "MODERATE"
        rec_actions = [
            "Stay hydrated by drinking water at regular intervals.",
            "Take periodic rest breaks in shade when outdoors.",
            "Wear light, breathable cotton clothing.",
        ]
        explanation = "Moderate thermal conditions: safe for normal activity with regular hydration and sensible sun awareness."
    else:
        category = "LOW"
        rec_actions = [
            "Normal outdoor activity. Standard health precautions.",
        ]
        explanation = "Low thermal stress: comfortable meteorological conditions with minimal human health risk."

    return category, explanation, rec_actions


async def get_locations() -> LocationsResponse:
    from services.ward_service import get_all_wards

    wards_res = await get_all_wards()
    locations = [
        LocationRisk(
            id=w.id,
            name=w.name,
            ward=w.ward_no,
            latitude=w.latitude,
            longitude=w.longitude,
            risk_level="extreme" if w.risk_level == "EXTREME" else "severe" if w.risk_level == "VERY_HIGH" else "high" if w.risk_level == "HIGH" else "moderate" if w.risk_level == "MODERATE" else "low",
            risk_score=w.risk_score,
            temperature_c=w.temperature_c,
            wbgt_c=w.wbgt_c,
            utci_c=w.utci_c,
            heat_index_c=w.heat_index_c,
            vulnerability_level=w.vulnerability_level,
            recommended_action=w.recommended_action,
        )
        for w in wards_res.wards
    ]
    return LocationsResponse(locations=locations, source="open-meteo+thermal")
