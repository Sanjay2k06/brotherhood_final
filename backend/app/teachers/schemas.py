import uuid
from typing import Optional
from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from app.core.validators import validate_safe_http_url


class TeacherBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=140)
    designation: str = Field(..., min_length=1, max_length=140)
    subject: str = Field(default="General", max_length=100)
    qualification: Optional[str] = Field(default=None, max_length=200)
    experience: Optional[str] = Field(default=None, max_length=80)
    description: Optional[str] = Field(default=None, max_length=2000)
    image: Optional[str] = Field(default=None, max_length=2_000_000)

    @field_validator("image")
    @classmethod
    def check_image(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=True)


class TeacherCreate(TeacherBase):
    pass


class TeacherUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=140)
    designation: Optional[str] = Field(default=None, min_length=1, max_length=140)
    subject: Optional[str] = Field(default=None, max_length=100)
    qualification: Optional[str] = Field(default=None, max_length=200)
    experience: Optional[str] = Field(default=None, max_length=80)
    description: Optional[str] = Field(default=None, max_length=2000)
    image: Optional[str] = Field(default=None, max_length=2_000_000)

    @field_validator("image")
    @classmethod
    def check_image(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=True)


class TeacherOut(TeacherBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    created_by: Optional[uuid.UUID] = None
    updated_by: Optional[uuid.UUID] = None
    is_active: bool

    class Config:
        from_attributes = True
