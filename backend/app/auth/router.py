import uuid
from typing import List, Optional
from fastapi import APIRouter, BackgroundTasks, Depends, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.database.connection import get_db
from app.core.config import settings
from app.core.dependencies import get_current_user, get_optional_super_admin, require_super_admin
from app.core.rate_limit import get_client_ip, rate_limit
from app.auth.schemas import (
    AdminCreateUserRequest,
    GatekeeperCreateAdminRequest,
    LoginRequest,
    TokenResponse,
    UserProfile,
    PasswordChangeRequest,
    RefreshTokenRequest,
    ForgotPasswordRequest,
)
from app.auth.services import AuthService
from app.auth.models import User

router = APIRouter()


@router.post(
    "/token/",
    response_model=TokenResponse,
    dependencies=[Depends(rate_limit("auth_login", limit=10, window_seconds=60))],
)
async def login(
    payload: LoginRequest,
    request: Request,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
):
    service = AuthService(db)
    client_ip = get_client_ip(request)
    return await service.authenticate_user(
        payload, client_ip=client_ip, background_tasks=background_tasks
    )


@router.get(
    "/bootstrap-status/",
    dependencies=[Depends(rate_limit("auth_bootstrap_status", limit=30, window_seconds=60))],
)
async def get_bootstrap_status(db: AsyncSession = Depends(get_db)):
    service = AuthService(db)
    return {"bootstrap_required": await service.is_bootstrap_required()}


@router.post(
    "/register-admin/",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit("auth_register_admin", limit=8, window_seconds=300))],
)
async def register_admin_from_gatekeeper(
    payload: GatekeeperCreateAdminRequest,
    request: Request,
    background_tasks: BackgroundTasks,
    actor: Optional[User] = Depends(get_optional_super_admin),
    db: AsyncSession = Depends(get_db),
):
    service = AuthService(db)
    client_ip = get_client_ip(request)
    return await service.register_admin_from_gatekeeper(
        payload, actor=actor, client_ip=client_ip, background_tasks=background_tasks
    )


@router.post(
    "/refresh/",
    response_model=TokenResponse,
    dependencies=[Depends(rate_limit("auth_refresh", limit=20, window_seconds=60))],
)
async def refresh(payload: RefreshTokenRequest, db: AsyncSession = Depends(get_db)):
    service = AuthService(db)
    return await service.refresh_tokens(payload)


@router.post("/logout/")
async def logout(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = AuthService(db)
    return await service.logout(current_user)


@router.get("/profile/", response_model=UserProfile)
async def get_profile(current_user: User = Depends(get_current_user)):
    return current_user


@router.post(
    "/change-password/",
    dependencies=[Depends(rate_limit("auth_pw", limit=10, window_seconds=60))],
)
async def change_password(
    payload: PasswordChangeRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    service = AuthService(db)
    return await service.change_password(current_user.email, payload)


@router.post(
    "/forgot-password/",
    dependencies=[Depends(rate_limit("auth_forgot", limit=5, window_seconds=300))],
)
async def forgot_password(
    payload: ForgotPasswordRequest, db: AsyncSession = Depends(get_db)
):
    service = AuthService(db)
    return await service.forgot_password(payload)


@router.get("/users/", response_model=List[UserProfile])
async def list_staff_users(
    current_user: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    service = AuthService(db)
    return await service.list_users()


@router.post(
    "/users/",
    response_model=UserProfile,
    status_code=status.HTTP_201_CREATED,
)
async def create_staff_user(
    payload: AdminCreateUserRequest,
    current_user: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    service = AuthService(db)
    return await service.create_user(payload, actor=current_user)


@router.delete("/users/{id}/")
async def delete_staff_user(
    id: uuid.UUID,
    current_user: User = Depends(require_super_admin),
    db: AsyncSession = Depends(get_db),
):
    service = AuthService(db)
    return await service.delete_user(id, actor=current_user)


@router.get("/alert-config/")
async def get_alert_config(current_user: User = Depends(require_super_admin)):
    return {
        "login_alert_email": settings.LOGIN_ALERT_EMAIL,
        "delivery_configured": bool(
            settings.RESEND_API_KEY
            or (settings.SMTP_HOST and settings.SMTP_USER and settings.SMTP_PASSWORD)
        ),
        "provider": "resend"
        if settings.RESEND_API_KEY
        else ("smtp" if (settings.SMTP_HOST and settings.SMTP_USER and settings.SMTP_PASSWORD) else "unconfigured"),
    }
