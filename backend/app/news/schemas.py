import uuid
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field, field_validator
from app.core.validators import validate_safe_http_url


class LatestNewsBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=240)
    summary: Optional[str] = Field(default=None, max_length=2000)
    category: str = Field(default="School News", max_length=60)
    news_date: str = Field(..., min_length=1, max_length=40)
    image: Optional[str] = Field(default=None, max_length=2_000_000)
    status: str = Field(default="Published", max_length=40)

    @field_validator("image")
    @classmethod
    def check_image(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=True)


class LatestNewsCreate(LatestNewsBase):
    pass


class LatestNewsUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=240)
    summary: Optional[str] = Field(default=None, max_length=2000)
    category: Optional[str] = Field(default=None, max_length=60)
    news_date: Optional[str] = Field(default=None, max_length=40)
    image: Optional[str] = Field(default=None, max_length=2_000_000)
    status: Optional[str] = Field(default=None, max_length=40)

    @field_validator("image")
    @classmethod
    def check_image(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=True)


class LatestNewsOut(LatestNewsBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    created_by: Optional[uuid.UUID] = None
    updated_by: Optional[uuid.UUID] = None
    is_active: bool
