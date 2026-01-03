"""
Sensor Data Endpoint
Fetch latest or historical sensor readings
"""
import asyncio
from flask import Flask, jsonify, Request
from api.auth_middleware import optional_auth
from api.services.thingspeak import fetch_latest_data, fetch_feed_data
from api.firestore_models import FirestoreModels
from api.firebase_admin import get_firestore_client

app = Flask(__name__)

@optional_auth
def handler(request: Request):
    """
    Get sensor data
    
    Query params:
        - source: 'thingspeak' or 'firestore' (default: thingspeak)
        - range: 'latest' or 'historical' (default: latest)
        - hours: Hours of historical data (default: 24)
        - results: Number of results for ThingSpeak (default: 100)
    """
    try:
        source = request.args.get('source', 'thingspeak')
        range_type = request.args.get('range', 'latest')
        hours = int(request.args.get('hours', 24))
        results = int(request.args.get('results', 100))
        
        if source == 'thingspeak':
            data = asyncio.run(get_thingspeak_data(range_type, results))
        else:
            data = get_firestore_data(range_type, hours)
        
        return jsonify({
            'status': 'success',
            'source': source,
            'data': data
        }), 200
        
    except Exception as e:
        return jsonify({
            'error': 'Data fetch failed',
            'message': str(e)
        }), 500

async def get_thingspeak_data(range_type: str, results: int):
    """Fetch data from ThingSpeak"""
    if range_type == 'latest':
        return await fetch_latest_data()
    else:
        return await fetch_feed_data(results)

def get_firestore_data(range_type: str, hours: int):
    """Fetch data from Firestore"""
    db = get_firestore_client()
    models = FirestoreModels(db)
    
    if range_type == 'latest':
        return models.get_latest_reading('default')
    else:
        return models.get_readings_range('default', hours)
