import uuid
from typing import Optional
from pydantic import BaseModel, Field
from datetime import datetime

class SchoolUniformBase(BaseModel):
    section: str = Field(..., min_length=1, max_length=140)
    boys_uniform: str = Field(..., min_length=1, max_length=2000)
    girls_uniform: str = Field(..., min_length=1, max_length=2000)

class SchoolUniformCreate(SchoolUniformBase):
    pass

class SchoolUniformUpdate(BaseModel):
    section: Optional[str] = Field(default=None, min_length=1, max_length=140)
    boys_uniform: Optional[str] = Field(default=None, min_length=1, max_length=2000)
    girls_uniform: Optional[str] = Field(default=None, min_length=1, max_length=2000)

class SchoolUniformOut(SchoolUniformBase):
    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    created_by: Optional[uuid.UUID] = None
    updated_by: Optional[uuid.UUID] = None
    is_active: bool

    class Config:
        from_attributes = True
