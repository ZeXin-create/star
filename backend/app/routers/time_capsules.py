from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.album_access import get_accessible_album
from app.database import get_db
from app.deps import get_current_user
from app.models import Photo, TimeCapsule, User
from app.schemas import TimeCapsuleCreate, TimeCapsuleOut, TimeCapsuleSummary
from app.time_capsule_utils import ALLOWED_UNLOCK_YEARS, add_years, ensure_utc, utc_now

router = APIRouter(prefix="/api/time-capsules", tags=["time-capsules"])


def _capsule_out(capsule: TimeCapsule, db: Session, *, reveal_body: bool) -> TimeCapsuleOut:
    photo_url = None
    if capsule.photo_id:
        photo = db.get(Photo, capsule.photo_id)
        if photo:
            photo_url = photo.display_url

    body = capsule.body if reveal_body else None

    return TimeCapsuleOut(
        id=capsule.id,
        title=capsule.title,
        body=body,
        unlock_years=capsule.unlock_years,
        unlock_at=capsule.unlock_at,
        status=capsule.status,
        album_id=capsule.album_id,
        photo_id=capsule.photo_id,
        photo_display_url=photo_url,
        image_url=capsule.image_url if reveal_body else None,
        notified_at=capsule.notified_at,
        opened_at=capsule.opened_at,
        created_at=capsule.created_at,
    )


def _should_reveal(capsule: TimeCapsule) -> bool:
    return capsule.status == "opened"


@router.get("")
def list_time_capsules(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    capsules = (
        db.query(TimeCapsule)
        .filter(TimeCapsule.user_id == user.id)
        .order_by(TimeCapsule.unlock_at.asc())
        .all()
    )
    return {
        "capsules": [
            _capsule_out(c, db, reveal_body=_should_reveal(c))
            for c in capsules
        ]
    }


@router.get("/summary")
def time_capsule_summary(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    now = utc_now()
    capsules = (
        db.query(TimeCapsule)
        .filter(TimeCapsule.user_id == user.id)
        .all()
    )
    counts = {"sealed": 0, "ready": 0, "opened": 0}
    for capsule in capsules:
        if capsule.status == "opened":
            counts["opened"] += 1
        elif capsule.status == "ready" or (
            capsule.status == "sealed" and ensure_utc(capsule.unlock_at) <= now
        ):
            counts["ready"] += 1
        else:
            counts["sealed"] += 1
    return TimeCapsuleSummary(
        total=len(capsules),
        sealed=counts["sealed"],
        ready=counts["ready"],
        opened=counts["opened"],
    )


@router.post("", status_code=201)
def create_time_capsule(
    body: TimeCapsuleCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if body.unlock_years not in ALLOWED_UNLOCK_YEARS:
        raise HTTPException(status_code=400, detail="解锁年限只能是 1、3 或 5 年")

    if body.album_id:
        get_accessible_album(body.album_id, user, db)
    if body.photo_id:
        photo = db.get(Photo, body.photo_id)
        if not photo:
            raise HTTPException(status_code=404, detail="照片不存在")
        get_accessible_album(photo.album_id, user, db)

    now = utc_now()
    capsule = TimeCapsule(
        user_id=user.id,
        title=body.title.strip(),
        body=body.body.strip() if body.body else None,
        album_id=body.album_id,
        photo_id=body.photo_id,
        image_url=body.image_url,
        unlock_years=body.unlock_years,
        unlock_at=add_years(now, body.unlock_years),
        status="sealed",
    )
    db.add(capsule)
    db.commit()
    db.refresh(capsule)
    return {"capsule": _capsule_out(capsule, db, reveal_body=False)}


@router.post("/{capsule_id}/open")
def open_time_capsule(
    capsule_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    capsule = db.get(TimeCapsule, capsule_id)
    if not capsule or capsule.user_id != user.id:
        raise HTTPException(status_code=404, detail="时间胶囊不存在")

    if capsule.status == "opened":
        return {"capsule": _capsule_out(capsule, db, reveal_body=True)}

    now = utc_now()
    if capsule.status == "sealed" and ensure_utc(capsule.unlock_at) > now:
        raise HTTPException(status_code=403, detail="时间胶囊尚未到期")

    if capsule.status == "sealed":
        capsule.status = "ready"
        capsule.notified_at = capsule.notified_at or now

    capsule.status = "opened"
    capsule.opened_at = now
    db.commit()
    db.refresh(capsule)
    return {"capsule": _capsule_out(capsule, db, reveal_body=True)}


@router.delete("/{capsule_id}")
def delete_time_capsule(
    capsule_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    capsule = db.get(TimeCapsule, capsule_id)
    if not capsule or capsule.user_id != user.id:
        raise HTTPException(status_code=404, detail="时间胶囊不存在")

    if capsule.status != "sealed":
        raise HTTPException(status_code=400, detail="已到期或已打开的胶囊无法删除")

    db.delete(capsule)
    db.commit()
    return {"success": True}
