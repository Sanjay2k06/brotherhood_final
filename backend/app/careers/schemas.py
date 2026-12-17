import uuid
from typing import Optional
from pydantic import BaseModel, EmailStr, Field, field_validator
from datetime import datetime
from app.core.validators import validate_safe_http_url


class VacancyBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=160)
    description: str = Field(..., min_length=1, max_length=4000)
    qualification: Optional[str] = Field(default=None, max_length=250)
    experience: Optional[str] = Field(default=None, max_length=120)
    department: str = Field(..., min_length=1, max_length=120)
    deadline: Optional[str] = Field(default=None, max_length=40)
    status: str = Field(default="Open", max_length=40)


class VacancyCreate(VacancyBase):
    pass


class VacancyUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=160)
    description: Optional[str] = Field(default=None, min_length=1, max_length=4000)
    qualification: Optional[str] = Field(default=None, max_length=250)
    experience: Optional[str] = Field(default=None, max_length=120)
    department: Optional[str] = Field(default=None, min_length=1, max_length=120)
    deadline: Optional[str] = Field(default=None, max_length=40)
    status: Optional[str] = Field(default=None, max_length=40)


class VacancyOut(VacancyBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    created_by: Optional[uuid.UUID] = None
    updated_by: Optional[uuid.UUID] = None
    is_active: bool

    class Config:
        from_attributes = True


class JobApplicationBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: EmailStr
    phone: str = Field(..., min_length=6, max_length=32)
    vacancy_id: uuid.UUID
    cover_letter: Optional[str] = Field(default=None, max_length=3000)
    resume: Optional[str] = Field(default=None, max_length=512)
    status: str = Field(default="New", max_length=40)

    @field_validator("resume")
    @classmethod
    def check_resume_url(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=False)


class JobApplicationCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: EmailStr
    phone: str = Field(..., min_length=6, max_length=32)
    vacancy_id: uuid.UUID
    cover_letter: Optional[str] = Field(default=None, max_length=3000)
    resume: Optional[str] = Field(default=None, max_length=512)

    @field_validator("resume")
    @classmethod
    def check_resume_url(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=False)


class JobApplicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(default=None, min_length=6, max_length=32)
    vacancy_id: Optional[uuid.UUID] = None
    cover_letter: Optional[str] = Field(default=None, max_length=3000)
    resume: Optional[str] = Field(default=None, max_length=512)
    status: Optional[str] = Field(default=None, max_length=40)

    @field_validator("resume")
    @classmethod
    def check_resume_url(cls, v: Optional[str]) -> Optional[str]:
        return validate_safe_http_url(v, allow_data_image=False)


class JobApplicationOut(JobApplicationBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    created_by: Optional[uuid.UUID] = None
    updated_by: Optional[uuid.UUID] = None
    is_active: bool

    class Config:
        from_attributes = True
