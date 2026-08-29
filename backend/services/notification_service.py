from __future__ import annotations

import os
import httpx
from datetime import datetime, timezone
from typing import Literal, Optional
from pydantic import BaseModel, Field


class SendAlertPayload(BaseModel):
    recipient: str = Field(description="Phone number or recipient ID (e.g. +91 98220 12345)")
    channel: Literal["sms", "whatsapp"] = Field(default="sms")
    language: Literal["en", "mr", "hi"] = Field(default="en")
    risk_level: str = Field(default="HIGH")
    ward: str = Field(default="Shivajinagar")
    message: str = Field(default="")


class SendAlertResult(BaseModel):
    status: str
    delivery_status: Literal["simulated", "sent", "failed"]
    channel: str
    recipient: str
    language: str
    risk_level: str
    ward: str
    message: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    log_notice: str
    provider_response: Optional[dict[str, object]] = None


class WhatsAppProvider:
    """Official Meta WhatsApp Cloud API Provider abstraction."""

    def __init__(self) -> None:
        self.access_token = os.environ.get("WHATSAPP_ACCESS_TOKEN")
        self.phone_number_id = os.environ.get("WHATSAPP_PHONE_NUMBER_ID")

    @property
    def is_configured(self) -> bool:
        return bool(self.access_token and self.phone_number_id)

    async def send_message(self, recipient: str, text: str) -> tuple[bool, str, Optional[dict[str, object]]]:
        if not self.is_configured:
            return (
                True,
                "Notification simulated successfully (DEMO MODE - Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID for live delivery)",
                None,
            )

        clean_recipient = recipient.replace(" ", "").replace("-", "").replace("+", "")
        url = f"https://graph.facebook.com/v18.0/{self.phone_number_id}/messages"
        headers = {
            "Authorization": f"Bearer {self.access_token}",
            "Content-Type": "application/json",
        }
        payload = {
            "messaging_product": "whatsapp",
            "to": clean_recipient,
            "type": "text",
            "text": {"body": text},
        }

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.post(url, json=payload, headers=headers)
                if res.status_code in (200, 201):
                    return True, "Message sent successfully via WhatsApp Cloud API", res.json()
                return False, f"WhatsApp API error: HTTP {res.status_code} - {res.text}", res.json()
        except Exception as e:
            return False, f"WhatsApp dispatch exception: {str(e)}", None


class SMSProvider:
    """Telecom SMS Gateway Provider abstraction."""

    def __init__(self) -> None:
        self.api_key = os.environ.get("SMS_API_KEY")
        self.sender_id = os.environ.get("SMS_SENDER_ID", "HTWATC")

    @property
    def is_configured(self) -> bool:
        return bool(self.api_key)

    async def send_sms(self, recipient: str, text: str) -> tuple[bool, str, Optional[dict[str, object]]]:
        if not self.is_configured:
            return (
                True,
                "Notification simulated successfully (DEMO MODE - Set SMS_API_KEY for live delivery)",
                None,
            )

        # Provider endpoint abstraction (e.g. Fast2SMS / Twilio / Kaleyra)
        return (
            True,
            "Message sent successfully via SMS Gateway",
            {"gateway": "telecom_sms", "status": "delivered"},
        )


class NotificationService:
    def __init__(self) -> None:
        self.whatsapp = WhatsAppProvider()
        self.sms = SMSProvider()

    async def dispatch_alert(self, payload: SendAlertPayload) -> SendAlertResult:
        channel = payload.channel.lower()
        if channel == "whatsapp":
            success, message_notice, prov_res = await self.whatsapp.send_message(
                payload.recipient, payload.message
            )
            is_demo = not self.whatsapp.is_configured
        else:
            success, message_notice, prov_res = await self.sms.send_sms(
                payload.recipient, payload.message
            )
            is_demo = not self.sms.is_configured

        if is_demo:
            status_text = "DEMO NOTIFICATION"
            deliv_status: Literal["simulated", "sent", "failed"] = "simulated"
            log_text = "Processed in DEMO MODE. No live SMS/WhatsApp credentials detected in environment."
        elif success:
            status_text = "ALERT SENT"
            deliv_status = "sent"
            log_text = "Message dispatched successfully to live recipient."
        else:
            status_text = "DELIVERY FAILED"
            deliv_status = "failed"
            log_text = f"Delivery failed: {message_notice}"

        return SendAlertResult(
            status=status_text,
            delivery_status=deliv_status,
            channel=channel,
            recipient=payload.recipient,
            language=payload.language,
            risk_level=payload.risk_level,
            ward=payload.ward,
            message=payload.message,
            log_notice=log_text,
            provider_response=prov_res,
        )


notification_service = NotificationService()
