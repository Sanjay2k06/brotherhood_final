import hmac
import uuid
from typing import List, Optional
from fastapi import BackgroundTasks, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.auth.models import User
from app.auth.repository import AuthRepository
from app.auth.schemas import (
    AdminCreateUserRequest,
    ForgotPasswordRequest,
    GatekeeperCreateAdminRequest,
    LoginRequest,
    PasswordChangeRequest,
    RefreshTokenRequest,
    TokenResponse,
)
from app.core import security
from app.core.email import send_login_alert_email
from app.core.logging import logger
from app.core.rate_limit import rate_limiter


class AuthService:
    def __init__(self, db: AsyncSession):
        self.repo = AuthRepository(db)

    async def authenticate_user(
        self,
        payload: LoginRequest,
        client_ip: str = "Unknown",
        background_tasks: Optional[BackgroundTasks] = None,
    ) -> TokenResponse:
        email_key = payload.email.strip().lower()
        allowed, retry_after = await rate_limiter.hit(
            f"login_email:{email_key}", limit=8, window_seconds=300
        )
        if not allowed:
            logger.warning(f"Login temporarily throttled for email: {email_key}")
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many login attempts for this account. Please try again later.",
                headers={"Retry-After": str(retry_after)},
            )

        user = await self.repo.get_by_email(email_key)
        if not user or not user.is_active or not security.verify_password(
            payload.password, user.hashed_password
        ):
            logger.warning(f"Failed login attempt for email: {email_key}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect email or password",
            )

        display_name = user.full_name or user.username or user.email
        logger.info(f"Admin {display_name} ({user.email}) authenticated successfully.")

        ver = int(user.token_version or 0)
        access_token = security.create_access_token(subject=user.email.lower(), token_version=ver)
        refresh_token = security.create_refresh_token(subject=user.email.lower(), token_version=ver)

        await self.repo.update_refresh_token(user, security.hash_token(refresh_token))

        if background_tasks is not None:
            background_tasks.add_task(
                send_login_alert_email,
                admin_name=display_name,
                admin_email=user.email,
                admin_role=user.role,
                client_ip=client_ip,
            )

        return TokenResponse(access=access_token, refresh=refresh_token)

    async def refresh_tokens(self, payload: RefreshTokenRequest) -> TokenResponse:
        decoded = security.decode_token(payload.refresh, expected_type="refresh")
        if not decoded:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired refresh token",
            )

        subject_email = decoded.get("sub", "").lower()
        token_ver = int(decoded.get("ver") or 0)
        user = await self.repo.get_by_email(subject_email)

        if not user or not user.is_active or int(user.token_version or 0) != token_ver:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token has been revoked or is invalid",
            )

        provided_hash = security.hash_token(payload.refresh)
        if not user.refresh_token or not hmac.compare_digest(user.refresh_token, provided_hash):
            await self.repo.revoke_sessions(user)
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token has been revoked or is invalid",
            )

        ver = int(user.token_version or 0)
        new_access = security.create_access_token(subject=user.email.lower(), token_version=ver)
        new_refresh = security.create_refresh_token(subject=user.email.lower(), token_version=ver)

        await self.repo.update_refresh_token(user, security.hash_token(new_refresh))

        return TokenResponse(access=new_access, refresh=new_refresh)

    async def logout(self, user: User) -> dict:
        await self.repo.revoke_sessions(user)
        logger.info(f"Admin {user.email} logged out and tokens revoked.")
        return {"success": True, "message": "Logged out and session revoked"}

    async def change_password(self, email: str, payload: PasswordChangeRequest) -> dict:
        user = await self.repo.get_by_email(email)
        if not user or not security.verify_password(
            payload.current_password, user.hashed_password
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Incorrect current password",
            )
        if payload.current_password == payload.new_password:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="New password must differ from current password",
            )

        await self.repo.update_password(user, payload.new_password)
        logger.info(f"Password updated and sessions rotated for {user.email}.")
        return {"success": True, "message": "Password changed successfully. Please sign in again."}

    async def forgot_password(self, payload: ForgotPasswordRequest) -> dict:
        user = await self.repo.get_by_email(payload.email)
        if user:
            logger.info("Password reset requested for registered account.")
        return {
            "success": True,
            "message": "If the email is registered in our system, password reset instructions have been sent.",
        }

    async def list_users(self) -> List[User]:
        return await self.repo.list_users()

    async def create_user(self, payload: AdminCreateUserRequest, actor: User) -> User:
        if await self.repo.get_by_email(payload.email):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An admin account with this email already exists",
            )
        created = await self.repo.create(
            name=payload.name.strip(),
            email=payload.email.lower(),
            password_raw=payload.password,
            role=payload.role,
            created_by=actor.id,
        )
        logger.info(
            f"Admin {actor.email} added admin access for {created.full_name} ({created.email}, {created.role})."
        )
        return created

    async def is_bootstrap_required(self) -> bool:
        return (await self.repo.count_super_admins()) == 0

    async def register_admin_from_gatekeeper(
        self,
        payload: GatekeeperCreateAdminRequest,
        actor: Optional[User] = None,
        client_ip: str = "Unknown",
        background_tasks: Optional[BackgroundTasks] = None,
    ) -> TokenResponse:
        existing_super_admins = await self.repo.count_super_admins()
        if existing_super_admins > 0 and actor is None:
            logger.warning(
                f"Blocked unauthenticated Gatekeeper admin registration attempt for {payload.email} from IP={client_ip}."
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Admin accounts already exist. Sign in as a Super Admin and use the Admin Access tab to add new admins.",
            )

        if await self.repo.get_by_email(payload.email):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An admin account with this email already exists",
            )

        created = await self.repo.create(
            name=payload.name.strip(),
            email=payload.email.lower(),
            password_raw=payload.password,
            role="Super Admin",
            created_by=actor.id if actor else None,
        )
        logger.info(
            f"Gatekeeper registered admin {created.full_name} ({created.email}) stored in DB."
        )

        ver = int(created.token_version or 0)
        access_token = security.create_access_token(subject=created.email.lower(), token_version=ver)
        refresh_token = security.create_refresh_token(subject=created.email.lower(), token_version=ver)
        await self.repo.update_refresh_token(created, security.hash_token(refresh_token))

        if background_tasks is not None:
            background_tasks.add_task(
                send_login_alert_email,
                admin_name=created.full_name or created.email,
                admin_email=created.email,
                admin_role=f"{created.role} (New Admin Added)",
                client_ip=client_ip,
            )

        return TokenResponse(access=access_token, refresh=refresh_token)

    async def delete_user(self, user_id: uuid.UUID, actor: User) -> dict:
        if user_id == actor.id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You cannot delete your own currently signed-in admin account. Sign in with another admin account to remove this one.",
            )
        target = await self.repo.get_by_id(user_id)
        if not target:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Admin account not found",
            )
        if target.role == "Super Admin" and await self.repo.count_super_admins() <= 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot delete the only remaining Super Admin account.",
            )
        await self.repo.soft_delete_user(target, actor_id=actor.id)
        logger.info(f"Admin {actor.email} deleted admin account {target.email}.")
        return {"success": True, "message": "Admin account removed"}
