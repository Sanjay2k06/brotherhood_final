from typing import List, Optional
from pydantic import BaseModel, Field, field_validator


class TrackVisitIn(BaseModel):
    path: str = Field(..., min_length=1, max_length=240)
    visitor_id: str = Field(..., min_length=4, max_length=80)
    referrer: Optional[str] = Field(default=None, max_length=300)
    device_type: Optional[str] = Field(default="Desktop", max_length=24)

    @field_validator("path")
    @classmethod
    def validate_path(cls, value: str) -> str:
        cleaned = (value or "").strip().split("?")[0].split("#")[0]
        if not cleaned.startswith("/"):
            raise ValueError("Path must start with '/'.")
        if len(cleaned) > 1 and cleaned.endswith("/"):
            cleaned = cleaned.rstrip("/")
        if any(ord(ch) < 32 for ch in cleaned):
            raise ValueError("Invalid characters in path.")
        return cleaned[:240]

    @field_validator("visitor_id")
    @classmethod
    def validate_visitor_id(cls, value: str) -> str:
        cleaned = (value or "").strip()
        if not cleaned or any(ord(ch) < 32 for ch in cleaned):
            raise ValueError("Invalid visitor_id.")
        return cleaned[:80]

    @field_validator("device_type")
    @classmethod
    def normalize_device(cls, value: Optional[str]) -> str:
        v = (value or "").strip().lower()
        if v == "mobile":
            return "Mobile"
        if v == "tablet":
            return "Tablet"
        return "Desktop"


class TopPageStat(BaseModel):
    path: str
    visits: int
    unique_visitors: int
    share_percent: float


class DailyVisitStat(BaseModel):
    date: str
    visits: int
    unique_visitors: int


class DeviceStat(BaseModel):
    device: str
    visits: int
    share_percent: float


class AnalyticsSummaryOut(BaseModel):
    total_visits: int
    unique_visitors: int
    today_visits: int
    last_7_days_visits: int
    last_30_days_visits: int
    top_pages: List[TopPageStat]
    daily_visits: List[DailyVisitStat]
    device_breakdown: List[DeviceStat]
