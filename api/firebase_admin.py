"""
Firebase Admin SDK Integration
Central initialization for all serverless functions
"""
import os
import json
import firebase_admin
from firebase_admin import credentials, auth, firestore
from typing import Optional

# Global Firebase instances
_app: Optional[firebase_admin.App] = None
_db: Optional[firestore.Client] = None

def initialize_firebase():
    """Initialize Firebase Admin SDK (idempotent)"""
    global _app, _db
    
    if _app is not None:
        return _app
    
    # Load service account credentials from environment
    creds_json = os.getenv("FIREBASE_SERVICE_ACCOUNT_KEY")
    
    if not creds_json:
        raise ValueError("FIREBASE_SERVICE_ACCOUNT_KEY environment variable not set")
    
    try:
        creds_dict = json.loads(creds_json)
        cred = credentials.Certificate(creds_dict)
        _app = firebase_admin.initialize_app(cred)
        _db = firestore.client()
        
        return _app
    except json.JSONDecodeError as e:
        raise ValueError(f"Invalid JSON in FIREBASE_SERVICE_ACCOUNT_KEY: {e}")
    except Exception as e:
        raise ValueError(f"Failed to initialize Firebase: {e}")

def get_firestore_client() -> firestore.Client:
    """Get Firestore client instance"""
    global _db
    
    if _db is None:
        initialize_firebase()
    
    return _db

def verify_firebase_token(id_token: str) -> dict:
    """
    Verify Firebase ID token from client
    
    Args:
        id_token: Firebase ID token from Authorization header
        
    Returns:
        dict: Decoded token with user info
        
    Raises:
        ValueError: If token is invalid
    """
    if _app is None:
        initialize_firebase()
    
    try:
        decoded_token = auth.verify_id_token(id_token)
        return decoded_token
    except auth.InvalidIdTokenError:
        raise ValueError("Invalid Firebase ID token")
    except auth.ExpiredIdTokenError:
        raise ValueError("Firebase ID token has expired")
    except Exception as e:
        raise ValueError(f"Token verification failed: {e}")

def get_user_role(uid: str) -> str:
    """
    Get user role from Firestore
    
    Args:
        uid: Firebase user ID
        
    Returns:
        str: User role ('admin' or 'viewer')
    """
    db = get_firestore_client()
    user_doc = db.collection('users').document(uid).get()
    
    if not user_doc.exists:
        # Default to viewer if user not found
        return 'viewer'
    
    user_data = user_doc.to_dict()
    return user_data.get('role', 'viewer')

def require_admin(uid: str):
    """
    Check if user has admin role
    
    Raises:
        PermissionError: If user is not admin
    """
    role = get_user_role(uid)
    if role != 'admin':
        raise PermissionError("Admin access required")
