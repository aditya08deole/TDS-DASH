"""
Authentication API - Secure JWT-based authentication with audit logging
Provides login, logout, session validation, and token refresh endpoints
"""

from fastapi import APIRouter, HTTPException, status, Request, Depends
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime, timedelta
import jwt
import secrets
import hashlib
import json
from pathlib import Path

router = APIRouter(prefix="/auth", tags=["authentication"])

# Security configuration
SECRET_KEY = secrets.token_urlsafe(32)  # Generate on startup for session security
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 480  # 8 hours for professional use
REFRESH_TOKEN_EXPIRE_DAYS = 7

# Audit log configuration
AUDIT_LOG_PATH = Path("data/auth_audit.jsonl")
AUDIT_LOG_PATH.parent.mkdir(parents=True, exist_ok=True)

# User database (production would use secure database with hashed passwords)
USERS_DB = {
    "Aditya.Evaratech": {
        "password_hash": hashlib.sha256("Aditya@08".encode()).hexdigest(),
        "role": "admin",
        "full_name": "Aditya Deole",
        "email": "aditya@evaratech.com",
        "permissions": [
            "view_dashboard",
            "manage_devices",
            "manage_recipients",
            "configure_settings",
            "view_history",
            "manage_users"
        ]
    },
    "viewer": {
        "password_hash": hashlib.sha256("viewer123".encode()).hexdigest(),
        "role": "viewer",
        "full_name": "Guest Viewer",
        "email": "viewer@example.com",
        "permissions": [
            "view_dashboard",
            "view_history"
        ]
    }
}

# Active sessions tracking (in-memory, production would use Redis)
active_sessions = {}


# ============================================================================
# Request/Response Models
# ============================================================================

class LoginRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=100)
    password: str = Field(..., min_length=1, max_length=100)


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: dict


class RefreshRequest(BaseModel):
    refresh_token: str


class SessionResponse(BaseModel):
    valid: bool
    user: Optional[dict] = None
    expires_at: Optional[str] = None


# ============================================================================
# Audit Logging
# ============================================================================

def log_auth_event(
    event_type: str,
    username: str,
    success: bool,
    ip_address: str,
    user_agent: str,
    reason: Optional[str] = None
):
    """Log authentication events for security audit"""
    log_entry = {
        "timestamp": datetime.utcnow().isoformat(),
        "event_type": event_type,
        "username": username,
        "success": success,
        "ip_address": ip_address,
        "user_agent": user_agent,
        "reason": reason
    }
    
    try:
        with open(AUDIT_LOG_PATH, "a") as f:
            f.write(json.dumps(log_entry) + "\n")
    except Exception as e:
        print(f"Failed to write audit log: {e}")


# ============================================================================
# Token Management
# ============================================================================

def create_access_token(username: str, user_data: dict) -> dict:
    """Create JWT access token with user claims"""
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode = {
        "sub": username,
        "role": user_data["role"],
        "full_name": user_data["full_name"],
        "email": user_data["email"],
        "permissions": user_data["permissions"],
        "exp": expire,
        "iat": datetime.utcnow(),
        "type": "access"
    }
    
    access_token = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    
    return {
        "token": access_token,
        "expires_at": expire.isoformat()
    }


def create_refresh_token(username: str) -> dict:
    """Create long-lived refresh token"""
    expire = datetime.utcnow() + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    session_id = secrets.token_urlsafe(32)
    
    to_encode = {
        "sub": username,
        "session_id": session_id,
        "exp": expire,
        "iat": datetime.utcnow(),
        "type": "refresh"
    }
    
    refresh_token = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    
    # Store session
    active_sessions[session_id] = {
        "username": username,
        "created_at": datetime.utcnow().isoformat(),
        "expires_at": expire.isoformat()
    }
    
    return {
        "token": refresh_token,
        "session_id": session_id,
        "expires_at": expire.isoformat()
    }


def verify_token(token: str) -> dict:
    """Verify and decode JWT token"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired"
        )
    except jwt.JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token"
        )


# ============================================================================
# Authentication Endpoints
# ============================================================================

@router.post("/login", response_model=TokenResponse)
async def login(credentials: LoginRequest, request: Request):
    """
    Authenticate user and issue JWT tokens
    Returns access token for API calls and refresh token for session renewal
    """
    username = credentials.username
    password = credentials.password
    
    # Get client information for audit
    client_ip = request.client.host if request.client else "unknown"
    user_agent = request.headers.get("user-agent", "unknown")
    
    # Verify user exists
    if username not in USERS_DB:
        log_auth_event(
            event_type="login_failed",
            username=username,
            success=False,
            ip_address=client_ip,
            user_agent=user_agent,
            reason="user_not_found"
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )
    
    user_data = USERS_DB[username]
    password_hash = hashlib.sha256(password.encode()).hexdigest()
    
    # Verify password
    if password_hash != user_data["password_hash"]:
        log_auth_event(
            event_type="login_failed",
            username=username,
            success=False,
            ip_address=client_ip,
            user_agent=user_agent,
            reason="invalid_password"
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password"
        )
    
    # Create tokens
    access = create_access_token(username, user_data)
    refresh = create_refresh_token(username)
    
    # Log successful authentication
    log_auth_event(
        event_type="login_success",
        username=username,
        success=True,
        ip_address=client_ip,
        user_agent=user_agent,
        reason=None
    )
    
    return TokenResponse(
        access_token=access["token"],
        refresh_token=refresh["token"],
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user={
            "username": username,
            "role": user_data["role"],
            "full_name": user_data["full_name"],
            "email": user_data["email"],
            "permissions": user_data["permissions"]
        }
    )


@router.post("/refresh")
async def refresh_token(refresh_request: RefreshRequest, request: Request):
    """
    Refresh access token using valid refresh token
    Extends session without requiring re-authentication
    """
    try:
        payload = verify_token(refresh_request.refresh_token)
        
        if payload.get("type") != "refresh":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token type"
            )
        
        username = payload.get("sub")
        session_id = payload.get("session_id")
        
        # Verify session is still active
        if session_id not in active_sessions:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session has been terminated"
            )
        
        # Verify user still exists
        if username not in USERS_DB:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User no longer exists"
            )
        
        user_data = USERS_DB[username]
        
        # Create new access token
        access = create_access_token(username, user_data)
        
        # Log refresh
        client_ip = request.client.host if request.client else "unknown"
        user_agent = request.headers.get("user-agent", "unknown")
        log_auth_event(
            event_type="token_refresh",
            username=username,
            success=True,
            ip_address=client_ip,
            user_agent=user_agent,
            reason=None
        )
        
        return {
            "access_token": access["token"],
            "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
            "expires_at": access["expires_at"]
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Token refresh failed: {str(e)}"
        )


@router.post("/logout")
async def logout(refresh_request: RefreshRequest, request: Request):
    """
    Terminate session and invalidate refresh token
    Ensures secure logout and session cleanup
    """
    try:
        payload = verify_token(refresh_request.refresh_token)
        username = payload.get("sub")
        session_id = payload.get("session_id")
        
        # Remove session
        if session_id in active_sessions:
            del active_sessions[session_id]
        
        # Log logout
        client_ip = request.client.host if request.client else "unknown"
        user_agent = request.headers.get("user-agent", "unknown")
        log_auth_event(
            event_type="logout",
            username=username,
            success=True,
            ip_address=client_ip,
            user_agent=user_agent,
            reason=None
        )
        
        return {"message": "Logged out successfully"}
        
    except Exception as e:
        # Even if token is invalid, confirm logout
        return {"message": "Logged out successfully"}


@router.get("/session", response_model=SessionResponse)
async def validate_session(request: Request):
    """
    Validate current session and return user information
    Used for session persistence and validity checks
    """
    auth_header = request.headers.get("authorization")
    
    if not auth_header or not auth_header.startswith("Bearer "):
        return SessionResponse(valid=False)
    
    token = auth_header.replace("Bearer ", "")
    
    try:
        payload = verify_token(token)
        
        if payload.get("type") != "access":
            return SessionResponse(valid=False)
        
        username = payload.get("sub")
        
        # Verify user still exists
        if username not in USERS_DB:
            return SessionResponse(valid=False)
        
        user_data = USERS_DB[username]
        
        return SessionResponse(
            valid=True,
            user={
                "username": username,
                "role": user_data["role"],
                "full_name": user_data["full_name"],
                "email": user_data["email"],
                "permissions": user_data["permissions"]
            },
            expires_at=datetime.fromtimestamp(payload["exp"]).isoformat()
        )
        
    except:
        return SessionResponse(valid=False)


@router.get("/audit")
async def get_audit_logs(
    request: Request,
    limit: int = 100
):
    """
    Retrieve authentication audit logs (admin only)
    Provides security monitoring and compliance tracking
    """
    # Verify admin access
    auth_header = request.headers.get("authorization")
    if not auth_header:
        raise HTTPException(status_code=401, detail="Authentication required")
    
    token = auth_header.replace("Bearer ", "")
    payload = verify_token(token)
    
    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Read audit logs
    try:
        logs = []
        if AUDIT_LOG_PATH.exists():
            with open(AUDIT_LOG_PATH, "r") as f:
                for line in f:
                    try:
                        logs.append(json.loads(line))
                    except:
                        pass
        
        # Return most recent logs
        return {
            "total": len(logs),
            "logs": logs[-limit:][::-1]  # Most recent first
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read audit logs: {str(e)}")
