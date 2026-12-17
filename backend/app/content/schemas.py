import uuid
from typing import Optional, Any
from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from app.core.validators import validate_safe_http_url


class PageBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    slug: str = Field(..., min_length=1, max_length=120)
    hero_title: Optional[str] = Field(default=None, max_length=250)
    hero_subtitle: Optional[str] = Field(default=None, max_length=600)
    banner_image: Optional[str] = Field(default=None, max_length=2_000_000)
    content_blocks: Optional[Any] = None
    images: Optional[Any] = None
    seo_title: Optional[str] = Field(default=None, max_length=200)
    seo_description: Optional[str] = Field(default=None, max_length=500)
    seo_keywords: Optional[str] = Field(default=None, max_length=500)
    status: str = Field(default="Published", max_length=40)

    @field_validator("banner_image")
    @classmethod
    def check_banner_image(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=True)


class PageCreate(PageBase):
    pass


class PageUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    slug: Optional[str] = Field(default=None, min_length=1, max_length=120)
    hero_title: Optional[str] = Field(default=None, max_length=250)
    hero_subtitle: Optional[str] = Field(default=None, max_length=600)
    banner_image: Optional[str] = Field(default=None, max_length=2_000_000)
    content_blocks: Optional[Any] = None
    images: Optional[Any] = None
    seo_title: Optional[str] = Field(default=None, max_length=200)
    seo_description: Optional[str] = Field(default=None, max_length=500)
    seo_keywords: Optional[str] = Field(default=None, max_length=500)
    status: Optional[str] = Field(default=None, max_length=40)

    @field_validator("banner_image")
    @classmethod
    def check_banner_image(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=True)


class PageOut(PageBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    created_by: Optional[uuid.UUID] = None
    updated_by: Optional[uuid.UUID] = None
    is_active: bool

    class Config:
        from_attributes = True
