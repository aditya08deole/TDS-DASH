"""
Authentication Middleware
Sets user context on requests for authorization checks
"""
from fastapi import Request, HTTPException, status
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response
import logging

logger = logging.getLogger(__name__)


class AuthMiddleware(BaseHTTPMiddleware):
    """
    Middleware to extract and validate user authentication
    For now, uses session-based auth (can be extended to JWT)
    """
    
    # Endpoints that don't require authentication
    PUBLIC_PATHS = [
        "/docs",
        "/redoc",
        "/openapi.json",
        "/api/v1/login",
        "/api/v1/auth",
    ]
    
    # Endpoints that allow viewing without modification
    READ_ONLY_PATHS = [
        "/api/v1/settings",  # GET is allowed for all
        "/api/v1/recipients",  # GET is allowed for all
    ]
    
    async def dispatch(self, request: Request, call_next):
        # Skip auth for public paths
        if any(request.url.path.startswith(path) for path in self.PUBLIC_PATHS):
            return await call_next(request)
        
        # For demo purposes, we'll use a simple header-based auth
        # In production, this would validate JWT tokens or session cookies
        
        # Extract user from headers (frontend sends these)
        username = request.headers.get("X-User-Name")
        role = request.headers.get("X-User-Role")
        
        # For development: If no headers, allow through (will be caught by decorators)
        # In production: Reject immediately
        if username and role:
            # Set user context on request
            request.state.user = {
                "username": username,
                "role": role
            }
            logger.debug(f"User context set: {username} ({role})")
        else:
            # No auth info - set anonymous user
            request.state.user = None
        
        # Continue to endpoint
        response = await call_next(request)
        return response


def get_current_user(request: Request) -> dict:
    """
    Dependency to get current user from request state
    Usage: user = Depends(get_current_user)
    """
    user = getattr(request.state, 'user', None)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required"
        )
    return user


def get_current_admin_user(request: Request) -> dict:
    """
    Dependency to require admin user
    Usage: user = Depends(get_current_admin_user)
    """
    user = get_current_user(request)
    if user.get('role') != 'admin':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )
    return user
