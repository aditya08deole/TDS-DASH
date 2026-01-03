"""
Periodic Alert Cron Job
Vercel Cron function that runs every 15 minutes
Sends water quality reports to Telegram
"""
import asyncio
import os
from flask import Flask, jsonify, Request
from api.services.thingspeak import fetch_latest_data
from api.services.telegram import send_telegram_alert, format_periodic_report
from api.firestore_models import FirestoreModels
from api.firebase_admin import get_firestore_client

app = Flask(__name__)

TELEGRAM_CHAT_ID = os.getenv("TELEGRAM_ALERT_CHAT_ID", "1362954575")

def handler(request: Request):
    """
    Cron handler for periodic alerts
    
    Called by Vercel Cron every 15 minutes
    """
    # Verify cron authorization
    auth_header = request.headers.get('Authorization', '')
    cron_secret = os.getenv('CRON_SECRET', '')
    
    if not auth_header.startswith('Bearer ') or auth_header.replace('Bearer ', '') != cron_secret:
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        result = asyncio.run(send_periodic_report())
        return jsonify(result), 200
    except Exception as e:
        return jsonify({
            'error': 'Periodic alert failed',
            'message': str(e)
        }), 500

async def send_periodic_report():
    """Send periodic water quality report"""
    
    # Fetch latest data
    data = await fetch_latest_data()
    
    if not data:
        error_message = "⚠️ <b>Sensor Offline</b>\n\nNo data received from ThingSpeak.\nWill check again in 15 minutes."
        await send_telegram_alert([TELEGRAM_CHAT_ID], error_message)
        
        return {
            'status': 'error',
            'message': 'No sensor data available'
        }
    
    # Format report
    message = format_periodic_report(
        tds=data['tds'],
        temp=data['temperature'],
        voltage=data['voltage'],
        timestamp=data['created_at']
    )
    
    # Send to Telegram
    results = await send_telegram_alert([TELEGRAM_CHAT_ID], message)
    
    # Save reading to Firestore
    try:
        db = get_firestore_client()
        models = FirestoreModels(db)
        reading_id = models.save_reading(
            device_id='default',
            tds=data['tds'],
            temp=data['temperature'],
            voltage=data['voltage']
        )
    except Exception as e:
        reading_id = None
        print(f"Error saving reading: {e}")
    
    return {
        'status': 'success',
        'reading_id': reading_id,
        'values': {
            'tds': data['tds'],
            'temperature': data['temperature'],
            'voltage': data['voltage']
        },
        'delivery_results': results
    }
