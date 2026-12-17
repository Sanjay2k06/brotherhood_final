import uuid
from typing import Optional
from pydantic import BaseModel, EmailStr, Field
from datetime import datetime


class ContactMessageBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: Optional[EmailStr] = None
    phone: str = Field(..., min_length=6, max_length=32)
    subject: Optional[str] = Field(default=None, max_length=200)
    message: str = Field(..., min_length=1, max_length=3000)
    status: str = Field(default="Pending", max_length=40)


class ContactMessageCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: Optional[EmailStr] = None
    phone: str = Field(..., min_length=6, max_length=32)
    subject: Optional[str] = Field(default=None, max_length=200)
    message: str = Field(..., min_length=1, max_length=3000)


class ContactMessageUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(default=None, min_length=6, max_length=32)
    subject: Optional[str] = Field(default=None, max_length=200)
    message: Optional[str] = Field(default=None, min_length=1, max_length=3000)
    status: Optional[str] = Field(default=None, max_length=40)


class ContactMessageOut(ContactMessageBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    created_by: Optional[uuid.UUID] = None
    updated_by: Optional[uuid.UUID] = None
    is_active: bool

    class Config:
        from_attributes = True
