"""
Device Database - SQLite persistence for device asset management
Provides CRUD operations with audit trail and validation tracking
"""

import json
import sqlite3
from pathlib import Path
from typing import List, Optional
from datetime import datetime
import uuid

from ..models.device import Device, DeviceType, DeviceStatus


class DeviceDatabase:
    """SQLite database for device asset management"""
    
    def __init__(self, db_path: str = "data/devices.db"):
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_database()
    
    def _init_database(self):
        """Initialize database schema"""
        with sqlite3.connect(self.db_path) as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS devices (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    type TEXT NOT NULL,
                    status TEXT NOT NULL,
                    
                    -- Geographic position
                    position_lat REAL NOT NULL,
                    position_lng REAL NOT NULL,
                    location_description TEXT,
                    
                    -- Device metadata
                    device_id TEXT NOT NULL UNIQUE,
                    sim_number TEXT,
                    install_date TEXT NOT NULL,
                    last_maintenance TEXT,
                    firmware_version TEXT,
                    hardware_revision TEXT,
                    
                    -- ThingSpeak configuration
                    thingspeak_channel_id TEXT NOT NULL,
                    thingspeak_read_api_key TEXT NOT NULL,
                    thingspeak_field_tds INTEGER DEFAULT 1,
                    thingspeak_field_temperature INTEGER DEFAULT 2,
                    thingspeak_field_voltage INTEGER DEFAULT 3,
                    
                    -- Thresholds (stored as JSON)
                    thresholds TEXT NOT NULL,
                    
                    -- Audit trail
                    created_by TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    modified_by TEXT,
                    modified_at TEXT,
                    disabled_by TEXT,
                    disabled_at TEXT,
                    disabled_reason TEXT,
                    
                    -- Validation state
                    is_validated INTEGER DEFAULT 0,
                    validation_errors TEXT,
                    last_validation_attempt TEXT,
                    
                    -- Operational state
                    is_enabled INTEGER DEFAULT 1,
                    last_seen TEXT
                )
            """)
            
            # Create indexes for performance
            conn.execute("CREATE INDEX IF NOT EXISTS idx_device_id ON devices(device_id)")
            conn.execute("CREATE INDEX IF NOT EXISTS idx_status ON devices(status)")
            conn.execute("CREATE INDEX IF NOT EXISTS idx_enabled ON devices(is_enabled)")
            conn.execute("CREATE INDEX IF NOT EXISTS idx_position ON devices(position_lat, position_lng)")
            
            # Audit log table
            conn.execute("""
                CREATE TABLE IF NOT EXISTS device_audit_log (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    device_id TEXT NOT NULL,
                    action TEXT NOT NULL,
                    admin_username TEXT NOT NULL,
                    timestamp TEXT NOT NULL,
                    changes TEXT,
                    FOREIGN KEY (device_id) REFERENCES devices(id)
                )
            """)
            
            conn.execute("CREATE INDEX IF NOT EXISTS idx_audit_device ON device_audit_log(device_id)")
            conn.execute("CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON device_audit_log(timestamp)")
            
            conn.commit()
    
    def create_device(self, device: Device, admin_username: str) -> Device:
        """Create a new device with audit trail"""
        with sqlite3.connect(self.db_path) as conn:
            # Check for duplicate device_id
            existing = conn.execute(
                "SELECT id FROM devices WHERE device_id = ?",
                (device.metadata.device_id,)
            ).fetchone()
            
            if existing:
                raise ValueError(f"Device ID '{device.metadata.device_id}' already exists")
            
            # Check for coordinate collision (within 10 meters ~ 0.0001 degrees)
            nearby = conn.execute(
                """SELECT id, name FROM devices 
                   WHERE ABS(position_lat - ?) < 0.0001 
                   AND ABS(position_lng - ?) < 0.0001
                   AND is_enabled = 1""",
                (device.position.lat, device.position.lng)
            ).fetchone()
            
            if nearby:
                raise ValueError(f"Another device '{nearby[1]}' already exists at this location")
            
            conn.execute("""
                INSERT INTO devices (
                    id, name, type, status,
                    position_lat, position_lng, location_description,
                    device_id, sim_number, install_date, last_maintenance,
                    firmware_version, hardware_revision,
                    thingspeak_channel_id, thingspeak_read_api_key,
                    thingspeak_field_tds, thingspeak_field_temperature, thingspeak_field_voltage,
                    thresholds,
                    created_by, created_at,
                    is_validated, validation_errors, last_validation_attempt,
                    is_enabled, last_seen
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                device.id, device.name, device.type.value, device.status.value,
                device.position.lat, device.position.lng, device.location_description,
                device.metadata.device_id, device.metadata.sim_number, device.metadata.install_date,
                device.metadata.last_maintenance, device.metadata.firmware_version, device.metadata.hardware_revision,
                device.thingspeak.channel_id, device.thingspeak.read_api_key,
                device.thingspeak.field_tds, device.thingspeak.field_temperature, device.thingspeak.field_voltage,
                json.dumps(device.thresholds),
                device.audit.created_by, device.audit.created_at,
                1 if device.is_validated else 0,
                json.dumps(device.validation_errors),
                device.last_validation_attempt,
                1 if device.is_enabled else 0,
                device.last_seen
            ))
            
            # Log creation
            self._log_audit(conn, device.id, "CREATE", admin_username, {
                "name": device.name,
                "type": device.type.value,
                "position": {"lat": device.position.lat, "lng": device.position.lng}
            })
            
            conn.commit()
            return device
    
    def get_device(self, device_id: str) -> Optional[Device]:
        """Retrieve a device by ID"""
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            row = conn.execute("SELECT * FROM devices WHERE id = ?", (device_id,)).fetchone()
            
            if not row:
                return None
            
            return self._row_to_device(row)
    
    def get_all_devices(self, include_disabled: bool = False) -> List[Device]:
        """Retrieve all devices"""
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            
            if include_disabled:
                rows = conn.execute("SELECT * FROM devices ORDER BY created_at DESC").fetchall()
            else:
                rows = conn.execute(
                    "SELECT * FROM devices WHERE is_enabled = 1 ORDER BY created_at DESC"
                ).fetchall()
            
            return [self._row_to_device(row) for row in rows]
    
    def update_device(self, device_id: str, updates: dict, admin_username: str) -> Device:
        """Update device configuration with audit trail"""
        with sqlite3.connect(self.db_path) as conn:
            # Get current state for change tracking
            current = self.get_device(device_id)
            if not current:
                raise ValueError(f"Device {device_id} not found")
            
            # Build update query dynamically
            set_clauses = []
            values = []
            
            allowed_fields = {
                "name", "type", "status", "position_lat", "position_lng", "location_description",
                "sim_number", "last_maintenance", "firmware_version", "hardware_revision",
                "thingspeak_channel_id", "thingspeak_read_api_key",
                "thingspeak_field_tds", "thingspeak_field_temperature", "thingspeak_field_voltage",
                "thresholds", "is_validated", "validation_errors", "last_validation_attempt", "last_seen"
            }
            
            for field, value in updates.items():
                if field in allowed_fields:
                    set_clauses.append(f"{field} = ?")
                    # Special handling for JSON fields
                    if field in ("thresholds", "validation_errors"):
                        values.append(json.dumps(value) if not isinstance(value, str) else value)
                    elif field in ("is_validated",):
                        values.append(1 if value else 0)
                    else:
                        values.append(value)
            
            # Add modification timestamp
            set_clauses.append("modified_by = ?")
            set_clauses.append("modified_at = ?")
            values.extend([admin_username, datetime.utcnow().isoformat()])
            
            values.append(device_id)
            
            conn.execute(
                f"UPDATE devices SET {', '.join(set_clauses)} WHERE id = ?",
                values
            )
            
            # Log update
            self._log_audit(conn, device_id, "UPDATE", admin_username, updates)
            
            conn.commit()
            return self.get_device(device_id)
    
    def disable_device(self, device_id: str, reason: str, admin_username: str) -> Device:
        """Disable a device (soft delete)"""
        with sqlite3.connect(self.db_path) as conn:
            timestamp = datetime.utcnow().isoformat()
            
            conn.execute("""
                UPDATE devices 
                SET is_enabled = 0, 
                    status = 'disabled',
                    disabled_by = ?,
                    disabled_at = ?,
                    disabled_reason = ?,
                    modified_by = ?,
                    modified_at = ?
                WHERE id = ?
            """, (admin_username, timestamp, reason, admin_username, timestamp, device_id))
            
            self._log_audit(conn, device_id, "DISABLE", admin_username, {"reason": reason})
            
            conn.commit()
            return self.get_device(device_id)
    
    def enable_device(self, device_id: str, admin_username: str) -> Device:
        """Re-enable a disabled device"""
        with sqlite3.connect(self.db_path) as conn:
            timestamp = datetime.utcnow().isoformat()
            
            conn.execute("""
                UPDATE devices 
                SET is_enabled = 1,
                    status = 'pending',
                    disabled_by = NULL,
                    disabled_at = NULL,
                    disabled_reason = NULL,
                    modified_by = ?,
                    modified_at = ?
                WHERE id = ?
            """, (admin_username, timestamp, device_id))
            
            self._log_audit(conn, device_id, "ENABLE", admin_username, {})
            
            conn.commit()
            return self.get_device(device_id)
    
    def delete_device(self, device_id: str, admin_username: str) -> bool:
        """Permanently delete a device (use with caution)"""
        with sqlite3.connect(self.db_path) as conn:
            self._log_audit(conn, device_id, "DELETE", admin_username, {})
            
            conn.execute("DELETE FROM devices WHERE id = ?", (device_id,))
            conn.commit()
            return True
    
    def get_audit_log(self, device_id: str) -> List[dict]:
        """Retrieve audit log for a device"""
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            rows = conn.execute(
                """SELECT * FROM device_audit_log 
                   WHERE device_id = ? 
                   ORDER BY timestamp DESC""",
                (device_id,)
            ).fetchall()
            
            return [dict(row) for row in rows]
    
    def _log_audit(self, conn, device_id: str, action: str, admin_username: str, changes: dict):
        """Internal method to log audit events"""
        conn.execute(
            """INSERT INTO device_audit_log (device_id, action, admin_username, timestamp, changes)
               VALUES (?, ?, ?, ?, ?)""",
            (device_id, action, admin_username, datetime.utcnow().isoformat(), json.dumps(changes))
        )
    
    def _row_to_device(self, row: sqlite3.Row) -> Device:
        """Convert database row to Device object"""
        from ..models.device import DeviceLocation, ThingSpeakConfig, DeviceMetadata, DeviceAudit
        
        return Device(
            id=row["id"],
            name=row["name"],
            type=DeviceType(row["type"]),
            status=DeviceStatus(row["status"]),
            position=DeviceLocation(
                lat=row["position_lat"],
                lng=row["position_lng"]
            ),
            location_description=row["location_description"],
            metadata=DeviceMetadata(
                device_id=row["device_id"],
                sim_number=row["sim_number"],
                install_date=row["install_date"],
                last_maintenance=row["last_maintenance"],
                firmware_version=row["firmware_version"],
                hardware_revision=row["hardware_revision"]
            ),
            thingspeak=ThingSpeakConfig(
                channel_id=row["thingspeak_channel_id"],
                read_api_key=row["thingspeak_read_api_key"],
                field_tds=row["thingspeak_field_tds"],
                field_temperature=row["thingspeak_field_temperature"],
                field_voltage=row["thingspeak_field_voltage"]
            ),
            thresholds=json.loads(row["thresholds"]),
            audit=DeviceAudit(
                created_by=row["created_by"],
                created_at=row["created_at"],
                modified_by=row["modified_by"],
                modified_at=row["modified_at"],
                disabled_by=row["disabled_by"],
                disabled_at=row["disabled_at"],
                disabled_reason=row["disabled_reason"]
            ),
            is_validated=bool(row["is_validated"]),
            validation_errors=json.loads(row["validation_errors"]) if row["validation_errors"] else [],
            last_validation_attempt=row["last_validation_attempt"],
            is_enabled=bool(row["is_enabled"]),
            last_seen=row["last_seen"]
        )
