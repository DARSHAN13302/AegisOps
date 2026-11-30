from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Literal

from pydantic import IPvAnyAddress, BaseModel, ConfigDict, Field, field_validator

Severity = Literal["low", "medium", "high", "critical"]
AssetStatus = Literal["active", "inactive", "unknown"]
AssetCriticality = Literal["low", "medium", "high", "critical"]
AlertStatus = Literal["active", "acknowledged", "resolved"]

_SENSITIVE_KEY = re.compile(r"password|token|secret|authorization|api[-_]?key|credential|cookie", re.I)
_BEARER_VALUE = re.compile(r"(?i)\bbearer\s+[^\s,;]+")
_EMAIL_VALUE = re.compile(r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b", re.I)
_API_KEY_VALUE = re.compile(r"\b(?:sk|pk|api)[-_][A-Za-z0-9_-]{16,}\b", re.I)
_JWT_VALUE = re.compile(r"\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b")
_SAFE_METADATA_KEYS = {
    "method", "route", "rule_id", "rule_version", "status_code",
    "source_system", "actor_type", "event_type",
}


def redact_text(value: str) -> str:
    value = _BEARER_VALUE.sub("Bearer [REDACTED]", value)
    value = _EMAIL_VALUE.sub("[REDACTED_EMAIL]", value)
    value = _API_KEY_VALUE.sub("[REDACTED_KEY]", value)
    return _JWT_VALUE.sub("[REDACTED_TOKEN]", value)[:2000]


def redact_metadata(values: dict[str, str | int | float | bool | None]) -> dict[str, str | int | float | bool | None]:
    redacted: dict[str, str | int | float | bool | None] = {}
    for key, value in values.items():
        normalized_key = key.strip().lower()
        if normalized_key not in _SAFE_METADATA_KEYS or _SENSITIVE_KEY.search(normalized_key):
            continue
        if isinstance(value, str):
            redacted[normalized_key] = redact_text(value[:500])
        else:
            redacted[normalized_key] = value
    return redacted


class APIModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class AssetCreate(APIModel):
    name: str = Field(min_length=1, max_length=200)
    asset_type: str = Field(min_length=1, max_length=80)
    hostname: str | None = Field(default=None, max_length=253)
    address: IPvAnyAddress | None = None
    status: AssetStatus = "unknown"
    criticality: AssetCriticality = "medium"


class EventCreate(APIModel):
    deduplication_key: str = Field(min_length=1, max_length=200)
    correlation_id: str | None = Field(default=None, min_length=1, max_length=128)
    severity: Severity
    category: str = Field(min_length=1, max_length=100)
    source: str = Field(min_length=1, max_length=100)
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1, max_length=2000)
    occurred_at: datetime
    redacted_payload: dict[str, str | int | float | bool | None] = Field(default_factory=dict, max_length=50)

    @field_validator("occurred_at")
    @classmethod
    def require_timezone(cls, value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("occurred_at must include a timezone.")
        return value.astimezone(timezone.utc)

    @field_validator("title", "description")
    @classmethod
    def redact_text_fields(cls, value: str) -> str:
        return redact_text(value)


class AlertCreate(APIModel):
    deduplication_key: str = Field(min_length=1, max_length=200)
    event_id: str | None = Field(default=None, max_length=128)
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1, max_length=2000)
    severity: Severity

    @field_validator("title", "description")
    @classmethod
    def redact_text_fields(cls, value: str) -> str:
        return redact_text(value)


class AlertStatusUpdate(APIModel):
    status: Literal["acknowledged", "resolved"]


class IncidentCreate(APIModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1, max_length=2000)
    severity: Severity

    @field_validator("title", "description")
    @classmethod
    def redact_text_fields(cls, value: str) -> str:
        return redact_text(value)


class IncidentStatusUpdate(APIModel):
    status: Literal["investigation", "containment_planned", "recovery", "closed"]
