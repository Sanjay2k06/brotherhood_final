import uuid
from sqlalchemy import Column, DateTime, String
from sqlalchemy.sql import func
from sqlalchemy.types import UUID

from app.database.base import Base


class PageVisit(Base):
    __tablename__ = "page_visits"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    path = Column(String(240), nullable=False, index=True)
    visitor_id = Column(String(80), nullable=False, index=True)
    referrer = Column(String(300), nullable=True)
    device_type = Column(String(24), nullable=False, default="Desktop")
    visited_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)
