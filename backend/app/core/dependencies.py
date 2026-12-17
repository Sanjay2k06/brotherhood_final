from typing import List, Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func, select
from app.database.connection import get_db
from app.core import security
from app.core.logging import logger

security_scheme = HTTPBearer(auto_error=False)


def get_token(
    authorization: HTTPAuthorizationCredentials = Depends(security_scheme),
) -> str:
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing authorization token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return authorization.credentials


async def get_current_user(
    token: str = Depends(get_token),
    db: AsyncSession = Depends(get_db),
):
    from app.auth.models import User

    payload = security.decode_token(token, expected_type="access")
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    subject = (payload.get("sub") or "").strip().lower()
    token_ver = int(payload.get("ver") or 0)

    stmt = select(User).filter(
        func.lower(User.email) == subject,
        User.deleted_at.is_(None),
        User.is_active.is_(True),
    )
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()

    if not user or int(user.token_version or 0) != token_ver:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session is invalid or has been revoked",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


class RoleChecker:
    def __init__(self, allowed_roles: List[str]):
        self.allowed_roles = allowed_roles

    def __call__(self, current_user=Depends(get_current_user)):
        if current_user.role not in self.allowed_roles:
            logger.warning(
                f"Unauthorized role access attempt by {current_user.email}. Required: {self.allowed_roles}"
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Unauthorized: Insufficient roles to access this resource",
            )
        return current_user


require_super_admin = RoleChecker(["Super Admin"])
require_editor_or_above = RoleChecker(["Super Admin", "Editor"])


async def get_optional_super_admin(
    authorization: Optional[HTTPAuthorizationCredentials] = Depends(security_scheme),
    db: AsyncSession = Depends(get_db),
):
    """Return authenticated Super Admin if Authorization header is supplied, else None."""
    if authorization is None:
        return None
    user = await get_current_user(token=authorization.credentials, db=db)
    if user.role != "Super Admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Super Admins can create new admin accounts",
        )
    return user
