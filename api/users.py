"""
User Management Endpoint
Create and manage user profiles
"""
from flask import Flask, jsonify, Request
from api.auth_middleware import require_auth, require_admin_role
from api.firestore_models import FirestoreModels
from api.firebase_admin import get_firestore_client

app = Flask(__name__)

@require_auth
def handler(request: Request):
    """
    User management endpoint
    
    GET /api/users/me - Get current user profile
    POST /api/users - Create user profile (auto-register)
    PUT /api/users/:uid - Update user role (admin only)
    """
    db = get_firestore_client()
    models = FirestoreModels(db)
    
    if request.method == 'GET':
        return get_current_user(request, models)
    elif request.method == 'POST':
        return create_user(request, models)
    elif request.method == 'PUT':
        return update_user_role(request, models)
    else:
        return jsonify({'error': 'Method not allowed'}), 405

def get_current_user(request: Request, models: FirestoreModels):
    """Get current user profile"""
    try:
        uid = request.user_id
        user = models.get_user(uid)
        
        if not user:
            # Auto-create user profile
            user = models.create_user(
                uid=uid,
                email=request.user_email,
                role='viewer'
            )
        
        return jsonify({
            'status': 'success',
            'user': {
                'uid': uid,
                'email': request.user_email,
                'role': request.user_role,
                **user
            }
        }), 200
        
    except Exception as e:
        return jsonify({
            'error': 'Failed to fetch user',
            'message': str(e)
        }), 500

def create_user(request: Request, models: FirestoreModels):
    """Create user profile"""
    try:
        uid = request.user_id
        
        # Check if user already exists
        existing = models.get_user(uid)
        if existing:
            return jsonify({
                'status': 'success',
                'message': 'User already exists',
                'user': existing
            }), 200
        
        # Create new user
        user = models.create_user(
            uid=uid,
            email=request.user_email,
            role='viewer'
        )
        
        return jsonify({
            'status': 'success',
            'message': 'User created',
            'user': user
        }), 201
        
    except Exception as e:
        return jsonify({
            'error': 'Failed to create user',
            'message': str(e)
        }), 500

@require_admin_role
def update_user_role(request: Request, models: FirestoreModels):
    """Update user role (admin only)"""
    try:
        data = request.get_json()
        target_uid = data.get('uid')
        new_role = data.get('role')
        
        if not target_uid or not new_role:
            return jsonify({
                'error': 'Missing required fields',
                'required': ['uid', 'role']
            }), 400
        
        if new_role not in ['admin', 'viewer']:
            return jsonify({
                'error': 'Invalid role',
                'allowed': ['admin', 'viewer']
            }), 400
        
        models.update_user_role(target_uid, new_role)
        
        return jsonify({
            'status': 'success',
            'message': 'User role updated'
        }), 200
        
    except Exception as e:
        return jsonify({
            'error': 'Failed to update role',
            'message': str(e)
        }), 500
