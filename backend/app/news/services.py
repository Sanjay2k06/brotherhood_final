import uuid
from typing import List
from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.news.models import LatestNews
from app.news.repository import LatestNewsRepository
from app.news.schemas import LatestNewsCreate, LatestNewsUpdate


class LatestNewsService:
    def __init__(self, db: AsyncSession):
        self.repo = LatestNewsRepository(db)

    async def get_all(self, published_only: bool = False) -> List[LatestNews]:
        return await self.repo.get_all_ordered(published_only=published_only)

    async def get_by_id(self, news_id: uuid.UUID) -> LatestNews:
        item = await self.repo.get_by_id(news_id)
        if not item:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Latest news item not found",
            )
        return item

    async def create(self, payload: LatestNewsCreate, user_id: uuid.UUID) -> LatestNews:
        return await self.repo.create(payload.model_dump(), user_id=user_id)

    async def update(
        self, news_id: uuid.UUID, payload: LatestNewsUpdate, user_id: uuid.UUID
    ) -> LatestNews:
        item = await self.get_by_id(news_id)
        return await self.repo.update(
            item, payload.model_dump(exclude_unset=True), user_id=user_id
        )

    async def delete(self, news_id: uuid.UUID, user_id: uuid.UUID):
        item = await self.get_by_id(news_id)
        await self.repo.soft_delete(item, user_id=user_id)
        return {"success": True, "message": "Latest news item deleted successfully"}
