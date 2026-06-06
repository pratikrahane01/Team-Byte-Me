import os
import re
import hashlib
import secrets
import uuid
from typing import Optional

from fastapi import APIRouter, HTTPException, Header
from pydantic import BaseModel
from database import get_db

router = APIRouter(prefix="/api/auth", tags=["Auth"])

# ── Password hashing ───────────────────────────────────────
def _hash_password(password: str) -> str:
    return hashlib.pbkdf2_hmac(
        'sha256', password.encode('utf-8'), b'buildix_pw_salt_2025', 100_000
    ).hex()

# ── Validation helpers ─────────────────────────────────────
def _valid_email(email: str) -> bool:
    return bool(re.match(r'^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$', email))

def _check_password(pw: str) -> Optional[str]:
    if len(pw) < 8:
        return "Password must be at least 8 characters long"
    return None

# ── Session dependency ─────────────────────────────────────
def get_current_user(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid token")
    token = authorization.split(" ")[1]
    conn  = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT u.id, u.email, u.name FROM users u JOIN sessions s ON u.id = s.user_id WHERE s.token = ?",
        (token,)
    )
    user = cursor.fetchone()
    conn.close()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    return {"id": user["id"], "email": user["email"], "name": user["name"]}

# ── Models ─────────────────────────────────────────────────
class SignupRequest(BaseModel):
    name: str
    email: str
    password: str
    confirm_password: str

class LoginRequest(BaseModel):
    email: str
    password: str

# ═══════════════════════════════════════════════════════════
# POST /api/auth/signup
# ═══════════════════════════════════════════════════════════
@router.post("/signup")
async def signup(req: SignupRequest):
    name  = req.name.strip()
    email = req.email.lower().strip()

    if not name:
        raise HTTPException(status_code=400, detail="Full name is required")
    if not _valid_email(email):
        raise HTTPException(status_code=400, detail="Invalid email address format")
    if req.password != req.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match")
    pw_error = _check_password(req.password)
    if pw_error:
        raise HTTPException(status_code=400, detail=pw_error)

    conn   = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute("SELECT id FROM users WHERE email = ?", (email,))
        if cursor.fetchone():
            raise HTTPException(
                status_code=400,
                detail="An account with this email already exists. Please sign in."
            )

        user_id = str(uuid.uuid4())
        pw_hash = _hash_password(req.password)
        cursor.execute(
            "INSERT INTO users (id, email, password_hash, name, is_verified) VALUES (?, ?, ?, ?, 1)",
            (user_id, email, pw_hash, name)
        )

        token = secrets.token_hex(32)
        cursor.execute(
            "INSERT INTO sessions (token, user_id) VALUES (?, ?)",
            (token, user_id)
        )
        conn.commit()
        return {"token": token, "user": {"id": user_id, "email": email, "name": name}}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        conn.close()

# ═══════════════════════════════════════════════════════════
# POST /api/auth/login
# ═══════════════════════════════════════════════════════════
@router.post("/login")
async def login(req: LoginRequest):
    email = req.email.lower().strip()

    conn   = get_db()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "SELECT id, email, password_hash, name FROM users WHERE email = ?",
            (email,)
        )
        user = cursor.fetchone()

        if not user or user["password_hash"] != _hash_password(req.password):
            raise HTTPException(status_code=401, detail="Invalid email or password")

        token = secrets.token_hex(32)
        cursor.execute("INSERT INTO sessions (token, user_id) VALUES (?, ?)", (token, user["id"]))
        conn.commit()
        return {"token": token, "user": {"id": user["id"], "email": user["email"], "name": user["name"]}}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        conn.close()
