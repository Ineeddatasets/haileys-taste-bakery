"""Authentication (login and logout), JWT with username and password."""

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import User
from ..ratelimit import login_limiter
from ..schemas import LoginIn, RegisterIn, TokenOut, UserOut
from ..security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])


def _token_for(user: User) -> TokenOut:
    return TokenOut(access_token=create_access_token(user.id, user.role),
                    user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenOut)
def login(data: LoginIn, request: Request, db: Session = Depends(get_db)):
    email = data.email.lower()
    client = request.client.host if request.client else "unknown"
    login_limiter.check(email, client)
    user = db.scalar(select(User).where(User.email == email))
    # One message for both cases, so the form does not reveal which emails exist.
    if user is None or not verify_password(data.password, user.password_hash):
        login_limiter.failed(email, client)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "That email and password do not match.")
    login_limiter.succeeded(email)
    if not user.active:
        raise HTTPException(status.HTTP_403_FORBIDDEN,
                            "This account is suspended. Ask a manager to restore access.")
    return _token_for(user)


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
def register(data: RegisterIn, db: Session = Depends(get_db)):
    email = data.email.lower()
    if db.scalar(select(User.id).where(User.email == email)) is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "An account with that email already exists.")
    # Public sign-up only ever creates customers; staff are added by a manager.
    user = User(name=data.name, email=email, phone=data.phone,
                password_hash=hash_password(data.password), role="customer")
    db.add(user)
    db.commit()
    return _token_for(user)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(_: User = Depends(get_current_user)):
    """Tokens are stateless; the client discards its copy. The endpoint exists
    so a future token denylist has somewhere to live."""
    return None
