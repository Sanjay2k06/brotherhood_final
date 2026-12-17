import uuid
from typing import Optional, Union
from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from app.core.validators import validate_safe_http_url


class GalleryImageBase(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: str = Field(default="General", max_length=200)
    image: str = Field(..., min_length=1, max_length=2_000_000)
    sort_order: int = 0
    is_featured: bool = False

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: str) -> str:
        if not v or not v.strip():
            return "General"
        return v.strip()

    @field_validator("image")
    @classmethod
    def check_image(cls, v: str) -> str:
        res = validate_safe_http_url(v, allow_data_image=True)
        if not res:
            raise ValueError("Image URL is required")
        return res


class GalleryImageCreate(GalleryImageBase):
    pass


class GalleryImageUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Optional[str] = Field(default=None, max_length=200)
    image: Optional[str] = Field(default=None, max_length=2_000_000)
    sort_order: Optional[int] = None
    is_featured: Optional[bool] = None

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not v.strip():
            return "General"
        return v.strip() if v else v

    @field_validator("image")
    @classmethod
    def check_image(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=True)


class GalleryImageOut(GalleryImageBase):
    id: Union[uuid.UUID, str]
    created_at: Optional[Union[datetime, str]] = None
    updated_at: Optional[Union[datetime, str]] = None
    created_by: Optional[Union[uuid.UUID, str]] = None
    updated_by: Optional[Union[uuid.UUID, str]] = None
    is_active: bool = True

    class Config:
        from_attributes = True
