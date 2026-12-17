from sqlalchemy import Column, String
from app.database.base import BaseAuditModel


class LatestNews(BaseAuditModel):
    __tablename__ = "latest_news"

    title = Column(String, nullable=False)
    summary = Column(String, nullable=True)
    category = Column(String, nullable=False, default="School News")
    news_date = Column(String, nullable=False)  # "YYYY-MM-DD"
    image = Column(String, nullable=True)
    status = Column(String, nullable=False, default="Published")  # Published, Draft
