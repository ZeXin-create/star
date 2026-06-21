import io

from tests.conftest import auth_header, create_user, login_user, register_user


def _bind_partner(client, owner_token: str, album_id: str, partner_email: str) -> None:
    res = client.post(
        f"/api/albums/{album_id}/partner",
        json={"email": partner_email},
        headers=auth_header(owner_token),
    )
    assert res.status_code == 200


def test_voice_messages_require_partner(client):
    register_user(client, "voice-owner@test.com")
    token = login_user(client, "voice-owner@test.com")
    create = client.post(
        "/api/albums",
        json={"name": "语音相册"},
        headers=auth_header(token),
    )
    album_id = create.json()["album"]["id"]

    res = client.get(
        f"/api/albums/{album_id}/voice-messages",
        headers=auth_header(token),
    )
    assert res.status_code == 403


def test_upload_and_list_voice_message(client, db_session):
    register_user(client, "voice-owner2@test.com")
    owner_token = login_user(client, "voice-owner2@test.com")
    create = client.post(
        "/api/albums",
        json={"name": "情侣相册"},
        headers=auth_header(owner_token),
    )
    album_id = create.json()["album"]["id"]

    partner = create_user(db_session, email="voice-partner@test.com")
    _bind_partner(client, owner_token, album_id, partner.email)

    partner_token = login_user(client, partner.email)
    fake_audio = b"\x00" * 128
    upload = client.post(
        f"/api/albums/{album_id}/voice-messages",
        headers=auth_header(partner_token),
        data={"duration_seconds": "3.5"},
        files={"file": ("voice.webm", io.BytesIO(fake_audio), "audio/webm")},
    )
    assert upload.status_code == 201
    body = upload.json()["message"]
    assert body["duration_seconds"] == 3.5
    assert body["is_mine"] is True
    assert body["audio_url"].startswith("/uploads/")

    listed = client.get(
        f"/api/albums/{album_id}/voice-messages",
        headers=auth_header(owner_token),
    )
    assert listed.status_code == 200
    messages = listed.json()["messages"]
    assert len(messages) == 1
    assert messages[0]["is_mine"] is False
    assert messages[0]["sender_nickname"] == partner.nickname

    listened = client.post(
        f"/api/albums/{album_id}/voice-messages/{body['id']}/listen",
        headers=auth_header(owner_token),
    )
    assert listened.status_code == 200
    assert listened.json()["message"]["listened_at"] is not None


def test_voice_message_duration_limit(client, db_session):
    register_user(client, "voice-limit@test.com")
    owner_token = login_user(client, "voice-limit@test.com")
    create = client.post(
        "/api/albums",
        json={"name": "限制测试"},
        headers=auth_header(owner_token),
    )
    album_id = create.json()["album"]["id"]

    partner = create_user(db_session, email="voice-limit-partner@test.com")
    _bind_partner(client, owner_token, album_id, partner.email)
    partner_token = login_user(client, partner.email)

    res = client.post(
        f"/api/albums/{album_id}/voice-messages",
        headers=auth_header(partner_token),
        data={"duration_seconds": "45"},
        files={"file": ("voice.webm", io.BytesIO(b"abc"), "audio/webm")},
    )
    assert res.status_code == 400
