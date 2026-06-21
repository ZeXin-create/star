"""Star companion (星伴) warmth and streak logic."""

from __future__ import annotations

from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.album_access import can_access_album, is_album_owner
from app.models import Album, StarCompanion, User
from app.schemas import StarCompanionOut

WARMTH_PER_BOND = 5
WARMTH_MAX = 100
WARMTH_MIN = 0


def _ensure_companion(db: Session, album_id) -> StarCompanion:
    row = db.get(StarCompanion, album_id)
    if row:
        return row
    row = StarCompanion(album_id=album_id, warmth=10)
    db.add(row)
    db.flush()
    return row


def _reset_day_flags(companion: StarCompanion, today: date) -> None:
    if companion.activity_date == today:
        return
    companion.activity_date = today
    companion.today_open_owner = False
    companion.today_open_partner = False
    companion.today_listen_owner = False
    companion.today_listen_partner = False
    companion.today_pages_owner = False
    companion.today_pages_partner = False


def _is_owner(album: Album, user: User) -> bool:
    return is_album_owner(album, user)


def _set_flag(companion: StarCompanion, activity: str, owner: bool) -> None:
    suffix = "owner" if owner else "partner"
    field = f"today_{activity}_{suffix}"
    setattr(companion, field, True)


def _both_done(companion: StarCompanion, activity: str) -> bool:
    return bool(
        getattr(companion, f"today_{activity}_owner")
        and getattr(companion, f"today_{activity}_partner")
    )


def _apply_warmth(companion: StarCompanion, today: date) -> None:
    bonded = False
    for act in ("open", "listen", "pages"):
        if _both_done(companion, act):
            bonded = True
            companion.warmth = min(WARMTH_MAX, companion.warmth + WARMTH_PER_BOND)

    if bonded and companion.last_bond_date != today:
        if companion.last_bond_date == today - timedelta(days=1):
            companion.streak_days += 1
        elif companion.last_bond_date is None or companion.last_bond_date < today - timedelta(days=1):
            companion.streak_days = 1
        companion.last_bond_date = today


def companion_to_out(companion: StarCompanion, album: Album, user: User) -> StarCompanionOut:
    owner = _is_owner(album, user)
    return StarCompanionOut(
        album_id=companion.album_id,
        warmth=companion.warmth,
        streak_days=companion.streak_days,
        today_open_both=_both_done(companion, "open"),
        today_listen_both=_both_done(companion, "listen"),
        today_pages_both=_both_done(companion, "pages"),
        my_open=companion.today_open_owner if owner else companion.today_open_partner,
        my_listen=companion.today_listen_owner if owner else companion.today_listen_partner,
        my_pages=companion.today_pages_owner if owner else companion.today_pages_partner,
        partner_open=companion.today_open_partner if owner else companion.today_open_owner,
        partner_listen=companion.today_listen_partner if owner else companion.today_listen_owner,
        partner_pages=companion.today_pages_partner if owner else companion.today_pages_owner,
    )


def get_companion(db: Session, album: Album, user: User) -> StarCompanionOut:
    companion = _ensure_companion(db, album.id)
    today = date.today()
    _reset_day_flags(companion, today)
    db.commit()
    db.refresh(companion)
    return companion_to_out(companion, album, user)


def record_activity(
    db: Session, album: Album, user: User, activity: str
) -> StarCompanionOut:
    if not can_access_album(album, user):
        raise ValueError("access denied")
    if not album.partner_user_id:
        raise ValueError("no partner")

    companion = _ensure_companion(db, album.id)
    today = date.today()
    _reset_day_flags(companion, today)
    _set_flag(companion, activity, _is_owner(album, user))
    _apply_warmth(companion, today)
    db.commit()
    db.refresh(companion)
    return companion_to_out(companion, album, user)
