"""Pydantic schemas for historical trends, early warnings, alerts, and response tracking."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

from models.risk import RiskLevel


class HourlyHeatPoint(BaseModel):
    """Calculated heat risk and thermal point for a single hour."""

    time: datetime = Field(description="Observation timestamp in UTC")
    formatted_time: str = Field(description="Formatted local Pune time e.g. '09:00 AM'")
    temperature_c: float = Field(description="Air temperature in Celsius")
    apparent_temperature_c: float | None = Field(default=None, description="Apparent temperature in Celsius")
    humidity_percent: float | None = Field(default=None, description="Relative humidity percentage")
    heat_index_c: float | None = Field(default=None, description="NWS Heat Index in Celsius")
    estimated_wbgt_c: float | None = Field(default=None, description="Estimated WBGT in Celsius")
    utci_c: float | None = Field(default=None, description="UTCI in Celsius")
    uv_index: float | None = Field(default=None, description="UV index")
    risk_score: int = Field(ge=0, le=100, description="Calculated heat risk score 0-100")
    risk_level: RiskLevel = Field(description="Calculated risk level")
    is_peak: bool = Field(default=False, description="True if this observation represents today's maximum risk")


class TrendsResponse(BaseModel):
    """24-hour heat trend response."""

    location: str = Field(description="Location name e.g. Pune or Ward name")
    latitude: float = Field(description="Latitude coordinate")
    longitude: float = Field(description="Longitude coordinate")
    generated_at: datetime = Field(description="Generation timestamp in UTC")
    points: list[HourlyHeatPoint] = Field(description="List of hourly heat points")
    peak_point: HourlyHeatPoint | None = Field(default=None, description="Peak risk point for the period")


class HeatAlert(BaseModel):
    """Municipal heat risk alert."""

    id: str = Field(description="Unique alert identifier e.g. 'alert-shivajinagar-01'")
    alert_type: str = Field(
        default="forecast_warning",
        description="Type of alert or title e.g. 'Yellow Heat Advisory - Hadapsar'"
    )
    category: str = Field(
        default="Advisories",
        description="Category: 'Critical', 'Advisories', 'Hydration Points', 'Cooling Centres'"
    )
    severity: RiskLevel = Field(description="Alert severity level")
    ward: str = Field(description="Municipal ward name")
    ward_id: str = Field(description="Ward identifier")
    risk_score: int = Field(ge=0, le=100, description="Forecast peak risk score 0-100")
    current_risk_score: int = Field(default=11, ge=0, le=100, description="Current point-in-time risk score 0-100")
    expected_peak_score: int = Field(default=27, ge=0, le=100, description="Expected forecast peak risk score 0-100")
    expected_peak_time: str = Field(description="Expected peak time e.g. '12:30 PM'")
    created_at: str = Field(description="Observed/created timestamp e.g. 'Today, 09:00 AM'")
    status: Literal["active", "acknowledged", "resolved"] = Field(default="active", description="Alert status")
    recommended_response: str = Field(description="Recommended response action")
    reason: str = Field(default="Elevated thermal load detected.", description="Underlying trigger reason")
    translations: dict[str, dict] = Field(default_factory=dict, description="Multilingual text for mr and hi")


class AlertsResponse(BaseModel):
    """Response containing active and historical municipal alerts."""

    alerts: list[HeatAlert] = Field(description="List of municipal alerts")
    active_count: int = Field(ge=0, description="Number of active alerts")


class ResponseActionItem(BaseModel):
    """Operational response action item."""

    id: str = Field(description="Action identifier")
    title: str = Field(description="Action title")
    description: str = Field(description="Action details")
    audience: str = Field(description="Target audience e.g. 'Ward offices'")
    stage: Literal["BEFORE PEAK", "DURING PEAK", "AFTER PEAK"] = Field(description="Operational timeline stage")
    priority: Literal["Plan ahead", "Today", "Immediate"] = Field(description="Urgency priority")
    status: Literal["pending", "in_progress", "completed"] = Field(default="pending", description="Action execution status")


class ResponseActionsResponse(BaseModel):
    """Response containing response actions and counts."""

    actions: list[ResponseActionItem] = Field(description="List of response actions")
    pending_count: int = Field(ge=0, description="Number of pending actions")
    completed_count: int = Field(ge=0, description="Number of completed actions")


class MunicipalResponseSummary(BaseModel):
    """Dynamic summary metrics for municipal heat response."""

    active_alerts: int = Field(ge=0, description="Count of active heat alerts")
    high_risk_wards: int = Field(ge=0, description="Count of wards with elevated/high risk")
    actions_pending: int = Field(ge=0, description="Count of pending response actions")
    actions_completed: int = Field(ge=0, description="Count of completed response actions")


class StatusUpdatePayload(BaseModel):
    """Payload for updating status of an alert or action."""

    status: str = Field(description="New status string e.g. 'acknowledged' or 'completed'")


# SMS / WhatsApp Demo Alert Models
class SendAlertPayload(BaseModel):
    recipient: str = Field(description="Phone number or channel recipient identifier")
    channel: Literal["sms", "whatsapp"] = Field(default="sms", description="Delivery channel")
    language: Literal["en", "mr", "hi"] = Field(default="mr", description="Language code")
    risk_level: str = Field(default="HIGH", description="Risk level (LOW, MODERATE, HIGH, VERY_HIGH, EXTREME)")
    message: str = Field(description="Message body text")
    ward: str = Field(default="Shivajinagar", description="Target ward name")


class SendAlertResponse(BaseModel):
    status: str = "DEMO NOTIFICATION"
    delivery_status: str = "simulated"
    channel: str
    recipient: str
    language: str
    risk_level: str
    ward: str
    message: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    log_notice: str = "Notification processed in DEMO MODE. Provider gateway abstracted."


# Admin Trigger / Heat Action Plan Models
class AdminTriggerPayload(BaseModel):
    ward: str = Field(description="Target ward name e.g. 'Shivajinagar'")
    action: str = Field(description="Action key e.g. 'ACTIVATE_COOLING_CENTRE'")
    department: str = Field(default="Municipal Administration", description="Responsible department")
    priority: str = Field(default="HIGH", description="Priority level")


class AdminTriggerResponse(BaseModel):
    status: str = "dispatched"
    action: str
    ward: str
    risk_level: str
    department: str
    dispatched_at: datetime = Field(default_factory=datetime.utcnow)
    message: str


class AdminActionItem(BaseModel):
    action_code: str
    title: str
    description: str
    department: str
    trigger_threshold: str
    status: str


class WardAdminActionsResponse(BaseModel):
    ward: str
    risk_level: str
    risk_score: int
    readiness_status: str
    recommended_actions: list[AdminActionItem]
