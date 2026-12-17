from sqlalchemy import Column, Integer, String
from app.database.base import BaseAuditModel


class User(BaseAuditModel):
    __tablename__ = "users"

    full_name = Column(String, nullable=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, nullable=False, default="Editor")  # "Super Admin", "Editor"
    refresh_token = Column(String, nullable=True)
    token_version = Column(Integer, nullable=False, default=0)
