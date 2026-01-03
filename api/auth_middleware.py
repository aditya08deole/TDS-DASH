"""
Firebase Authentication Middleware for Serverless Functions
Validates Firebase ID tokens and extracts user context
"""
from functools import wraps
from flask import Request, jsonify
from typing import Callable, Any
from api.firebase_admin import verify_firebase_token, get_user_role, require_admin

def extract_token_from_header(request: Request) -> str:
    """
    Extract Firebase ID token from Authorization header
    
    Expected format: "Bearer <token>"
    """
    auth_header = request.headers.get('Authorization', '')
    
    if not auth_header.startswith('Bearer '):
        raise ValueError("Missing or invalid Authorization header")
    
    return auth_header.replace('Bearer ', '', 1).strip()

def require_auth(func: Callable) -> Callable:
    """
    Decorator to require Firebase authentication
    
    Usage:
        @require_auth
        def handler(request):
            uid = request.user_id
            role = request.user_role
            return {"message": f"Hello {uid}"}
    """
    @wraps(func)
    def wrapper(request: Request, *args, **kwargs) -> Any:
        try:
            # Extract and verify token
            id_token = extract_token_from_header(request)
            decoded_token = verify_firebase_token(id_token)
            
            # Attach user context to request
            request.user_id = decoded_token['uid']
            request.user_email = decoded_token.get('email')
            request.user_role = get_user_role(decoded_token['uid'])
            
            # Call original function
            return func(request, *args, **kwargs)
            
        except ValueError as e:
            return jsonify({
                'error': 'Authentication failed',
                'message': str(e)
            }), 401
        except Exception as e:
            return jsonify({
                'error': 'Internal server error',
                'message': 'Authentication processing failed'
            }), 500
    
    return wrapper

def require_admin_role(func: Callable) -> Callable:
    """
    Decorator to require admin role
    
    Must be used with @require_auth
    
    Usage:
        @require_auth
        @require_admin_role
        def admin_handler(request):
            return {"message": "Admin access granted"}
    """
    @wraps(func)
    def wrapper(request: Request, *args, **kwargs) -> Any:
        try:
            # Check if user context exists
            if not hasattr(request, 'user_id'):
                return jsonify({
                    'error': 'Unauthorized',
                    'message': 'Authentication required'
                }), 401
            
            # Verify admin role
            require_admin(request.user_id)
            
            # Call original function
            return func(request, *args, **kwargs)
            
        except PermissionError as e:
            return jsonify({
                'error': 'Forbidden',
                'message': str(e)
            }), 403
        except Exception as e:
            return jsonify({
                'error': 'Internal server error',
                'message': 'Authorization processing failed'
            }), 500
    
    return wrapper

def optional_auth(func: Callable) -> Callable:
    """
    Decorator for optional authentication
    
    If token present, validates and attaches user context
    If token missing, continues without authentication
    
    Usage:
        @optional_auth
        def public_handler(request):
            if hasattr(request, 'user_id'):
                return {"message": f"Hello {request.user_id}"}
            return {"message": "Hello anonymous"}
    """
    @wraps(func)
    def wrapper(request: Request, *args, **kwargs) -> Any:
        try:
            # Try to extract token
            id_token = extract_token_from_header(request)
            decoded_token = verify_firebase_token(id_token)
            
            # Attach user context
            request.user_id = decoded_token['uid']
            request.user_email = decoded_token.get('email')
            request.user_role = get_user_role(decoded_token['uid'])
            
        except (ValueError, KeyError):
            # No valid token - continue without auth
            pass
        except Exception:
            # Other errors - log but continue
            pass
        
        return func(request, *args, **kwargs)
    
    return wrapper
