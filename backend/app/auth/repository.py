import re
import uuid
from typing import List, Optional
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.auth.models import User
from app.core import security


class AuthRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_users(self) -> List[User]:
        stmt = (
            select(User)
            .filter(User.deleted_at.is_(None), User.is_active.is_(True))
            .order_by(User.created_at.asc())
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def count_super_admins(self) -> int:
        stmt = select(func.count(User.id)).filter(
            User.deleted_at.is_(None),
            User.is_active.is_(True),
            User.role == "Super Admin",
        )
        result = await self.db.execute(stmt)
        return int(result.scalar() or 0)

    async def get_by_id(self, user_id: uuid.UUID) -> Optional[User]:
        stmt = select(User).filter(User.id == user_id, User.deleted_at.is_(None))
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_username(self, username: str) -> Optional[User]:
        stmt = select(User).filter(User.username == username, User.deleted_at.is_(None))
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_email(self, email: str) -> Optional[User]:
        stmt = select(User).filter(
            func.lower(User.email) == email.strip().lower(),
            User.deleted_at.is_(None),
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def create(
        self,
        name: str,
        email: str,
        password_raw: str,
        role: str,
        created_by: Optional[uuid.UUID] = None,
    ) -> User:
        slug_base = re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_") or "admin"
        internal_username = f"{slug_base[:24]}_{uuid.uuid4().hex[:6]}"
        hashed = security.get_password_hash(password_raw)
        db_user = User(
            full_name=name.strip(),
            username=internal_username,
            email=email.strip().lower(),
            hashed_password=hashed,
            role=role,
            token_version=0,
            created_by=created_by,
            updated_by=created_by,
        )
        self.db.add(db_user)
        await self.db.commit()
        await self.db.refresh(db_user)
        return db_user

    async def update_password(self, user: User, new_password_raw: str) -> User:
        user.hashed_password = security.get_password_hash(new_password_raw)
        user.refresh_token = None
        user.token_version = int(user.token_version or 0) + 1
        self.db.add(user)
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def update_refresh_token(self, user: User, refresh_token_hash: Optional[str]) -> User:
        user.refresh_token = refresh_token_hash
        self.db.add(user)
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def revoke_sessions(self, user: User) -> User:
        user.refresh_token = None
        user.token_version = int(user.token_version or 0) + 1
        self.db.add(user)
        await self.db.commit()
        await self.db.refresh(user)
        return user

    async def soft_delete_user(self, user: User, actor_id: uuid.UUID) -> None:
        user.refresh_token = None
        user.token_version = int(user.token_version or 0) + 1
        user.updated_by = actor_id
        user.soft_delete()
        self.db.add(user)
        await self.db.commit()
