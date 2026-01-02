"""
Role-Based Access Control (RBAC) System
Enterprise-grade authorization middleware for FastAPI
"""
from enum import Enum
from functools import wraps
from typing import List, Callable, Optional
from fastapi import HTTPException, Request, status
import logging
from datetime import datetime

logger = logging.getLogger(__name__)


class Role(str, Enum):
    """User roles in the system"""
    ADMIN = "admin"
    VIEWER = "viewer"


class Permission(str, Enum):
    """Granular permissions"""
    VIEW_DASHBOARD = "view_dashboard"
    VIEW_ALERTS = "view_alerts"
    VIEW_HISTORY = "view_history"
    CONFIGURE_SETTINGS = "configure_settings"
    MANAGE_RECIPIENTS = "manage_recipients"
    MANAGE_DEVICES = "manage_devices"
    MANAGE_USERS = "manage_users"
    MODIFY_THRESHOLDS = "modify_thresholds"
    EXPORT_DATA = "export_data"


# Role-Permission Mapping
ROLE_PERMISSIONS = {
    Role.ADMIN: [
        Permission.VIEW_DASHBOARD,
        Permission.VIEW_ALERTS,
        Permission.VIEW_HISTORY,
        Permission.CONFIGURE_SETTINGS,
        Permission.MANAGE_RECIPIENTS,
        Permission.MANAGE_DEVICES,
        Permission.MANAGE_USERS,
        Permission.MODIFY_THRESHOLDS,
        Permission.EXPORT_DATA,
    ],
    Role.VIEWER: [
        Permission.VIEW_DASHBOARD,
        Permission.VIEW_ALERTS,
        Permission.VIEW_HISTORY,
    ],
}


def get_user_permissions(role: str) -> List[Permission]:
    """Get all permissions for a given role"""
    try:
        user_role = Role(role)
        return ROLE_PERMISSIONS.get(user_role, [])
    except ValueError:
        return []


def has_permission(user_role: str, required_permission: Permission) -> bool:
    """Check if a role has a specific permission"""
    user_permissions = get_user_permissions(user_role)
    return required_permission in user_permissions


def log_access_attempt(
    username: str,
    role: str,
    endpoint: str,
    method: str,
    success: bool,
    reason: Optional[str] = None
):
    """Log access attempts for audit trail"""
    log_entry = {
        "timestamp": datetime.utcnow().isoformat(),
        "username": username,
        "role": role,
        "endpoint": endpoint,
        "method": method,
        "success": success,
        "reason": reason,
    }
    
    if success:
        logger.info(f"[ACCESS GRANTED] {log_entry}")
    else:
        logger.warning(f"[ACCESS DENIED] {log_entry}")


def require_permission(required_permission: Permission):
    """
    Decorator to enforce permission-based access control on endpoints
    
    Usage:
        @router.post("/settings")
        @require_permission(Permission.CONFIGURE_SETTINGS)
        async def update_settings(request: Request):
            ...
    """
    def decorator(func: Callable):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # Extract request from args/kwargs
            request: Optional[Request] = None
            for arg in args:
                if isinstance(arg, Request):
                    request = arg
                    break
            
            if request is None:
                request = kwargs.get('request')
            
            if request is None:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Request object not found"
                )
            
            # Get user from request state (set by auth middleware)
            user = getattr(request.state, 'user', None)
            
            if not user:
                log_access_attempt(
                    username="anonymous",
                    role="none",
                    endpoint=request.url.path,
                    method=request.method,
                    success=False,
                    reason="No authentication"
                )
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Authentication required"
                )
            
            # Check permission
            user_role = user.get('role', '')
            if not has_permission(user_role, required_permission):
                log_access_attempt(
                    username=user.get('username', 'unknown'),
                    role=user_role,
                    endpoint=request.url.path,
                    method=request.method,
                    success=False,
                    reason=f"Missing permission: {required_permission.value}"
                )
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Insufficient permissions. Required: {required_permission.value}"
                )
            
            # Log successful access
            log_access_attempt(
                username=user.get('username', 'unknown'),
                role=user_role,
                endpoint=request.url.path,
                method=request.method,
                success=True
            )
            
            # Execute the endpoint
            return await func(*args, **kwargs)
        
        return wrapper
    return decorator


def require_role(required_role: Role):
    """
    Decorator to enforce role-based access control on endpoints
    
    Usage:
        @router.post("/admin/users")
        @require_role(Role.ADMIN)
        async def create_user(request: Request):
            ...
    """
    def decorator(func: Callable):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # Extract request
            request: Optional[Request] = None
            for arg in args:
                if isinstance(arg, Request):
                    request = arg
                    break
            
            if request is None:
                request = kwargs.get('request')
            
            if request is None:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Request object not found"
                )
            
            # Get user from request state
            user = getattr(request.state, 'user', None)
            
            if not user:
                log_access_attempt(
                    username="anonymous",
                    role="none",
                    endpoint=request.url.path,
                    method=request.method,
                    success=False,
                    reason="No authentication"
                )
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Authentication required"
                )
            
            # Check role
            user_role = user.get('role', '')
            if user_role != required_role.value:
                log_access_attempt(
                    username=user.get('username', 'unknown'),
                    role=user_role,
                    endpoint=request.url.path,
                    method=request.method,
                    success=False,
                    reason=f"Required role: {required_role.value}, got: {user_role}"
                )
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Admin access required"
                )
            
            # Log successful access
            log_access_attempt(
                username=user.get('username', 'unknown'),
                role=user_role,
                endpoint=request.url.path,
                method=request.method,
                success=True
            )
            
            return await func(*args, **kwargs)
        
        return wrapper
    return decorator
