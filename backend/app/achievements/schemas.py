import uuid
from typing import Optional, List
from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from app.core.validators import validate_safe_http_url


class StudentAchievementBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    image: Optional[str] = Field(default=None, max_length=2_000_000)
    category: Optional[str] = Field(default=None, max_length=80)
    student_name: Optional[str] = Field(default=None, max_length=140)
    grade: Optional[str] = Field(default=None, max_length=80)
    score: Optional[str] = Field(default=None, max_length=80)
    stream: Optional[str] = Field(default=None, max_length=80)
    award: Optional[str] = Field(default=None, max_length=120)
    year: Optional[str] = Field(default=None, max_length=40)
    external_id: Optional[str] = Field(default=None, max_length=100)
    sort_order: Optional[int] = 0

    @field_validator("image")
    @classmethod
    def check_image(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=True)


class StudentAchievementCreate(StudentAchievementBase):
    pass


class StudentAchievementUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    image: Optional[str] = Field(default=None, max_length=2_000_000)
    category: Optional[str] = Field(default=None, max_length=80)
    student_name: Optional[str] = Field(default=None, max_length=140)
    grade: Optional[str] = Field(default=None, max_length=80)
    score: Optional[str] = Field(default=None, max_length=80)
    stream: Optional[str] = Field(default=None, max_length=80)
    award: Optional[str] = Field(default=None, max_length=120)
    year: Optional[str] = Field(default=None, max_length=40)
    external_id: Optional[str] = Field(default=None, max_length=100)
    sort_order: Optional[int] = None

    @field_validator("image")
    @classmethod
    def check_image(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=True)


class AchievementReorderItem(BaseModel):
    id: Optional[str] = Field(default=None, max_length=100)
    external_id: Optional[str] = Field(default=None, max_length=100)
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    image: Optional[str] = Field(default=None, max_length=2_000_000)
    category: Optional[str] = Field(default=None, max_length=80)
    student_name: Optional[str] = Field(default=None, max_length=140)
    grade: Optional[str] = Field(default=None, max_length=80)
    score: Optional[str] = Field(default=None, max_length=80)
    stream: Optional[str] = Field(default=None, max_length=80)
    award: Optional[str] = Field(default=None, max_length=120)
    year: Optional[str] = Field(default=None, max_length=40)
    sort_order: int

    @field_validator("image")
    @classmethod
    def check_image(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=True)


class AchievementReorderRequest(BaseModel):
    items: List[AchievementReorderItem] = Field(..., max_length=500)


class StudentAchievementOut(StudentAchievementBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    created_by: Optional[uuid.UUID] = None
    updated_by: Optional[uuid.UUID] = None
    is_active: bool

    class Config:
        from_attributes = True
