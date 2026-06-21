from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth_utils import (
    create_access_token,
    create_refresh_token,
    decode_refresh_token,
    hash_password,
    verify_password,
)
from app.database import get_db
from app.deps import get_current_user, resolve_account
from app.models import User
from app.schemas import (
    AuthResponse,
    LoginRequest,
    ProfileUpdate,
    RefreshRequest,
    RegisterRequest,
    UserOut,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse)
def register(body: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == body.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="该邮箱已注册")

    user = User(
        email=body.email,
        nickname=body.nickname or body.email.split("@")[0],
        password_hash=hash_password(body.password),
        role="user",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(str(user.id), user.role)
    refresh = create_refresh_token(str(user.id), user.role)
    return AuthResponse(token=token, refresh_token=refresh, user=UserOut.model_validate(user))


@router.post("/login", response_model=AuthResponse)
def login(body: LoginRequest, db: Session = Depends(get_db)):
    username, email = resolve_account(body.account)
    query = db.query(User)
    if username:
        user = query.filter(User.username == username).first()
    else:
        user = query.filter(User.email == email).first()

    if not user or not user.password_hash or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="账号或密码错误")

    token = create_access_token(str(user.id), user.role)
    refresh = create_refresh_token(str(user.id), user.role)
    return AuthResponse(token=token, refresh_token=refresh, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return UserOut.model_validate(user)


@router.patch("/profile", response_model=UserOut)
def update_profile(
    body: ProfileUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if body.nickname is not None:
        user.nickname = body.nickname.strip() or None
    if body.birthday is not None:
        user.birthday = body.birthday
    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.post("/refresh", response_model=AuthResponse)
def refresh_tokens(body: RefreshRequest, db: Session = Depends(get_db)):
    try:
        payload = decode_refresh_token(body.refresh_token)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail="刷新令牌无效或已过期") from exc

    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="刷新令牌无效")

    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=401, detail="用户不存在")

    token = create_access_token(str(user.id), user.role)
    refresh = create_refresh_token(str(user.id), user.role)
    return AuthResponse(token=token, refresh_token=refresh, user=UserOut.model_validate(user))


@router.post("/logout", status_code=204)
def logout():
    """Client clears tokens locally; endpoint for explicit sign-out flows."""
    return None
