"""
Recipients Management Endpoint
Manage alert recipients
"""
from flask import Flask, jsonify, Request
from api.auth_middleware import require_auth, require_admin_role
from api.firestore_models import FirestoreModels
from api.firebase_admin import get_firestore_client

app = Flask(__name__)

@require_auth
def handler(request: Request):
    """
    Manage alert recipients
    
    GET: List all recipients (any authenticated user)
    POST: Add new recipient (admin only)
    DELETE: Deactivate recipient (admin only)
    """
    db = get_firestore_client()
    models = FirestoreModels(db)
    
    if request.method == 'GET':
        return list_recipients(models)
    elif request.method == 'POST':
        return add_recipient(request, models)
    elif request.method == 'DELETE':
        return deactivate_recipient(request, models)
    else:
        return jsonify({'error': 'Method not allowed'}), 405

def list_recipients(models: FirestoreModels):
    """List all active recipients"""
    try:
        recipients = models.get_active_recipients()
        return jsonify({
            'status': 'success',
            'count': len(recipients),
            'recipients': recipients
        }), 200
    except Exception as e:
        return jsonify({
            'error': 'Failed to fetch recipients',
            'message': str(e)
        }), 500

@require_admin_role
def add_recipient(request: Request, models: FirestoreModels):
    """Add new recipient (admin only)"""
    try:
        data = request.get_json()
        
        telegram_chat_id = data.get('telegram_chat_id')
        name = data.get('name')
        role = data.get('role', 'viewer')
        
        if not telegram_chat_id or not name:
            return jsonify({
                'error': 'Missing required fields',
                'required': ['telegram_chat_id', 'name']
            }), 400
        
        recipient_id = models.add_recipient(telegram_chat_id, name, role)
        
        return jsonify({
            'status': 'success',
            'message': 'Recipient added',
            'recipient_id': recipient_id
        }), 201
        
    except Exception as e:
        return jsonify({
            'error': 'Failed to add recipient',
            'message': str(e)
        }), 500

@require_admin_role
def deactivate_recipient(request: Request, models: FirestoreModels):
    """Deactivate recipient (admin only)"""
    try:
        data = request.get_json()
        recipient_id = data.get('recipient_id')
        
        if not recipient_id:
            return jsonify({
                'error': 'Missing recipient_id'
            }), 400
        
        models.deactivate_recipient(recipient_id)
        
        return jsonify({
            'status': 'success',
            'message': 'Recipient deactivated'
        }), 200
        
    except Exception as e:
        return jsonify({
            'error': 'Failed to deactivate recipient',
            'message': str(e)
        }), 500
