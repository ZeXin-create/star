import secrets
import string
import uuid

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.auth_utils import decode_access_token, hash_password
from app.config import settings
from app.database import get_db
from app.models import User

security = HTTPBearer(auto_error=False)


def generate_share_id(length: int = 12) -> str:
    alphabet = string.ascii_lowercase + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(length))


def generate_invite_code(length: int = 8) -> str:
    alphabet = string.ascii_uppercase + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(length))


def get_optional_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
    db: Session = Depends(get_db),
) -> User | None:
    if not credentials:
        return None
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = uuid.UUID(payload["sub"])
    except (ValueError, KeyError):
        return None
    return db.get(User, user_id)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
    db: Session = Depends(get_db),
) -> User:
    if not credentials:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="未登录")

    try:
        payload = decode_access_token(credentials.credentials)
        user_id = uuid.UUID(payload["sub"])
    except (ValueError, KeyError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="登录已失效")

    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="用户不存在")
    return user


def resolve_account(account: str) -> tuple[str | None, str | None]:
    account = account.strip()
    if "@" in account:
        return None, account
    return account, None


def seed_admin(db: Session) -> None:
    """Create a seed admin only in development when the users table is empty."""
    if settings.app_env != "development":
        return
    if not settings.seed_admin_username or not settings.seed_admin_password:
        return
    if db.query(User).count() > 0:
        return

    admin = User(
        username=settings.seed_admin_username,
        nickname=settings.seed_admin_username,
        role="admin",
        is_paid=True,
        password_hash=hash_password(settings.seed_admin_password),
    )
    db.add(admin)
    db.commit()
