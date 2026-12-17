import uuid
from typing import Optional
from pydantic import BaseModel, Field
from datetime import datetime

class StudentHouseBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=140)
    motto: Optional[str] = Field(default=None, max_length=240)
    color_code: Optional[str] = Field(default="bg-red-500", max_length=60)
    description: Optional[str] = Field(default=None, max_length=2000)
    points: int = 0
    wing: Optional[str] = Field(default="Primary", max_length=40)
    values: Optional[str] = Field(default=None, max_length=300)
    captain: Optional[str] = Field(default=None, max_length=140)
    captain_class: Optional[str] = Field(default=None, max_length=60)
    vice_captain: Optional[str] = Field(default=None, max_length=140)
    vice_captain_class: Optional[str] = Field(default=None, max_length=60)

class StudentHouseCreate(StudentHouseBase):
    pass

class StudentHouseUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=140)
    motto: Optional[str] = Field(default=None, max_length=240)
    color_code: Optional[str] = Field(default=None, max_length=60)
    description: Optional[str] = Field(default=None, max_length=2000)
    points: Optional[int] = None
    wing: Optional[str] = Field(default=None, max_length=40)
    values: Optional[str] = Field(default=None, max_length=300)
    captain: Optional[str] = Field(default=None, max_length=140)
    captain_class: Optional[str] = Field(default=None, max_length=60)
    vice_captain: Optional[str] = Field(default=None, max_length=140)
    vice_captain_class: Optional[str] = Field(default=None, max_length=60)

class StudentHouseOut(StudentHouseBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    created_by: Optional[uuid.UUID] = None
    updated_by: Optional[uuid.UUID] = None
    is_active: bool

    class Config:
        from_attributes = True
