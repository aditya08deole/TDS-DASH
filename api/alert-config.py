"""
Alert Configuration Endpoint
Get and update alert thresholds and settings
"""
from flask import Flask, jsonify, Request
from api.auth_middleware import require_auth, require_admin_role
from api.firestore_models import FirestoreModels
from api.firebase_admin import get_firestore_client

app = Flask(__name__)

@require_auth
def handler(request: Request):
    """
    Get or update alert configuration
    
    GET: Returns current config (any authenticated user)
    POST: Updates config (admin only)
    """
    db = get_firestore_client()
    models = FirestoreModels(db)
    
    if request.method == 'GET':
        return get_config(models)
    elif request.method == 'POST':
        return update_config(request, models)
    else:
        return jsonify({'error': 'Method not allowed'}), 405

def get_config(models: FirestoreModels):
    """Get current alert configuration"""
    try:
        config = models.get_alert_config()
        return jsonify({
            'status': 'success',
            'config': config
        }), 200
    except Exception as e:
        return jsonify({
            'error': 'Failed to fetch config',
            'message': str(e)
        }), 500

@require_admin_role
def update_config(request: Request, models: FirestoreModels):
    """Update alert configuration (admin only)"""
    try:
        data = request.get_json()
        
        # Validate required fields
        valid_fields = [
            'tds_threshold',
            'temp_threshold',
            'voltage_threshold',
            'cooldown_minutes',
            'telegram_enabled',
            'email_enabled'
        ]
        
        update_data = {k: v for k, v in data.items() if k in valid_fields}
        
        if not update_data:
            return jsonify({
                'error': 'No valid fields to update'
            }), 400
        
        # Update in Firestore
        models.update_alert_config(update_data)
        
        # Return updated config
        config = models.get_alert_config()
        
        return jsonify({
            'status': 'success',
            'message': 'Configuration updated',
            'config': config
        }), 200
        
    except Exception as e:
        return jsonify({
            'error': 'Failed to update config',
            'message': str(e)
        }), 500
