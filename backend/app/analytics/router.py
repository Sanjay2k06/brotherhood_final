from collections import defaultdict
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, Request, status
from sqlalchemy import distinct, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.analytics.models import PageVisit
from app.analytics.schemas import (
    AnalyticsSummaryOut,
    DailyVisitStat,
    DeviceStat,
    TopPageStat,
    TrackVisitIn,
)
from app.auth.models import User
from app.core.dependencies import require_editor_or_above
from app.core.rate_limit import rate_limit
from app.database.connection import get_db

router = APIRouter()


def _detect_device(user_agent: str, fallback: str) -> str:
    ua = (user_agent or "").lower()
    if any(k in ua for k in ("ipad", "tablet")):
        return "Tablet"
    if any(k in ua for k in ("mobi", "android", "iphone", "ipod")):
        return "Mobile"
    if fallback in ("Desktop", "Mobile", "Tablet"):
        return fallback
    return "Desktop"


@router.post(
    "/track/",
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[Depends(rate_limit("public_analytics_track", limit=120, window_seconds=60))],
)
async def track_page_visit(
    payload: TrackVisitIn,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    if payload.path.startswith("/admin"):
        return {"tracked": False, "reason": "admin_excluded"}

    ua = request.headers.get("user-agent", "")
    device = _detect_device(ua, payload.device_type or "Desktop")
    visit = PageVisit(
        path=payload.path,
        visitor_id=payload.visitor_id,
        referrer=(payload.referrer or "")[:300] or None,
        device_type=device,
    )
    db.add(visit)
    await db.commit()
    return {"tracked": True}


@router.get("/summary/", response_model=AnalyticsSummaryOut)
async def get_analytics_summary(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_editor_or_above),
):
    now_utc = datetime.now(timezone.utc)
    today_start = now_utc.replace(hour=0, minute=0, second=0, microsecond=0)
    seven_days_ago = today_start - timedelta(days=6)
    thirty_days_ago = today_start - timedelta(days=29)
    fourteen_days_ago = today_start - timedelta(days=13)

    total_visits = (
        await db.execute(select(func.count(PageVisit.id)))
    ).scalar_one() or 0

    unique_visitors = (
        await db.execute(select(func.count(distinct(PageVisit.visitor_id))))
    ).scalar_one() or 0

    today_visits = (
        await db.execute(
            select(func.count(PageVisit.id)).where(PageVisit.visited_at >= today_start)
        )
    ).scalar_one() or 0

    last_7_days_visits = (
        await db.execute(
            select(func.count(PageVisit.id)).where(PageVisit.visited_at >= seven_days_ago)
        )
    ).scalar_one() or 0

    last_30_days_visits = (
        await db.execute(
            select(func.count(PageVisit.id)).where(PageVisit.visited_at >= thirty_days_ago)
        )
    ).scalar_one() or 0

    top_rows = (
        await db.execute(
            select(
                PageVisit.path,
                func.count(PageVisit.id).label("visits"),
                func.count(distinct(PageVisit.visitor_id)).label("unique_visitors"),
            )
            .group_by(PageVisit.path)
            .order_by(func.count(PageVisit.id).desc())
            .limit(15)
        )
    ).all()

    denom = max(1, total_visits)
    top_pages = [
        TopPageStat(
            path=row.path,
            visits=int(row.visits),
            unique_visitors=int(row.unique_visitors),
            share_percent=round((int(row.visits) / denom) * 100, 1),
        )
        for row in top_rows
    ]

    device_rows = (
        await db.execute(
            select(PageVisit.device_type, func.count(PageVisit.id).label("visits"))
            .group_by(PageVisit.device_type)
            .order_by(func.count(PageVisit.id).desc())
        )
    ).all()

    device_breakdown = [
        DeviceStat(
            device=row.device_type or "Desktop",
            visits=int(row.visits),
            share_percent=round((int(row.visits) / denom) * 100, 1),
        )
        for row in device_rows
    ]

    recent_rows = (
        await db.execute(
            select(PageVisit.visited_at, PageVisit.visitor_id).where(
                PageVisit.visited_at >= fourteen_days_ago
            )
        )
    ).all()

    daily_counts: dict[str, int] = defaultdict(int)
    daily_uniques: dict[str, set[str]] = defaultdict(set)
    for visited_at, visitor_id in recent_rows:
        if visited_at is None:
            continue
        day_str = visited_at.date().isoformat()
        daily_counts[day_str] += 1
        daily_uniques[day_str].add(visitor_id)

    daily_visits: list[DailyVisitStat] = []
    for offset in range(13, -1, -1):
        d_str = (today_start - timedelta(days=offset)).date().isoformat()
        daily_visits.append(
            DailyVisitStat(
                date=d_str,
                visits=daily_counts.get(d_str, 0),
                unique_visitors=len(daily_uniques.get(d_str, set())),
            )
        )

    return AnalyticsSummaryOut(
        total_visits=int(total_visits),
        unique_visitors=int(unique_visitors),
        today_visits=int(today_visits),
        last_7_days_visits=int(last_7_days_visits),
        last_30_days_visits=int(last_30_days_visits),
        top_pages=top_pages,
        daily_visits=daily_visits,
        device_breakdown=device_breakdown,
    )
