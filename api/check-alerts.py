"""
Check Alerts Endpoint
Fetch ThingSpeak data and evaluate thresholds
"""
import asyncio
from flask import Flask, jsonify, Request
from api.auth_middleware import require_auth
from api.services.thingspeak import fetch_latest_data
from api.services.alert_engine_serverless import ServerlessAlertEngine

app = Flask(__name__)

@require_auth
def handler(request: Request):
    """
    Check current sensor values against thresholds
    
    Requires Firebase authentication
    """
    try:
        # Get device ID from query params (default to ThingSpeak channel)
        device_id = request.args.get('device_id', 'default')
        
        # Run async operations
        result = asyncio.run(check_and_alert(device_id))
        
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({
            'error': 'Alert check failed',
            'message': str(e)
        }), 500

async def check_and_alert(device_id: str):
    """Async function to fetch data and check alerts"""
    
    # Fetch latest data from ThingSpeak
    data = await fetch_latest_data()
    
    if not data:
        return {
            'status': 'error',
            'message': 'No data available from ThingSpeak'
        }
    
    # Initialize alert engine
    engine = ServerlessAlertEngine()
    
    # Evaluate and trigger alerts if needed
    result = await engine.evaluate_and_alert(
        device_id=device_id,
        tds=data['tds'],
        temp=data['temperature'],
        voltage=data['voltage']
    )
    
    return result
