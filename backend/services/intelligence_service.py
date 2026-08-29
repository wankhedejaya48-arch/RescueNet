"""Service logic for historical intelligence, dynamic early warnings, alerts, multilingual support, and admin triggers."""

from __future__ import annotations

import asyncio
from datetime import UTC, datetime
import logging
from threading import Lock
from typing import Any

from models.intelligence import (
    AdminActionItem,
    AdminTriggerPayload,
    AdminTriggerResponse,
    AlertsResponse,
    HeatAlert,
    HourlyHeatPoint,
    MunicipalResponseSummary,
    ResponseActionItem,
    ResponseActionsResponse,
    SendAlertPayload,
    SendAlertResponse,
    TrendsResponse,
    WardAdminActionsResponse,
)
from models.risk import RiskLevel
from models.weather import WeatherResponse
from services.risk_service import PUNE_WARDS, calculate_risk_assessment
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
    get_forecast,
)

logger = logging.getLogger("heatwatch.alerts")
logger.setLevel(logging.INFO)

_state_lock = Lock()
_alert_status_store: dict[str, str] = {}
_action_status_store: dict[str, str] = {}
_admin_dispatches: list[dict[str, Any]] = []


class IntelligenceServiceError(Exception):
    """Raised when intelligence data processing fails."""


DEFAULT_ACTIONS: list[dict] = [
    {
        "id": "act-1",
        "title": "Prepare hydration resources",
        "description": "Ensure public parks, transit stops, and markets have accessible drinking water supplies.",
        "audience": "Ward offices",
        "stage": "BEFORE PEAK",
        "priority": "Plan ahead",
        "status": "pending",
    },
    {
        "id": "act-2",
        "title": "Verify cooling locations",
        "description": "Confirm operational readiness and air conditioning/shade at municipal libraries and shelters.",
        "audience": "Health teams",
        "stage": "BEFORE PEAK",
        "priority": "Plan ahead",
        "status": "pending",
    },
    {
        "id": "act-3",
        "title": "Check ORS availability",
        "description": "Verify inventory of oral rehydration salts (ORS) at local primary healthcare centers.",
        "audience": "Health teams",
        "stage": "BEFORE PEAK",
        "priority": "Plan ahead",
        "status": "pending",
    },
    {
        "id": "act-4",
        "title": "Notify field teams",
        "description": "Issue operational heat advisory and mandatory break schedules to outdoor municipal maintenance staff.",
        "audience": "Field operations",
        "stage": "BEFORE PEAK",
        "priority": "Plan ahead",
        "status": "pending",
    },
    {
        "id": "act-5",
        "title": "Monitor outdoor workers",
        "description": "Enforce mandatory shaded rest breaks and hydration for high-exposure outdoor labor teams.",
        "audience": "Field operations",
        "stage": "DURING PEAK",
        "priority": "Today",
        "status": "pending",
    },
    {
        "id": "act-6",
        "title": "Activate cooling centers",
        "description": "Open public shaded municipal cooling facilities to vulnerable pedestrians and commuters.",
        "audience": "Ward offices",
        "stage": "DURING PEAK",
        "priority": "Today",
        "status": "pending",
    },
    {
        "id": "act-7",
        "title": "Increase public messaging",
        "description": "Broadcast heat avoidance guidance via municipal public announcement systems and digital boards.",
        "audience": "Communications team",
        "stage": "DURING PEAK",
        "priority": "Today",
        "status": "pending",
    },
    {
        "id": "act-8",
        "title": "Monitor high-risk wards",
        "description": "Dispatch mobile health assistance units to high-density commercial hubs and transit stations.",
        "audience": "Health teams",
        "stage": "DURING PEAK",
        "priority": "Today",
        "status": "pending",
    },
    {
        "id": "act-9",
        "title": "Review heat incidents",
        "description": "Collect and summarize heat-stress medical incidence reports from primary health centers.",
        "audience": "Health teams",
        "stage": "AFTER PEAK",
        "priority": "Plan ahead",
        "status": "pending",
    },
    {
        "id": "act-10",
        "title": "Reassess resource levels",
        "description": "Restock drinking water stations and ORS distribution packs for the next operational cycle.",
        "audience": "Ward offices",
        "stage": "AFTER PEAK",
        "priority": "Plan ahead",
        "status": "pending",
    },
    {
        "id": "act-11",
        "title": "Record observations",
        "description": "Log ward-level field observations and peak thermal stress impacts to refine local response.",
        "audience": "Field operations",
        "stage": "AFTER PEAK",
        "priority": "Plan ahead",
        "status": "pending",
    },
]


async def get_24h_heat_trend(
    location: str = "Pune",
    latitude: float | None = None,
    longitude: float | None = None,
) -> TrendsResponse:
    lat = latitude if latitude is not None else DEFAULT_LATITUDE
    lon = longitude if longitude is not None else DEFAULT_LONGITUDE

    try:
        forecast_res = await get_forecast(latitude=lat, longitude=lon, location=location)
    except WeatherServiceError as exc:
        raise IntelligenceServiceError("Unable to retrieve forecast data for heat trend") from exc

    if not forecast_res.hourly:
        return TrendsResponse(
            location=location,
            latitude=lat,
            longitude=lon,
            generated_at=datetime.now(UTC),
            points=[],
            peak_point=None,
        )

    today_date = datetime.now(UTC).date()
    today_hourly = [obs for obs in forecast_res.hourly if obs.observed_at.date() == today_date]
    if not today_hourly:
        today_hourly = forecast_res.hourly[:24]

    points: list[HourlyHeatPoint] = []
    max_score = -1
    peak_idx = -1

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
            h_score, h_level, _, _, _, _ = calculate_risk_assessment(w_obs, t_stress)

            formatted_time = format_pune_time(obs.observed_at)
            point = HourlyHeatPoint(
                time=obs.observed_at,
                formatted_time=formatted_time,
                temperature_c=obs.temperature_c,
                apparent_temperature_c=obs.apparent_temperature_c,
                humidity_percent=obs.humidity_percent,
                heat_index_c=t_stress.heat_index_c,
                estimated_wbgt_c=t_stress.estimated_wbgt_c,
                utci_c=t_stress.utci_c,
                uv_index=obs.uv_index,
                risk_score=h_score,
                risk_level=h_level,
                is_peak=False,
            )
            points.append(point)
            if h_score > max_score:
                max_score = h_score
                peak_idx = len(points) - 1
        except (ThermalCalculationError, ValueError):
            continue

    peak_point: HourlyHeatPoint | None = None
    if 0 <= peak_idx < len(points):
        points[peak_idx].is_peak = True
        peak_point = points[peak_idx]

    return TrendsResponse(
        location=location,
        latitude=lat,
        longitude=lon,
        generated_at=datetime.now(UTC),
        points=points,
        peak_point=peak_point,
    )


async def get_heat_alerts() -> AlertsResponse:
    async def process_ward_alert(loc: dict) -> list[HeatAlert]:
        alerts_list: list[HeatAlert] = []
        try:
            trend = await get_24h_heat_trend(
                location=loc["name"],
                latitude=loc["latitude"],
                longitude=loc["longitude"],
            )
            peak = trend.peak_point
            if not peak:
                return []

            alert_id = f"alert-{loc['id']}"

            with _state_lock:
                status_override = _alert_status_store.get(alert_id, "active")

            rec_map: dict[RiskLevel, str] = {
                "low": "Maintain standard routine preparedness and hydration checks.",
                "moderate": "Stay hydrated and take periodic breaks in shade.",
                "high": "Limit prolonged outdoor activity and protect outdoor workers.",
                "severe": "Avoid unnecessary outdoor activity. Activate cooling/water advisories.",
                "extreme": "Issue emergency heat advisory. Recommend immediate protective measures.",
            }

            rec_map_mr: dict[RiskLevel, str] = {
                "low": "नेहमीप्रमाणे दैनंदिन कामे चालू ठेवा.",
                "moderate": "भरपूर पाणी प्या आणि उन्हात सावलीचा आधार घ्या.",
                "high": "दुपारच्या उन्हात जास्त वेळ फिरणे टाळा आणि कामगारांची काळजी घ्या.",
                "severe": "उष्णतेचा ताण वाढला आहे. दीर्घकाळ बाहेर राहणे टाळा आणि पुरेसे पाणी प्या.",
                "extreme": "आपत्कालीन उष्णता इशारा. थेट उन्हात जाणे टाळा आणि तातडीने सावली/थंड जागेत थांबा.",
            }

            rec_map_hi: dict[RiskLevel, str] = {
                "low": "सामान्य दिनचर्या जारी रखें।",
                "moderate": "नियमित पानी पीते रहें और छाया में रहें।",
                "high": "धूप में अधिक समय बिताने से बचें और मजदूरों का ध्यान रखें।",
                "severe": "गर्मी का प्रकोप अधिक है। धूप में निकलने से बचें और पर्याप्त पानी पिएं।",
                "extreme": "आपातकालीन हीटवेव चेतावनी। तुरंत ठंडे स्थान पर रहें और सुरक्षा उपाय अपनाएं।",
            }

            created_time_str = f"Today, {format_pune_time(datetime.now(UTC))}"
            current_point = trend.points[0] if trend.points else peak
            current_risk_score = current_point.risk_score if current_point else peak.risk_score

            category = "Critical" if peak.risk_level in ("severe", "extreme") else "Advisories"

            # Primary meteorological alert
            alerts_list.append(
                HeatAlert(
                    id=alert_id,
                    alert_type=f"{peak.risk_level.upper()} HEAT ADVISORY - {loc['name']}",
                    category=category,
                    severity=peak.risk_level,
                    ward=loc["name"],
                    ward_id=loc["id"],
                    risk_score=peak.risk_score,
                    current_risk_score=current_risk_score,
                    expected_peak_score=peak.risk_score,
                    expected_peak_time=peak.formatted_time,
                    created_at=created_time_str,
                    status=status_override,  # type: ignore
                    recommended_response=rec_map.get(peak.risk_level, "Prepare hydration and municipal response."),
                    reason=f"WBGT {peak.estimated_wbgt_c:.1f}°C and UTCI {peak.utci_c:.1f}°C exceed physiological comfort bands.",
                    translations={
                        "mr": {
                            "alert_type": f"{loc['name']} - उष्णता इशारा",
                            "recommended_response": rec_map_mr.get(peak.risk_level, "पाणी प्या आणि काळजी घ्या."),
                            "reason": f"उष्णतेचा निर्देशांक (WBGT {peak.estimated_wbgt_c:.1f}°C) वाढला आहे.",
                        },
                        "hi": {
                            "alert_type": f"{loc['name']} - हीटवेव अलर्ट",
                            "recommended_response": rec_map_hi.get(peak.risk_level, "हाइड्रेटेड रहें और धूप से बचें।"),
                            "reason": f"थर्मल स्ट्रेस इंडेक्स (WBGT {peak.estimated_wbgt_c:.1f}°C) अधिक है।",
                        },
                    },
                )
            )

            # Public facility notices (Hydration Points & Cooling Centres)
            if loc["id"] in ("shivajinagar", "hadapsar", "yerawada"):
                alerts_list.append(
                    HeatAlert(
                        id=f"kiosk-{loc['id']}",
                        alert_type=f"PMC Hydration & ORS Kiosk Active - {loc['name']}",
                        category="Hydration Points",
                        severity="moderate",
                        ward=loc["name"],
                        ward_id=loc["id"],
                        risk_score=current_risk_score,
                        current_risk_score=current_risk_score,
                        expected_peak_score=peak.risk_score,
                        expected_peak_time=peak.formatted_time,
                        created_at=created_time_str,
                        status="active",
                        recommended_response="Free drinking water and ORS packets available at transit station.",
                        reason="Municipal Heat Action Plan deployment for pedestrian hydration.",
                        translations={
                            "mr": {
                                "alert_type": f"महापालिका मोफत जल व ओआरएस केंद्र - {loc['name']}",
                                "recommended_response": "बसस्थानक व बाजारपेठ परिसरात मोफत पिण्याचे पाणी उपलब्ध.",
                                "reason": "नागरिकांच्या सुविधेसाठी महापालिकेचे जल केंद्र सुरू.",
                            },
                            "hi": {
                                "alert_type": f"पीएमसी नि:शुल्क पेयजल व ओआरएस केंद्र - {loc['name']}",
                                "recommended_response": "बस स्टैंड के पास मुफ्त पेयजल और ओआरएस उपलब्ध है।",
                                "reason": "गर्मी राहत योजना के तहत जल केंद्र संचालित।",
                            },
                        },
                    )
                )

            if loc["id"] in ("yerawada", "hadapsar") and peak.risk_score >= 40:
                alerts_list.append(
                    HeatAlert(
                        id=f"cooling-{loc['id']}",
                        alert_type=f"Municipal Shaded Cooling Hub Open - {loc['name']}",
                        category="Cooling Centres",
                        severity="high",
                        ward=loc["name"],
                        ward_id=loc["id"],
                        risk_score=peak.risk_score,
                        current_risk_score=current_risk_score,
                        expected_peak_score=peak.risk_score,
                        expected_peak_time=peak.formatted_time,
                        created_at=created_time_str,
                        status="active",
                        recommended_response="Shaded seating, misting fans, and medical first-aid available for public.",
                        reason="Elevated WBGT triggering cooling center readiness.",
                        translations={
                            "mr": {
                                "alert_type": f"थंड सावली केंद्र खुले - {loc['name']}",
                                "recommended_response": "पंखे, पिण्याचे पाणी आणि प्रथमोपचाराची सोय उपलब्ध.",
                                "reason": "तीव्र उन्हामुळे नागरिकांच्या विश्रांतीसाठी केंद्र सुरू.",
                            },
                            "hi": {
                                "alert_type": f"नगर निगम कूलिंग सेंटर खुला - {loc['name']}",
                                "recommended_response": "पंखे, पीने का पानी और प्राथमिक उपचार की सुविधा।",
                                "reason": "गर्मी से बचाव हेतु कूलिंग सेंटर चालू किया गया।",
                            },
                        },
                    )
                )

            return alerts_list
        except Exception:
            return []

    results = await asyncio.gather(*[process_ward_alert(loc) for loc in PUNE_WARDS])
    alerts: list[HeatAlert] = [item for sublist in results for item in sublist]
    active_count = sum(1 for a in alerts if a.status == "active")
    return AlertsResponse(alerts=alerts, active_count=active_count)


def update_alert_status(alert_id: str, new_status: str) -> None:
    if new_status not in ("active", "acknowledged", "resolved"):
        raise ValueError(f"Invalid alert status: {new_status}")
    with _state_lock:
        _alert_status_store[alert_id] = new_status


def send_demo_alert(payload: SendAlertPayload) -> SendAlertResponse:
    """Simulate sending an SMS or WhatsApp notification (Demo Mode with explicit logging)."""
    now = datetime.now(UTC)
    log_line = (
        f"[DEMO NOTIFICATION] Channel: {payload.channel.upper()} | Recipient: {payload.recipient} "
        f"| Ward: {payload.ward} | Risk: {payload.risk_level} | Lang: {payload.language} | Msg: {payload.message}"
    )
    print(f"\n========================================\n{log_line}\n========================================\n")
    logger.info(log_line)

    return SendAlertResponse(
        status="DEMO NOTIFICATION",
        delivery_status="simulated",
        channel=payload.channel,
        recipient=payload.recipient,
        language=payload.language,
        risk_level=payload.risk_level,
        ward=payload.ward,
        message=payload.message,
        timestamp=now,
        log_notice="Notification processed in DEMO MODE. Provider gateway abstracted.",
    )


async def get_ward_admin_actions(ward_name: str) -> WardAdminActionsResponse:
    """Return administrative trigger readiness based on ward risk level."""
    # Find matching ward or default
    matched = next((w for w in PUNE_WARDS if w["name"].lower() == ward_name.lower()), PUNE_WARDS[0])
    trend = await get_24h_heat_trend(location=matched["name"], latitude=matched["latitude"], longitude=matched["longitude"])
    peak = trend.peak_point
    risk_score = peak.risk_score if peak else 65
    risk_level = "VERY_HIGH" if risk_score >= 60 else "HIGH" if risk_score >= 40 else "MODERATE"

    actions = [
        AdminActionItem(
            action_code="ACTIVATE_COOLING_CENTRE",
            title="Activate Municipal Cooling Shelters",
            description="Open air-conditioned libraries and shaded transit halls to commuters.",
            department="Municipal Administration",
            trigger_threshold="Risk >= 60 (VERY_HIGH)",
            status="READY_TO_TRIGGER" if risk_score >= 60 else "STANDBY",
        ),
        AdminActionItem(
            action_code="DEPLOY_WATER_TANKERS",
            title="Deploy Emergency Water Tankers & ORS",
            description="Position municipal water tankers at high-density labor and market clusters.",
            department="Water Supply & Sanitation",
            trigger_threshold="Risk >= 40 (HIGH)",
            status="READY_TO_TRIGGER" if risk_score >= 40 else "STANDBY",
        ),
        AdminActionItem(
            action_code="OUTDOOR_WORK_ADVISORY",
            title="Issue Mandatory Outdoor Labor Break Advisory",
            description="Enforce cessation of direct-sun manual construction from 12:00 to 4:00 PM.",
            department="Labor & Building Inspectorate",
            trigger_threshold="Risk >= 60 (VERY_HIGH)",
            status="READY_TO_TRIGGER" if risk_score >= 60 else "STANDBY",
        ),
        AdminActionItem(
            action_code="AMBULANCE_HEAT_PREPAREDNESS",
            title="Mobilize Heat Stroke Quick-Response Units",
            description="Alert 108 Emergency Response and Sassoon Hospital Heat Stroke Wing.",
            department="Health & Disaster Management",
            trigger_threshold="Risk >= 75 (EXTREME)",
            status="READY_TO_TRIGGER" if risk_score >= 75 else "STANDBY",
        ),
    ]

    return WardAdminActionsResponse(
        ward=matched["name"],
        risk_level=risk_level,
        risk_score=risk_score,
        readiness_status="ACTIVE_MONITORING",
        recommended_actions=actions,
    )


def trigger_admin_action(payload: AdminTriggerPayload) -> AdminTriggerResponse:
    """Record an administrative Heat Action Plan trigger."""
    now = datetime.now(UTC)
    with _state_lock:
        _admin_dispatches.append({
            "ward": payload.ward,
            "action": payload.action,
            "department": payload.department,
            "dispatched_at": now.isoformat(),
        })

    msg = f"Administrative trigger '{payload.action}' successfully registered for {payload.ward} ({payload.department})."
    print(f"\n[ADMIN TRIGGER] {msg}\n")
    return AdminTriggerResponse(
        status="dispatched",
        action=payload.action,
        ward=payload.ward,
        risk_level=payload.priority,
        department=payload.department,
        dispatched_at=now,
        message=msg,
    )


async def get_response_actions() -> ResponseActionsResponse:
    actions: list[ResponseActionItem] = []

    with _state_lock:
        for item in DEFAULT_ACTIONS:
            st = _action_status_store.get(item["id"], item["status"])
            actions.append(
                ResponseActionItem(
                    id=item["id"],
                    title=item["title"],
                    description=item["description"],
                    audience=item["audience"],
                    stage=item["stage"],
                    priority=item["priority"],
                    status=st,  # type: ignore
                )
            )

    pending_count = sum(1 for a in actions if a.status == "pending")
    completed_count = sum(1 for a in actions if a.status == "completed")

    return ResponseActionsResponse(
        actions=actions,
        pending_count=pending_count,
        completed_count=completed_count,
    )


def update_action_status(action_id: str, new_status: str) -> None:
    if new_status not in ("pending", "in_progress", "completed"):
        raise ValueError(f"Invalid action status: {new_status}")
    with _state_lock:
        _action_status_store[action_id] = new_status


async def get_municipal_summary() -> MunicipalResponseSummary:
    alerts_res = await get_heat_alerts()
    actions_res = await get_response_actions()

    high_risk_wards = sum(
        1 for a in alerts_res.alerts if a.risk_score >= 25 or a.severity in ("moderate", "high", "severe", "extreme")
    )

    return MunicipalResponseSummary(
        active_alerts=alerts_res.active_count,
        high_risk_wards=high_risk_wards,
        actions_pending=actions_res.pending_count,
        actions_completed=actions_res.completed_count,
    )
