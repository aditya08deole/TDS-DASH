"""
Stateless Alert Engine for Serverless Execution
Replaces SQLite-based alert_engine.py with Firestore
"""
import os
from typing import Optional, Dict, List
from datetime import datetime
from api.firestore_models import FirestoreModels
from api.firebase_admin import get_firestore_client

class ServerlessAlertEngine:
    """Stateless alert engine using Firestore for persistence"""
    
    def __init__(self):
        self.db_client = get_firestore_client()
        self.models = FirestoreModels(self.db_client)
        self.config = self.models.get_alert_config()
    
    def check_thresholds(
        self, 
        device_id: str,
        tds: float, 
        temp: float, 
        voltage: float
    ) -> Optional[Dict]:
        """
        Check if sensor values exceed thresholds
        
        Returns:
            dict with alert info if threshold exceeded, None otherwise
        """
        alert_info = None
        
        # Check TDS threshold
        if tds > self.config['tds_threshold']:
            alert_info = {
                'type': 'high_tds',
                'severity': 'critical',
                'threshold': self.config['tds_threshold'],
                'current_value': tds,
                'parameter': 'TDS',
                'message': f'⚠️ High TDS Level: {tds:.1f} ppm (Threshold: {self.config["tds_threshold"]} ppm)'
            }
        
        # Check temperature threshold
        elif temp > self.config['temp_threshold']:
            alert_info = {
                'type': 'high_temp',
                'severity': 'warning',
                'threshold': self.config['temp_threshold'],
                'current_value': temp,
                'parameter': 'Temperature',
                'message': f'⚠️ High Temperature: {temp:.1f}°C (Threshold: {self.config["temp_threshold"]}°C)'
            }
        
        # Check low voltage
        elif voltage < self.config.get('voltage_threshold', 3.0):
            alert_info = {
                'type': 'low_voltage',
                'severity': 'warning',
                'threshold': self.config.get('voltage_threshold', 3.0),
                'current_value': voltage,
                'parameter': 'Voltage',
                'message': f'⚠️ Low Voltage: {voltage:.2f}V (Threshold: {self.config.get("voltage_threshold", 3.0)}V)'
            }
        
        return alert_info
    
    def should_send_alert(self, device_id: str) -> bool:
        """
        Check if cooldown period has expired
        
        Uses Firestore to track last alert time across function invocations
        """
        cooldown_minutes = self.config.get('cooldown_minutes', 15)
        return self.models.check_cooldown(device_id, cooldown_minutes)
    
    def format_alert_message(
        self,
        alert_type: str,
        device_id: str,
        tds: float,
        temp: float,
        voltage: float,
        threshold: float
    ) -> str:
        """Format Telegram alert message"""
        
        device = self.models.get_device(device_id)
        device_name = device.get('name', device_id) if device else device_id
        
        timestamp = datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')
        
        if alert_type == 'high_tds':
            icon = '🚨'
            title = 'CRITICAL: High TDS Level'
            status = f'TDS: {tds:.1f} ppm ⚠️ EXCEEDS {threshold} ppm'
        elif alert_type == 'high_temp':
            icon = '🌡️'
            title = 'WARNING: High Temperature'
            status = f'Temperature: {temp:.1f}°C ⚠️ EXCEEDS {threshold}°C'
        elif alert_type == 'low_voltage':
            icon = '⚡'
            title = 'WARNING: Low Voltage'
            status = f'Voltage: {voltage:.2f}V ⚠️ BELOW {threshold}V'
        else:
            icon = '⚠️'
            title = 'ALERT'
            status = 'Threshold exceeded'
        
        message = f"""{icon} <b>{title}</b>

📍 Device: {device_name}
━━━━━━━━━━━━━━━━━━━━

💧 TDS: {tds:.1f} ppm
🌡️ Temperature: {temp:.1f}°C
⚡ Voltage: {voltage:.2f}V

━━━━━━━━━━━━━━━━━━━━
⚠️ {status}

<i>Timestamp: {timestamp} UTC</i>
<i>Device ID: {device_id}</i>"""
        
        return message
    
    async def trigger_alert(
        self,
        device_id: str,
        alert_type: str,
        severity: str,
        tds: float,
        temp: float,
        voltage: float,
        threshold: float
    ) -> Dict:
        """
        Trigger alert and send notifications
        
        Returns:
            dict: Alert execution results
        """
        # Check cooldown using Firestore
        if not self.should_send_alert(device_id):
            state = self.models.get_alert_state(device_id)
            return {
                'sent': False,
                'reason': 'cooldown',
                'last_alert': state.get('last_alert_time') if state else None,
                'cooldown_minutes': self.config.get('cooldown_minutes', 15)
            }
        
        # Get active recipients from Firestore
        recipients = self.models.get_active_recipients()
        
        if not recipients:
            return {
                'sent': False,
                'reason': 'no_recipients',
                'recipients': 0
            }
        
        # Format message
        message = self.format_alert_message(
            alert_type, device_id, tds, temp, voltage, threshold
        )
        
        # Send to Telegram (import here to avoid circular dependencies)
        from api.services.telegram import send_telegram_alert
        
        chat_ids = [r['telegram_chat_id'] for r in recipients if r.get('telegram_chat_id')]
        delivery_results = await send_telegram_alert(chat_ids, message)
        
        # Update alert state in Firestore
        self.models.update_alert_state(device_id, alert_type)
        
        # Log alert to Firestore
        alert_id = self.models.log_alert(
            device_id=device_id,
            alert_type=alert_type,
            severity=severity,
            tds=tds,
            temp=temp,
            voltage=voltage,
            threshold=threshold,
            recipients=chat_ids
        )
        
        return {
            'sent': True,
            'alert_id': alert_id,
            'recipients': len(chat_ids),
            'delivery_results': delivery_results,
            'message': message
        }
    
    async def evaluate_and_alert(
        self,
        device_id: str,
        tds: float,
        temp: float,
        voltage: float
    ) -> Dict:
        """
        Complete evaluation and alerting pipeline
        
        This is the main entry point for serverless functions
        """
        # Save reading to Firestore
        reading_id = self.models.save_reading(device_id, tds, temp, voltage)
        
        # Check thresholds
        alert_info = self.check_thresholds(device_id, tds, temp, voltage)
        
        if not alert_info:
            return {
                'status': 'ok',
                'reading_id': reading_id,
                'alert_triggered': False,
                'values': {'tds': tds, 'temp': temp, 'voltage': voltage}
            }
        
        # Trigger alert if threshold exceeded
        alert_result = await self.trigger_alert(
            device_id=device_id,
            alert_type=alert_info['type'],
            severity=alert_info['severity'],
            tds=tds,
            temp=temp,
            voltage=voltage,
            threshold=alert_info['threshold']
        )
        
        return {
            'status': 'alert',
            'reading_id': reading_id,
            'alert_triggered': True,
            'alert_info': alert_info,
            'alert_result': alert_result,
            'values': {'tds': tds, 'temp': temp, 'voltage': voltage}
        }
