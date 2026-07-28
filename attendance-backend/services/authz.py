import os
from datetime import datetime, timedelta, timezone
from typing import Iterable

from dotenv import load_dotenv
from fastapi import Header, HTTPException, status
from jose import JWTError, jwt

from database import supabase

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY", "")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 120


def create_access_token(*, roll_no: str, role: str, dauth_id: str | None = None) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": roll_no,
        "role": role,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)).timestamp()),
    }
    if dauth_id:
        payload["dauth_id"] = dauth_id
    return jwt.encode(payload, SECRET_KEY, algorithm=JWT_ALGORITHM)


def get_current_user(authorization: str | None = Header(default=None)) -> dict:
    if not SECRET_KEY:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Auth is not configured")

    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")

    token = authorization.split(" ", 1)[1].strip()
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[JWT_ALGORITHM])
    except JWTError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token") from exc

    roll_no = payload.get("sub")
    if not roll_no:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    user = supabase.table("users").select("id, roll_no, role, section, dauth_id").eq("roll_no", roll_no).execute()
    if not user.data:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    current_user = user.data[0]
    token_dauth_id = payload.get("dauth_id")
    if token_dauth_id and current_user.get("dauth_id") and token_dauth_id != current_user.get("dauth_id"):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    return current_user


def ensure_role(current_user: dict, allowed_roles: Iterable[str]) -> None:
    if current_user.get("role") not in set(allowed_roles):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")


def ensure_section_access(current_user: dict, section: str) -> None:
    if current_user.get("role") == "admin":
        return

    if current_user.get("section") != section:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")


def resolve_accessible_user(target_roll_no: str, current_user: dict, allow_section_scope: bool = False) -> dict:
    target_user = supabase.table("users").select("id, roll_no, role, section").eq("roll_no", target_roll_no).execute()
    if not target_user.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    target = target_user.data[0]
    if current_user.get("role") == "admin":
        return target

    if current_user.get("roll_no") == target_roll_no:
        return target

    if allow_section_scope and current_user.get("role") in {"cr", "faculty"} and current_user.get("section") == target.get("section"):
        return target

    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
