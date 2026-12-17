from typing import List
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.shared.repository import AsyncBaseRepository
from app.news.models import LatestNews


class LatestNewsRepository(AsyncBaseRepository[LatestNews]):
    def __init__(self, db: AsyncSession):
        super().__init__(db, LatestNews)

    async def get_all_ordered(self, published_only: bool = False) -> List[LatestNews]:
        stmt = select(LatestNews).filter(LatestNews.deleted_at.is_(None))
        if published_only:
            stmt = stmt.filter(LatestNews.status == "Published")
        stmt = stmt.order_by(LatestNews.news_date.desc(), LatestNews.created_at.desc())
        result = await self.db.execute(stmt)
        return list(result.scalars().all())
