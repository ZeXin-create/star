from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models import TimeCapsule, User
from app.notifications import send_time_capsule_ready_email


def process_due_time_capsules(db: Session, *, now: datetime | None = None) -> dict[str, int]:
    current = now or datetime.now(timezone.utc)
    if current.tzinfo is None:
        current = current.replace(tzinfo=timezone.utc)

    due = (
        db.query(TimeCapsule)
        .filter(TimeCapsule.status == "sealed", TimeCapsule.unlock_at <= current)
        .order_by(TimeCapsule.unlock_at.asc())
        .all()
    )

    processed = 0
    notified = 0
    failed = 0

    for capsule in due:
        user = db.get(User, capsule.user_id)
        if not user:
            continue

        capsule.status = "ready"
        capsule.notified_at = current
        processed += 1

        if send_time_capsule_ready_email(user, capsule):
            notified += 1
        else:
            failed += 1

    if processed:
        db.commit()

    return {"processed": processed, "notified": notified, "failed": failed}
