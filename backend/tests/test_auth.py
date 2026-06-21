from app.auth_utils import hash_password
from app.models import User
from tests.conftest import auth_header, login_user, register_user


def test_register_success(client):
    data = register_user(client, "new@example.com")
    assert data["token"]
    assert data["user"]["email"] == "new@example.com"
    assert data["user"]["nickname"] == "测试"


def test_register_duplicate_email(client):
    register_user(client, "dup@example.com")
    response = client.post(
        "/api/auth/register",
        json={"email": "dup@example.com", "password": "password123"},
    )
    assert response.status_code == 400
    assert "已注册" in response.json()["detail"]


def test_login_with_email(client):
    register_user(client, "login@example.com")
    response = client.post(
        "/api/auth/login",
        json={"account": "login@example.com", "password": "password123"},
    )
    assert response.status_code == 200
    assert response.json()["token"]


def test_login_wrong_password(client):
    register_user(client, "wrong@example.com")
    response = client.post(
        "/api/auth/login",
        json={"account": "wrong@example.com", "password": "wrongpass"},
    )
    assert response.status_code == 401


def test_me_requires_auth(client):
    response = client.get("/api/auth/me")
    assert response.status_code == 401


def test_me_returns_user(client):
    register_user(client, "me@example.com")
    token = login_user(client, "me@example.com")
    response = client.get("/api/auth/me", headers=auth_header(token))
    assert response.status_code == 200
    assert response.json()["email"] == "me@example.com"


def test_login_with_username(client, db_session):
    user = User(
        username="testadmin",
        nickname="testadmin",
        password_hash=hash_password("password123"),
        role="user",
    )
    db_session.add(user)
    db_session.commit()

    response = client.post(
        "/api/auth/login",
        json={"account": "testadmin", "password": "password123"},
    )
    assert response.status_code == 200
    assert response.json()["user"]["username"] == "testadmin"


def test_logout(client):
    data = register_user(client, "logout@example.com")
    response = client.post("/api/auth/logout", headers=auth_header(data["token"]))
    assert response.status_code == 204
