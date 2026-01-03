"""
Alert History Endpoint
Get alert logs and history
"""
from flask import Flask, jsonify, Request
from api.auth_middleware import require_auth
from api.firestore_models import FirestoreModels
from api.firebase_admin import get_firestore_client

app = Flask(__name__)

@require_auth
def handler(request: Request):
    """
    Get alert history
    
    Query params:
        - device_id: Filter by device (optional)
        - limit: Number of results (default: 50, max: 500)
    """
    try:
        device_id = request.args.get('device_id')
        limit = min(int(request.args.get('limit', 50)), 500)
        
        db = get_firestore_client()
        models = FirestoreModels(db)
        
        history = models.get_alert_history(device_id, limit)
        
        return jsonify({
            'status': 'success',
            'count': len(history),
            'alerts': history
        }), 200
        
    except Exception as e:
        return jsonify({
            'error': 'Failed to fetch alert history',
            'message': str(e)
        }), 500
