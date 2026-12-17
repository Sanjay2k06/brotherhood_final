import uuid
from typing import Optional
from pydantic import BaseModel, Field
from datetime import datetime

class StudentLeaderBase(BaseModel):
    role: str = Field(..., min_length=1, max_length=140)
    name: str = Field(..., min_length=1, max_length=140)
    grade: str = Field(..., min_length=1, max_length=80)
    wing: Optional[str] = Field(default="Primary", max_length=40)
    house: Optional[str] = Field(default=None, max_length=100)
    duties: Optional[str] = Field(default=None, max_length=2000)

class StudentLeaderCreate(StudentLeaderBase):
    pass

class StudentLeaderUpdate(BaseModel):
    role: Optional[str] = Field(default=None, min_length=1, max_length=140)
    name: Optional[str] = Field(default=None, min_length=1, max_length=140)
    grade: Optional[str] = Field(default=None, min_length=1, max_length=80)
    wing: Optional[str] = Field(default=None, max_length=40)
    house: Optional[str] = Field(default=None, max_length=100)
    duties: Optional[str] = Field(default=None, max_length=2000)

class StudentLeaderOut(StudentLeaderBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    created_by: Optional[uuid.UUID] = None
    updated_by: Optional[uuid.UUID] = None
    is_active: bool

    class Config:
        from_attributes = True
