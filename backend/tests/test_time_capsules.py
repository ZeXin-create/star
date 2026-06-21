from datetime import datetime, timedelta, timezone

from app.models import TimeCapsule
from app.tasks.time_capsules import process_due_time_capsules
from tests.conftest import auth_header, create_user, login_user, register_user


def test_create_time_capsule(client):
    register_user(client)
    token = login_user(client, "user@example.com")

    response = client.post(
        "/api/time-capsules",
        headers=auth_header(token),
        json={
            "title": "给三年后的我们",
            "body": "希望我们还在一起。",
            "unlock_years": 3,
        },
    )
    assert response.status_code == 201
    data = response.json()["capsule"]
    assert data["title"] == "给三年后的我们"
    assert data["body"] is None
    assert data["status"] == "sealed"
    assert data["unlock_years"] == 3


def test_create_rejects_invalid_years(client):
    register_user(client)
    token = login_user(client, "user@example.com")

    response = client.post(
        "/api/time-capsules",
        headers=auth_header(token),
        json={"title": "test", "unlock_years": 2},
    )
    assert response.status_code == 400


def test_open_before_unlock_forbidden(client, db_session):
    register_user(client)
    token = login_user(client, "user@example.com")

    create = client.post(
        "/api/time-capsules",
        headers=auth_header(token),
        json={"title": "未来信", "body": "secret", "unlock_years": 1},
    )
    capsule_id = create.json()["capsule"]["id"]

    response = client.post(
        f"/api/time-capsules/{capsule_id}/open",
        headers=auth_header(token),
    )
    assert response.status_code == 403


def test_open_reveals_body(client, db_session):
    user = create_user(db_session)
    token = login_user(client, "user@example.com")

    capsule = TimeCapsule(
        user_id=user.id,
        title="到期信",
        body="星尘破碎后的秘密",
        unlock_years=1,
        unlock_at=datetime.now(timezone.utc) - timedelta(hours=1),
        status="ready",
    )
    db_session.add(capsule)
    db_session.commit()
    db_session.refresh(capsule)

    response = client.post(
        f"/api/time-capsules/{capsule.id}/open",
        headers=auth_header(token),
    )
    assert response.status_code == 200
    data = response.json()["capsule"]
    assert data["status"] == "opened"
    assert data["body"] == "星尘破碎后的秘密"


def test_cron_processes_due_capsules(client, db_session):
    user = create_user(db_session, email="due@example.com")
    capsule = TimeCapsule(
        user_id=user.id,
        title="到期",
        body="hi",
        unlock_years=1,
        unlock_at=datetime.now(timezone.utc) - timedelta(minutes=5),
        status="sealed",
    )
    db_session.add(capsule)
    db_session.commit()

    result = process_due_time_capsules(db_session)
    assert result["processed"] == 1

    db_session.refresh(capsule)
    assert capsule.status == "ready"
    assert capsule.notified_at is not None


def test_summary_counts(client):
    register_user(client)
    token = login_user(client, "user@example.com")

    client.post(
        "/api/time-capsules",
        headers=auth_header(token),
        json={"title": "A", "unlock_years": 1},
    )

    response = client.get("/api/time-capsules/summary", headers=auth_header(token))
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert data["sealed"] == 1
