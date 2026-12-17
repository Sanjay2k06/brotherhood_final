import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.auth.models import User
from app.core.dependencies import require_editor_or_above
from app.database.connection import get_db
from app.news.schemas import LatestNewsCreate, LatestNewsOut, LatestNewsUpdate
from app.news.services import LatestNewsService

router = APIRouter()


@router.get("/", response_model=list[LatestNewsOut])
async def list_latest_news(
    published_only: bool = False, db: AsyncSession = Depends(get_db)
):
    service = LatestNewsService(db)
    return await service.get_all(published_only=published_only)


@router.get("/{id}/", response_model=LatestNewsOut)
async def get_latest_news(id: str, db: AsyncSession = Depends(get_db)):
    service = LatestNewsService(db)
    try:
        val_uuid = uuid.UUID(id)
    except (ValueError, AttributeError):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Latest news item not found"
        )
    return await service.get_by_id(val_uuid)


@router.post("/", response_model=LatestNewsOut, status_code=status.HTTP_201_CREATED)
async def create_latest_news(
    payload: LatestNewsCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_editor_or_above),
):
    service = LatestNewsService(db)
    return await service.create(payload, user_id=current_user.id)


@router.put("/{id}/", response_model=LatestNewsOut)
async def update_latest_news(
    id: str,
    payload: LatestNewsUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_editor_or_above),
):
    service = LatestNewsService(db)
    try:
        val_uuid = uuid.UUID(id)
    except (ValueError, AttributeError):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Latest news item not found"
        )
    return await service.update(val_uuid, payload, user_id=current_user.id)


@router.delete("/{id}/")
async def delete_latest_news(
    id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_editor_or_above),
):
    try:
        val_uuid = uuid.UUID(id)
    except (ValueError, AttributeError):
        return {"success": True, "message": f"Non-UUID item {id} bypassed successfully"}
    service = LatestNewsService(db)
    try:
        return await service.delete(val_uuid, user_id=current_user.id)
    except HTTPException:
        return {"success": True, "message": "Latest news item already removed"}
