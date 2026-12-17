import uuid
from typing import Optional
from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from app.core.validators import validate_safe_http_url


class EventBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field(..., min_length=1, max_length=5000)
    cover_image: Optional[str] = Field(default=None, max_length=2_000_000)
    event_date: str = Field(..., min_length=1, max_length=40)
    event_time: Optional[str] = Field(default=None, max_length=80)
    venue: Optional[str] = Field(default=None, max_length=200)
    category: str = Field(default="Academic", max_length=60)
    status: str = Field(default="Published", max_length=40)
    is_featured: bool = False
    is_upcoming: bool = True
    registration_link: Optional[str] = Field(default=None, max_length=512)

    @field_validator("cover_image")
    @classmethod
    def check_cover_image(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=True)

    @field_validator("registration_link")
    @classmethod
    def check_registration_link(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=False)


class EventCreate(EventBase):
    pass


class EventUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, min_length=1, max_length=5000)
    cover_image: Optional[str] = Field(default=None, max_length=2_000_000)
    event_date: Optional[str] = Field(default=None, max_length=40)
    event_time: Optional[str] = Field(default=None, max_length=80)
    venue: Optional[str] = Field(default=None, max_length=200)
    category: Optional[str] = Field(default=None, max_length=60)
    status: Optional[str] = Field(default=None, max_length=40)
    is_featured: Optional[bool] = None
    is_upcoming: Optional[bool] = None
    registration_link: Optional[str] = Field(default=None, max_length=512)

    @field_validator("cover_image")
    @classmethod
    def check_cover_image(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=True)

    @field_validator("registration_link")
    @classmethod
    def check_registration_link(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=False)


class EventOut(EventBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    created_by: Optional[uuid.UUID] = None
    updated_by: Optional[uuid.UUID] = None
    is_active: bool

    class Config:
        from_attributes = True
