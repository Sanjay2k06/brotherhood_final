import uuid
from typing import Optional
from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from app.core.validators import validate_safe_http_url


class WebsiteSettingsBase(BaseModel):
    school_name: str = Field(default="Brotherhood School", max_length=200)
    tagline: Optional[str] = Field(default=None, max_length=300)
    logo: Optional[str] = Field(default=None, max_length=2_000_000)
    favicon: Optional[str] = Field(default=None, max_length=512)
    email: Optional[str] = Field(default=None, max_length=160)
    phone: Optional[str] = Field(default=None, max_length=60)
    alternate_phone: Optional[str] = Field(default=None, max_length=60)
    whatsapp: Optional[str] = Field(default=None, max_length=60)
    address: Optional[str] = Field(default=None, max_length=500)
    google_maps_embed: Optional[str] = Field(default=None, max_length=1000)
    facebook: Optional[str] = Field(default=None, max_length=300)
    instagram: Optional[str] = Field(default=None, max_length=300)
    youtube: Optional[str] = Field(default=None, max_length=300)
    linkedin: Optional[str] = Field(default=None, max_length=300)
    twitter: Optional[str] = Field(default=None, max_length=300)
    working_hours: Optional[str] = Field(default=None, max_length=300)
    seo_title: Optional[str] = Field(default=None, max_length=200)
    seo_description: Optional[str] = Field(default=None, max_length=500)
    seo_keywords: Optional[str] = Field(default=None, max_length=500)
    google_analytics_id: Optional[str] = Field(default=None, max_length=80)
    meta_pixel: Optional[str] = Field(default=None, max_length=80)
    footer_text: Optional[str] = Field(default=None, max_length=1000)
    copyright: Optional[str] = Field(default=None, max_length=300)
    theme_color: Optional[str] = Field(default=None, max_length=60)
    primary_color: Optional[str] = Field(default=None, max_length=60)
    secondary_color: Optional[str] = Field(default=None, max_length=60)

    @field_validator("logo", "favicon")
    @classmethod
    def check_media_urls(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=True)

    @field_validator("google_maps_embed", "facebook", "instagram", "youtube", "linkedin", "twitter")
    @classmethod
    def check_external_urls(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=False)


class WebsiteSettingsCreate(WebsiteSettingsBase):
    pass


class WebsiteSettingsUpdate(BaseModel):
    school_name: Optional[str] = Field(default=None, max_length=200)
    tagline: Optional[str] = Field(default=None, max_length=300)
    logo: Optional[str] = Field(default=None, max_length=2_000_000)
    favicon: Optional[str] = Field(default=None, max_length=512)
    email: Optional[str] = Field(default=None, max_length=160)
    phone: Optional[str] = Field(default=None, max_length=60)
    alternate_phone: Optional[str] = Field(default=None, max_length=60)
    whatsapp: Optional[str] = Field(default=None, max_length=60)
    address: Optional[str] = Field(default=None, max_length=500)
    google_maps_embed: Optional[str] = Field(default=None, max_length=1000)
    facebook: Optional[str] = Field(default=None, max_length=300)
    instagram: Optional[str] = Field(default=None, max_length=300)
    youtube: Optional[str] = Field(default=None, max_length=300)
    linkedin: Optional[str] = Field(default=None, max_length=300)
    twitter: Optional[str] = Field(default=None, max_length=300)
    working_hours: Optional[str] = Field(default=None, max_length=300)
    seo_title: Optional[str] = Field(default=None, max_length=200)
    seo_description: Optional[str] = Field(default=None, max_length=500)
    seo_keywords: Optional[str] = Field(default=None, max_length=500)
    google_analytics_id: Optional[str] = Field(default=None, max_length=80)
    meta_pixel: Optional[str] = Field(default=None, max_length=80)
    footer_text: Optional[str] = Field(default=None, max_length=1000)
    copyright: Optional[str] = Field(default=None, max_length=300)
    theme_color: Optional[str] = Field(default=None, max_length=60)
    primary_color: Optional[str] = Field(default=None, max_length=60)
    secondary_color: Optional[str] = Field(default=None, max_length=60)

    @field_validator("logo", "favicon")
    @classmethod
    def check_media_urls(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=True)

    @field_validator("google_maps_embed", "facebook", "instagram", "youtube", "linkedin", "twitter")
    @classmethod
    def check_external_urls(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=False)


class WebsiteSettingsOut(WebsiteSettingsBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    created_by: Optional[uuid.UUID] = None
    updated_by: Optional[uuid.UUID] = None
    is_active: bool

    class Config:
        from_attributes = True
