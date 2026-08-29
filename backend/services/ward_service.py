"""Ward-level GIS heat risk and demographic vulnerability profiling for Pune Municipal Corporation."""

from __future__ import annotations

import asyncio
from typing import Any

from models.risk import VulnerabilityBreakdown, WardDetail, WardsResponse
from services.thermal_service import (
    ThermalCalculationError,
    calculate_thermal_stress,
    thermal_inputs_from_weather,
)
from services.weather_service import (
    WeatherServiceError,
    get_current_weather,
)

PUNE_WARDS_DATA: list[dict[str, Any]] = [
    {
        "id": "shivajinagar",
        "name": "Shivajinagar",
        "ward_no": "Ward 5",
        "latitude": 18.5308,
        "longitude": 73.8475,
        "vulnerability": {
            "elderly": "HIGH",
            "outdoor_workers": "HIGH",
            "children": "MODERATE",
            "limited_cooling_access": "MODERATE",
            "density_level": "VERY_HIGH",
            "vulnerability_score": 72,
        },
        "facilities": [
            {"name": "Sassoon General Hospital", "type": "Hospital / Heat Stroke Unit", "distance_km": 2.1, "status": "Operational"},
            {"name": "PMC Shivajinagar Shaded Transit Hub", "type": "Cooling Kiosk", "distance_km": 0.4, "status": "Active"},
            {"name": "Sambhajinagar Urban Primary Health Centre", "type": "UPHC", "distance_km": 1.2, "status": "Operational"},
        ],
    },
    {
        "id": "hadapsar",
        "name": "Hadapsar",
        "ward_no": "Ward 21",
        "latitude": 18.5089,
        "longitude": 73.9260,
        "vulnerability": {
            "elderly": "MODERATE",
            "outdoor_workers": "VERY_HIGH",
            "children": "HIGH",
            "limited_cooling_access": "HIGH",
            "density_level": "VERY_HIGH",
            "vulnerability_score": 85,
        },
        "facilities": [
            {"name": "Hadapsar General Hospital", "type": "Hospital", "distance_km": 1.5, "status": "Operational"},
            {"name": "Gadital Transit Cooling Center", "type": "Cooling Kiosk", "distance_km": 0.6, "status": "Active"},
            {"name": "Magarpatta Health Kiosk", "type": "UPHC", "distance_km": 2.3, "status": "Operational"},
        ],
    },
    {
        "id": "yerawada",
        "name": "Yerawada",
        "ward_no": "Ward 12",
        "latitude": 18.5530,
        "longitude": 73.8765,
        "vulnerability": {
            "elderly": "HIGH",
            "outdoor_workers": "VERY_HIGH",
            "children": "VERY_HIGH",
            "limited_cooling_access": "VERY_HIGH",
            "density_level": "VERY_HIGH",
            "vulnerability_score": 88,
        },
        "facilities": [
            {"name": "Rajiv Gandhi Hospital Yerawada", "type": "Hospital", "distance_km": 0.8, "status": "Operational"},
            {"name": "Yerawada Market Shaded Hydration Kiosk", "type": "Hydration Station", "distance_km": 0.3, "status": "Active"},
        ],
    },
    {
        "id": "kothrud",
        "name": "Kothrud",
        "ward_no": "Ward 34",
        "latitude": 18.5074,
        "longitude": 73.8077,
        "vulnerability": {
            "elderly": "VERY_HIGH",
            "outdoor_workers": "MODERATE",
            "children": "LOW",
            "limited_cooling_access": "LOW",
            "density_level": "HIGH",
            "vulnerability_score": 58,
        },
        "facilities": [
            {"name": "Sutar Hospital Kothrud", "type": "Hospital", "distance_km": 1.1, "status": "Operational"},
            {"name": "Karve Road Senior Citizen Shaded Lounge", "type": "Cooling Center", "distance_km": 0.5, "status": "Active"},
        ],
    },
    {
        "id": "katraj",
        "name": "Katraj",
        "ward_no": "Ward 40",
        "latitude": 18.4575,
        "longitude": 73.8677,
        "vulnerability": {
            "elderly": "MODERATE",
            "outdoor_workers": "HIGH",
            "children": "MODERATE",
            "limited_cooling_access": "MODERATE",
            "density_level": "HIGH",
            "vulnerability_score": 64,
        },
        "facilities": [
            {"name": "Katraj Municipal Dispensary", "type": "UPHC", "distance_km": 0.9, "status": "Operational"},
            {"name": "Katraj Zoo Transit Shade & ORS Kiosk", "type": "Hydration Station", "distance_km": 0.4, "status": "Active"},
        ],
    },
    {
        "id": "baner",
        "name": "Baner",
        "ward_no": "Ward 9",
        "latitude": 18.5590,
        "longitude": 73.7868,
        "vulnerability": {
            "elderly": "LOW",
            "outdoor_workers": "VERY_HIGH",
            "children": "LOW",
            "limited_cooling_access": "LOW",
            "density_level": "MODERATE",
            "vulnerability_score": 54,
        },
        "facilities": [
            {"name": "Baner PMC Maternity & General Clinic", "type": "UPHC", "distance_km": 1.4, "status": "Operational"},
            {"name": "Balewadi High Street Worker Rest Station", "type": "Cooling Kiosk", "distance_km": 1.0, "status": "Active"},
        ],
    },
    {
        "id": "dhanori",
        "name": "Dhanori",
        "ward_no": "Ward 3",
        "latitude": 18.5832,
        "longitude": 73.8967,
        "vulnerability": {
            "elderly": "MODERATE",
            "outdoor_workers": "VERY_HIGH",
            "children": "HIGH",
            "limited_cooling_access": "HIGH",
            "density_level": "HIGH",
            "vulnerability_score": 76,
        },
        "facilities": [
            {"name": "Dhanori Urban Health Centre", "type": "UPHC", "distance_km": 0.7, "status": "Operational"},
            {"name": "Lohegaon Road Hydration Post", "type": "Hydration Station", "distance_km": 0.5, "status": "Active"},
        ],
    },
    {
        "id": "khadki",
        "name": "Khadki",
        "ward_no": "Ward 7",
        "latitude": 18.5658,
        "longitude": 73.8415,
        "vulnerability": {
            "elderly": "HIGH",
            "outdoor_workers": "HIGH",
            "children": "MODERATE",
            "limited_cooling_access": "MODERATE",
            "density_level": "HIGH",
            "vulnerability_score": 66,
        },
        "facilities": [
            {"name": "Cantonment General Hospital Khadki", "type": "Hospital", "distance_km": 0.9, "status": "Operational"},
            {"name": "Khadki Railway Station Public Shade Area", "type": "Cooling Kiosk", "distance_km": 0.2, "status": "Active"},
        ],
    },
    {
        "id": "bibwewadi",
        "name": "Bibwewadi",
        "ward_no": "Ward 38",
        "latitude": 18.4721,
        "longitude": 73.8619,
        "vulnerability": {
            "elderly": "HIGH",
            "outdoor_workers": "MODERATE",
            "children": "MODERATE",
            "limited_cooling_access": "MODERATE",
            "density_level": "HIGH",
            "vulnerability_score": 62,
        },
        "facilities": [
            {"name": "Bibwewadi PMC General Dispensary", "type": "UPHC", "distance_km": 0.6, "status": "Operational"},
            {"name": "Pune-Satara Road Shade Kiosk", "type": "Hydration Station", "distance_km": 0.8, "status": "Active"},
        ],
    },
    {
        "id": "vishrantwadi",
        "name": "Vishrantwadi",
        "ward_no": "Ward 4",
        "latitude": 18.5694,
        "longitude": 73.8762,
        "vulnerability": {
            "elderly": "HIGH",
            "outdoor_workers": "HIGH",
            "children": "HIGH",
            "limited_cooling_access": "HIGH",
            "density_level": "VERY_HIGH",
            "vulnerability_score": 79,
        },
        "facilities": [
            {"name": "Tingre Nagar Municipal Clinic", "type": "UPHC", "distance_km": 1.1, "status": "Operational"},
            {"name": "Vishrantwadi Chowk Emergency ORS Post", "type": "Hydration Station", "distance_km": 0.2, "status": "Active"},
        ],
    },
]


def _get_recommendation_for_risk(risk_score: int, vulnerability_level: str) -> tuple[str, str]:
    if risk_score >= 80 or vulnerability_level == "VERY_HIGH" and risk_score >= 65:
        level = "EXTREME"
        action = "Issue emergency municipal heat advisory. Halt outdoor construction labor from 12-4 PM and activate cooling centers."
        explanation = "Extremely high thermal load combined with critical population exposure. Mandatory shade and emergency hydration activated."
    elif risk_score >= 60:
        level = "VERY_HIGH"
        action = "Activate public cooling centers, distribute ORS at transit points, and advise elderly residents to remain in cool indoor spaces."
        explanation = "Elevated thermal stress index (WBGT/UTCI) posing serious physiological strain on outdoor workers and vulnerable groups."
    elif risk_score >= 40:
        level = "HIGH"
        action = "Increase drinking water availability, enforce shaded rest breaks for field workers, and issue public hydration notices."
        explanation = "High ambient heat and solar radiation resulting in elevated thermal stress. Increased hydration recommended."
    elif risk_score >= 20:
        level = "MODERATE"
        action = "Maintain routine hydration, take periodic breaks in shade during afternoon peak hours."
        explanation = "Moderate thermal conditions; safe for normal activities with adequate fluid intake."
    else:
        level = "LOW"
        action = "Normal outdoor activity. Standard precautions."
        explanation = "Comfortable thermal climate index with minimal risk to public health."
    return level, action, explanation


async def get_ward_detail(ward_id: str) -> WardDetail | None:
    matched = next((w for w in PUNE_WARDS_DATA if w["id"].lower() == ward_id.lower()), None)
    if not matched:
        return None

    lat = matched["latitude"]
    lon = matched["longitude"]
    vuln_dict = matched["vulnerability"]
    vuln = VulnerabilityBreakdown(**vuln_dict)

    try:
        weather = await get_current_weather(latitude=lat, longitude=lon, location=matched["name"])
        t_inputs = thermal_inputs_from_weather(weather, latitude=lat, longitude=lon)
        t_stress = calculate_thermal_stress(t_inputs)
        temp_c = weather.conditions.temperature_c or 32.0
        rh = weather.conditions.humidity_percent or 60
        hi_c = t_stress.heat_index_c
        wbgt_c = t_stress.estimated_wbgt_c
        utci_c = t_stress.utci_c
    except (WeatherServiceError, ThermalCalculationError):
        temp_c = 32.5
        rh = 65
        hi_c = 38.2
        wbgt_c = 28.5
        utci_c = 33.8

    # Calculate composite ward risk score: 65% Environmental thermal stress + 35% demographic vulnerability
    # Normalize WBGT (20-35°C -> 0-100), UTCI (20-45°C -> 0-100), HI (25-45°C -> 0-100)
    wbgt_norm = max(0, min(100, (wbgt_c - 20) * 100 / 15))
    utci_norm = max(0, min(100, (utci_c - 20) * 100 / 25))
    hi_norm = max(0, min(100, (hi_c - 25) * 100 / 20))

    env_score = 0.40 * wbgt_norm + 0.35 * utci_norm + 0.25 * hi_norm
    composite_score = int(round(0.65 * env_score + 0.35 * vuln.vulnerability_score))
    composite_score = max(0, min(100, composite_score))

    vuln_level = "VERY_HIGH" if vuln.vulnerability_score >= 80 else "HIGH" if vuln.vulnerability_score >= 65 else "MODERATE" if vuln.vulnerability_score >= 45 else "LOW"
    risk_level, rec_action, explanation = _get_recommendation_for_risk(composite_score, vuln_level)

    return WardDetail(
        id=matched["id"],
        name=matched["name"],
        ward_no=matched["ward_no"],
        latitude=lat,
        longitude=lon,
        temperature_c=round(temp_c, 1),
        humidity_percent=int(rh),
        heat_index_c=round(hi_c, 1),
        wbgt_c=round(wbgt_c, 1),
        utci_c=round(utci_c, 1),
        risk_score=composite_score,
        risk_level=risk_level,
        vulnerability_level=vuln_level,
        vulnerability=vuln,
        recommended_action=rec_action,
        explanation=explanation,
        facilities=matched.get("facilities", []),
    )


async def get_all_wards() -> WardsResponse:
    tasks = [get_ward_detail(w["id"]) for w in PUNE_WARDS_DATA]
    results = await asyncio.gather(*tasks)
    wards = [w for w in results if w is not None]

    avg_risk = int(sum(w.risk_score for w in wards) / len(wards)) if wards else 50
    active_alerts = sum(1 for w in wards if w.risk_score >= 40)

    return WardsResponse(
        wards=wards,
        city_average_risk=avg_risk,
        active_alerts_count=active_alerts,
        source="open-meteo+thermal",
    )
