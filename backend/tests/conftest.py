import os

# SQLite for tests — must be set before app modules load settings
os.environ["DATABASE_URL"] = "sqlite://"
os.environ["DIRECT_URL"] = ""
os.environ["APP_ENV"] = "production"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.auth_utils import hash_password
from app.database import Base, get_db
import app.database as database_module
import app.main as main_module
from app.main import app
from app.models import User

test_engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

database_module.engine = test_engine
database_module.SessionLocal = TestingSessionLocal
main_module.SessionLocal = TestingSessionLocal


@pytest.fixture()
def db_session():
    Base.metadata.create_all(bind=test_engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=test_engine)


@pytest.fixture()
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def create_user(
    db_session,
    email: str = "user@example.com",
    password: str = "password123",
    nickname: str = "测试用户",
) -> User:
    user = User(
        email=email,
        nickname=nickname,
        password_hash=hash_password(password),
        role="user",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def register_user(client: TestClient, email: str = "user@example.com") -> dict:
    response = client.post(
        "/api/auth/register",
        json={"email": email, "password": "password123", "nickname": "测试"},
    )
    assert response.status_code == 200
    return response.json()


def login_user(client: TestClient, account: str) -> str:
    response = client.post(
        "/api/auth/login",
        json={"account": account, "password": "password123"},
    )
    assert response.status_code == 200
    return response.json()["token"]
