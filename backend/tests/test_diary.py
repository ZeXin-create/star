"""Diary API smoke tests."""

from tests.conftest import auth_header, register_user


def test_diary_list_requires_auth(client):
    response = client.get("/api/diary")
    assert response.status_code == 401


def test_diary_list_empty(client):
    data = register_user(client, "diary@example.com")
    token = data["token"]
    response = client.get("/api/diary", headers=auth_header(token))
    assert response.status_code == 200
    body = response.json()
    assert "entries" in body
    assert body["entries"] == []
