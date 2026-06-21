from tests.conftest import auth_header, login_user, register_user


def test_albums_require_auth(client):
    assert client.get("/api/albums").status_code == 401


def test_create_and_list_albums(client):
    register_user(client, "albums@example.com")
    token = login_user(client, "albums@example.com")

    create = client.post(
        "/api/albums",
        json={"name": "我们的2025", "is_public": True},
        headers=auth_header(token),
    )
    assert create.status_code == 201
    assert create.json()["album"]["name"] == "我们的2025"

    list_res = client.get("/api/albums", headers=auth_header(token))
    assert list_res.status_code == 200
    assert len(list_res.json()["albums"]) == 1


def test_cannot_access_other_user_album(client):
    register_user(client, "owner@example.com")
    token_owner = login_user(client, "owner@example.com")
    create = client.post(
        "/api/albums",
        json={"name": "私密相册"},
        headers=auth_header(token_owner),
    )
    album_id = create.json()["album"]["id"]

    register_user(client, "other@example.com")
    token_other = login_user(client, "other@example.com")

    get_res = client.get(f"/api/albums/{album_id}", headers=auth_header(token_other))
    assert get_res.status_code == 403


def test_public_share_accessible(client):
    register_user(client, "public@example.com")
    token = login_user(client, "public@example.com")
    create = client.post(
        "/api/albums",
        json={"name": "公开相册", "is_public": True},
        headers=auth_header(token),
    )
    share_id = create.json()["album"]["share_id"]

    share_res = client.get(f"/api/share/{share_id}")
    assert share_res.status_code == 200
    assert share_res.json()["album"]["name"] == "公开相册"


def test_private_share_not_found(client):
    register_user(client, "private@example.com")
    token = login_user(client, "private@example.com")
    create = client.post(
        "/api/albums",
        json={"name": "私密相册", "is_public": False},
        headers=auth_header(token),
    )
    share_id = create.json()["album"]["share_id"]

    share_res = client.get(f"/api/share/{share_id}")
    assert share_res.status_code == 404


def test_update_album_is_public(client):
    register_user(client, "update@example.com")
    token = login_user(client, "update@example.com")
    create = client.post(
        "/api/albums",
        json={"name": "相册"},
        headers=auth_header(token),
    )
    album_id = create.json()["album"]["id"]

    update = client.put(
        f"/api/albums/{album_id}",
        json={"is_public": True, "star_sentence": "我们的星缘"},
        headers=auth_header(token),
    )
    assert update.status_code == 200
    body = update.json()["album"]
    assert body["is_public"] is True
    assert body["star_sentence"] == "我们的星缘"


def test_delete_album_soft(client):
    register_user(client, "delete@example.com")
    token = login_user(client, "delete@example.com")
    create = client.post(
        "/api/albums",
        json={"name": "待删除"},
        headers=auth_header(token),
    )
    album_id = create.json()["album"]["id"]

    delete_res = client.delete(f"/api/albums/{album_id}", headers=auth_header(token))
    assert delete_res.status_code == 200

    get_res = client.get(f"/api/albums/{album_id}", headers=auth_header(token))
    assert get_res.status_code == 404


def test_health_check(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "ok"
    assert data["database"] == "ok"
    assert data["version"] == "0.1.0"


def test_visitor_star_mark_and_list(client):
    register_user(client, "star@example.com")
    token = login_user(client, "star@example.com")
    create = client.post(
        "/api/albums",
        json={"name": "星标相册", "is_public": True},
        headers=auth_header(token),
    )
    album_id = create.json()["album"]["id"]
    share_id = create.json()["album"]["share_id"]

    mark = client.post(
        f"/api/share/{share_id}/stars",
        json={
            "visitor_key": "visitor-test-key-001",
            "visitor_name": "小星",
            "blessing": "愿你们的星缘长明",
        },
    )
    assert mark.status_code == 200
    assert mark.json()["star"]["visitor_name"] == "小星"

    dup = client.post(
        f"/api/share/{share_id}/stars",
        json={"visitor_key": "visitor-test-key-001"},
    )
    assert dup.status_code == 400

    status = client.get(
        f"/api/share/{share_id}/stars",
        params={"visitor_key": "visitor-test-key-001"},
    )
    assert status.status_code == 200
    assert status.json()["total"] == 1
    assert status.json()["has_marked"] is True

    stars = client.get(
        f"/api/albums/{album_id}/visitor-stars",
        headers=auth_header(token),
    )
    assert stars.status_code == 200
    assert len(stars.json()["stars"]) == 1
