import uuid
from typing import Optional
from pydantic import BaseModel, Field
from datetime import datetime

class AnnouncementBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=240)
    message: str = Field(..., min_length=1, max_length=3000)
    priority: str = Field(default="Medium", max_length=40)
    status: str = Field(default="Active", max_length=40)
    alert_type: str = Field(default="Notice", max_length=60)
    expiry_date: Optional[datetime] = None

class AnnouncementCreate(AnnouncementBase):
    pass

class AnnouncementUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=240)
    message: Optional[str] = Field(default=None, min_length=1, max_length=3000)
    priority: Optional[str] = Field(default=None, max_length=40)
    status: Optional[str] = Field(default=None, max_length=40)
    alert_type: Optional[str] = Field(default=None, max_length=60)
    expiry_date: Optional[datetime] = None

class AnnouncementOut(AnnouncementBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    created_by: Optional[uuid.UUID] = None
    updated_by: Optional[uuid.UUID] = None
    is_active: bool

    class Config:
        from_attributes = True
