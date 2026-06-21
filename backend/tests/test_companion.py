from tests.conftest import auth_header, login_user, register_user


def _bind_partner(client, owner_token: str, album_id: str, partner_email: str) -> None:
    res = client.post(
        f"/api/albums/{album_id}/partner",
        json={"email": partner_email},
        headers=auth_header(owner_token),
    )
    assert res.status_code == 200


def test_companion_requires_partner(client):
    register_user(client, "solo@example.com")
    token = login_user(client, "solo@example.com")
    create = client.post(
        "/api/albums",
        json={"name": "单人相册"},
        headers=auth_header(token),
    )
    album_id = create.json()["album"]["id"]

    res = client.get(f"/api/albums/{album_id}/companion", headers=auth_header(token))
    assert res.status_code == 400


def test_companion_warmth_grows_when_both_active(client):
    register_user(client, "owner-comp@example.com")
    owner_token = login_user(client, "owner-comp@example.com")
    create = client.post(
        "/api/albums",
        json={"name": "情侣相册"},
        headers=auth_header(owner_token),
    )
    album_id = create.json()["album"]["id"]

    register_user(client, "partner-comp@example.com")
    _bind_partner(client, owner_token, album_id, "partner-comp@example.com")
    partner_token = login_user(client, "partner-comp@example.com")

    owner_open = client.post(
        f"/api/albums/{album_id}/companion/activity",
        json={"activity": "open"},
        headers=auth_header(owner_token),
    )
    assert owner_open.status_code == 200
    assert owner_open.json()["my_open"] is True
    assert owner_open.json()["today_open_both"] is False

    partner_open = client.post(
        f"/api/albums/{album_id}/companion/activity",
        json={"activity": "open"},
        headers=auth_header(partner_token),
    )
    assert partner_open.status_code == 200
    assert partner_open.json()["today_open_both"] is True
    assert partner_open.json()["warmth"] > owner_open.json()["warmth"]

    owner_listen = client.post(
        f"/api/albums/{album_id}/companion/activity",
        json={"activity": "listen"},
        headers=auth_header(owner_token),
    )
    partner_listen = client.post(
        f"/api/albums/{album_id}/companion/activity",
        json={"activity": "listen"},
        headers=auth_header(partner_token),
    )
    assert owner_listen.json()["today_listen_both"] is False
    assert partner_listen.json()["today_listen_both"] is True
