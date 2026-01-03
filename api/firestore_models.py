"""
Firestore Data Models and Collections
Defines collection structure and helper functions
"""
from datetime import datetime, timedelta
from typing import Optional, Dict, List
from google.cloud import firestore

# Collection names
USERS_COLLECTION = 'users'
DEVICES_COLLECTION = 'devices'
READINGS_COLLECTION = 'readings'
ALERTS_COLLECTION = 'alerts'
ALERT_STATE_COLLECTION = 'alert_state'
ALERT_CONFIG_COLLECTION = 'alert_config'
RECIPIENTS_COLLECTION = 'recipients'

class FirestoreModels:
    """Helper class for Firestore data operations"""
    
    def __init__(self, db: firestore.Client):
        self.db = db
    
    # ===== USER OPERATIONS =====
    
    def create_user(self, uid: str, email: str, role: str = 'viewer') -> dict:
        """Create user document"""
        user_data = {
            'email': email,
            'role': role,
            'created_at': firestore.SERVER_TIMESTAMP,
            'last_login': firestore.SERVER_TIMESTAMP,
            'is_active': True
        }
        self.db.collection(USERS_COLLECTION).document(uid).set(user_data)
        return user_data
    
    def get_user(self, uid: str) -> Optional[dict]:
        """Get user document"""
        doc = self.db.collection(USERS_COLLECTION).document(uid).get()
        return doc.to_dict() if doc.exists else None
    
    def update_user_role(self, uid: str, role: str):
        """Update user role"""
        self.db.collection(USERS_COLLECTION).document(uid).update({
            'role': role,
            'updated_at': firestore.SERVER_TIMESTAMP
        })
    
    # ===== DEVICE OPERATIONS =====
    
    def register_device(self, device_id: str, name: str, location: dict) -> dict:
        """Register new monitoring device"""
        device_data = {
            'name': name,
            'location': location,  # {lat, lng, address}
            'status': 'active',
            'last_reading_at': None,
            'created_at': firestore.SERVER_TIMESTAMP,
            'thingspeak_channel_id': device_id
        }
        self.db.collection(DEVICES_COLLECTION).document(device_id).set(device_data)
        return device_data
    
    def get_device(self, device_id: str) -> Optional[dict]:
        """Get device information"""
        doc = self.db.collection(DEVICES_COLLECTION).document(device_id).get()
        return doc.to_dict() if doc.exists else None
    
    def list_devices(self, active_only: bool = True) -> List[dict]:
        """List all devices"""
        query = self.db.collection(DEVICES_COLLECTION)
        if active_only:
            query = query.where('status', '==', 'active')
        docs = query.stream()
        return [{'id': doc.id, **doc.to_dict()} for doc in docs]
    
    # ===== READINGS OPERATIONS =====
    
    def save_reading(self, device_id: str, tds: float, temp: float, voltage: float) -> str:
        """Save sensor reading"""
        reading_data = {
            'device_id': device_id,
            'tds': tds,
            'temperature': temp,
            'voltage': voltage,
            'timestamp': firestore.SERVER_TIMESTAMP,
            'created_at': datetime.utcnow().isoformat()
        }
        doc_ref = self.db.collection(READINGS_COLLECTION).add(reading_data)
        
        # Update device last reading time
        self.db.collection(DEVICES_COLLECTION).document(device_id).update({
            'last_reading_at': firestore.SERVER_TIMESTAMP
        })
        
        return doc_ref[1].id
    
    def get_latest_reading(self, device_id: str) -> Optional[dict]:
        """Get latest reading for device"""
        docs = self.db.collection(READINGS_COLLECTION)\
            .where('device_id', '==', device_id)\
            .order_by('timestamp', direction=firestore.Query.DESCENDING)\
            .limit(1)\
            .stream()
        
        for doc in docs:
            return {'id': doc.id, **doc.to_dict()}
        return None
    
    def get_readings_range(self, device_id: str, hours: int = 24) -> List[dict]:
        """Get readings for time range"""
        cutoff = datetime.utcnow() - timedelta(hours=hours)
        
        docs = self.db.collection(READINGS_COLLECTION)\
            .where('device_id', '==', device_id)\
            .where('timestamp', '>=', cutoff)\
            .order_by('timestamp', direction=firestore.Query.DESCENDING)\
            .stream()
        
        return [{'id': doc.id, **doc.to_dict()} for doc in docs]
    
    # ===== ALERT CONFIGURATION =====
    
    def get_alert_config(self) -> dict:
        """Get system alert configuration"""
        doc = self.db.collection(ALERT_CONFIG_COLLECTION).document('system').get()
        
        if not doc.exists:
            # Create default config
            default_config = {
                'tds_threshold': 150.0,
                'temp_threshold': 35.0,
                'voltage_threshold': 3.0,
                'cooldown_minutes': 15,
                'telegram_enabled': True,
                'email_enabled': False,
                'created_at': firestore.SERVER_TIMESTAMP
            }
            self.db.collection(ALERT_CONFIG_COLLECTION).document('system').set(default_config)
            return default_config
        
        return doc.to_dict()
    
    def update_alert_config(self, config: dict):
        """Update alert configuration"""
        self.db.collection(ALERT_CONFIG_COLLECTION).document('system').update({
            **config,
            'updated_at': firestore.SERVER_TIMESTAMP
        })
    
    # ===== ALERT STATE =====
    
    def get_alert_state(self, device_id: str) -> Optional[dict]:
        """Get alert cooldown state"""
        doc = self.db.collection(ALERT_STATE_COLLECTION).document(device_id).get()
        return doc.to_dict() if doc.exists else None
    
    def update_alert_state(self, device_id: str, alert_type: str):
        """Update last alert timestamp"""
        self.db.collection(ALERT_STATE_COLLECTION).document(device_id).set({
            'last_alert_type': alert_type,
            'last_alert_time': firestore.SERVER_TIMESTAMP,
            'updated_at': datetime.utcnow().isoformat()
        }, merge=True)
    
    def check_cooldown(self, device_id: str, cooldown_minutes: int) -> bool:
        """Check if alert cooldown has expired"""
        state = self.get_alert_state(device_id)
        
        if not state or 'last_alert_time' not in state:
            return True  # No previous alert
        
        last_alert = state['last_alert_time']
        if isinstance(last_alert, str):
            last_alert = datetime.fromisoformat(last_alert)
        
        time_since = datetime.utcnow() - last_alert
        return time_since.total_seconds() >= (cooldown_minutes * 60)
    
    # ===== ALERT HISTORY =====
    
    def log_alert(
        self,
        device_id: str,
        alert_type: str,
        severity: str,
        tds: float,
        temp: float,
        voltage: float,
        threshold: float,
        recipients: List[str]
    ) -> str:
        """Log alert to history"""
        alert_data = {
            'device_id': device_id,
            'alert_type': alert_type,
            'severity': severity,
            'tds_value': tds,
            'temp_value': temp,
            'voltage_value': voltage,
            'threshold': threshold,
            'recipients_notified': recipients,
            'recipient_count': len(recipients),
            'timestamp': firestore.SERVER_TIMESTAMP,
            'created_at': datetime.utcnow().isoformat()
        }
        doc_ref = self.db.collection(ALERTS_COLLECTION).add(alert_data)
        return doc_ref[1].id
    
    def get_alert_history(self, device_id: Optional[str] = None, limit: int = 50) -> List[dict]:
        """Get alert history"""
        query = self.db.collection(ALERTS_COLLECTION)
        
        if device_id:
            query = query.where('device_id', '==', device_id)
        
        docs = query.order_by('timestamp', direction=firestore.Query.DESCENDING)\
            .limit(limit)\
            .stream()
        
        return [{'id': doc.id, **doc.to_dict()} for doc in docs]
    
    # ===== RECIPIENTS =====
    
    def add_recipient(self, telegram_chat_id: str, name: str, role: str = 'viewer') -> str:
        """Add alert recipient"""
        recipient_data = {
            'name': name,
            'telegram_chat_id': telegram_chat_id,
            'role': role,
            'is_active': True,
            'created_at': firestore.SERVER_TIMESTAMP
        }
        doc_ref = self.db.collection(RECIPIENTS_COLLECTION).add(recipient_data)
        return doc_ref[1].id
    
    def get_active_recipients(self) -> List[dict]:
        """Get all active recipients"""
        docs = self.db.collection(RECIPIENTS_COLLECTION)\
            .where('is_active', '==', True)\
            .stream()
        
        return [{'id': doc.id, **doc.to_dict()} for doc in docs]
    
    def deactivate_recipient(self, recipient_id: str):
        """Deactivate recipient"""
        self.db.collection(RECIPIENTS_COLLECTION).document(recipient_id).update({
            'is_active': False,
            'updated_at': firestore.SERVER_TIMESTAMP
        })
