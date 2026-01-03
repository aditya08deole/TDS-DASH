"""
Health Check Endpoint
Simple status endpoint for monitoring
"""
from flask import Flask, jsonify, Request

app = Flask(__name__)

def handler(request: Request):
    """Health check handler"""
    return jsonify({
        'status': 'healthy',
        'service': 'TDS-DASH API',
        'version': '5.0.0-serverless',
        'features': ['alerts', 'real-time', 'telegram', 'firebase-auth'],
        'architecture': 'serverless'
    }), 200
