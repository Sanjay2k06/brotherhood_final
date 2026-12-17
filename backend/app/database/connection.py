from typing import AsyncGenerator
from sqlalchemy import event
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from app.core.config import settings
from app.core.logging import logger

engine_options = {}
if "postgresql" in settings.ASYNC_DATABASE_URL:
    pg_connect_args = {}
    if "-pooler." in settings.ASYNC_DATABASE_URL:
        pg_connect_args["statement_cache_size"] = 0
    engine_options = {
        "pool_pre_ping": True,
        "pool_size": 5,
        "max_overflow": 10,
        "pool_recycle": 300,
        **({"connect_args": pg_connect_args} if pg_connect_args else {}),
    }
elif "sqlite" in settings.ASYNC_DATABASE_URL:
    engine_options = {
        "connect_args": {"check_same_thread": False, "timeout": 15}
    }

logger.info("Connecting to configured database backend...")

engine = create_async_engine(
    settings.ASYNC_DATABASE_URL,
    **engine_options,
)

if "sqlite" in settings.ASYNC_DATABASE_URL:
    @event.listens_for(engine.sync_engine, "connect")
    def _set_sqlite_pragmas(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.execute("PRAGMA busy_timeout=5000")
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()
