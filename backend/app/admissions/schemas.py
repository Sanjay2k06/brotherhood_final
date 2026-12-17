import uuid
from typing import Optional
from pydantic import BaseModel, EmailStr, Field
from datetime import datetime


class AdmissionQueryBase(BaseModel):
    student_name: str = Field(..., min_length=1, max_length=120)
    parent_name: str = Field(..., min_length=1, max_length=120)
    phone: str = Field(..., min_length=6, max_length=32)
    email: Optional[EmailStr] = None
    class_applied: str = Field(default="Class I", min_length=1, max_length=80)
    message: Optional[str] = Field(default=None, max_length=2000)
    status: str = Field(default="New", max_length=40)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AdmissionQueryCreate(BaseModel):
    student_name: str = Field(..., min_length=1, max_length=120)
    parent_name: str = Field(..., min_length=1, max_length=120)
    phone: str = Field(..., min_length=6, max_length=32)
    email: Optional[EmailStr] = None
    class_applied: str = Field(default="Class I", min_length=1, max_length=80)
    message: Optional[str] = Field(default=None, max_length=2000)


class AdmissionQueryUpdate(BaseModel):
    student_name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    parent_name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    phone: Optional[str] = Field(default=None, min_length=6, max_length=32)
    email: Optional[EmailStr] = None
    class_applied: Optional[str] = Field(default=None, min_length=1, max_length=80)
    message: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[str] = Field(default=None, max_length=40)
    notes: Optional[str] = Field(default=None, max_length=2000)


class AdmissionQueryOut(AdmissionQueryBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    created_by: Optional[uuid.UUID] = None
    updated_by: Optional[uuid.UUID] = None
    is_active: bool

    class Config:
        from_attributes = True
