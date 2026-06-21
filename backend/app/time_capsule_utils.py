import calendar
from datetime import datetime, timezone

ALLOWED_UNLOCK_YEARS = {1, 3, 5}


def add_years(dt: datetime, years: int) -> datetime:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    new_year = dt.year + years
    max_day = calendar.monthrange(new_year, dt.month)[1]
    return dt.replace(year=new_year, day=min(dt.day, max_day))


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)
