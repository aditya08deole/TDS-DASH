"""
Device Model for Infrastructure Asset Management
Represents physical IoT devices deployed in the field with full lifecycle tracking
"""

from dataclasses import dataclass, field
from datetime import datetime
from typing import Optional, Literal
from enum import Enum

# Device Types - aligned with frontend representation
class DeviceType(str, Enum):
    TANK = "tank"
    BOREWELL = "borewell"
    METER = "meter"
    PIPELINE = "pipeline"
    SENSOR = "sensor"

# Device Status - operational state
class DeviceStatus(str, Enum):
    OPERATIONAL = "operational"  # Active and functioning normally
    WARNING = "warning"          # Active but thresholds exceeded
    CRITICAL = "critical"        # Active but severe issues
    OFFLINE = "offline"          # Not reporting data
    DISABLED = "disabled"        # Administratively disabled
    PENDING = "pending"          # Created but not validated

# Coordinate validation bounds (can be configured per deployment region)
COORDINATE_BOUNDS = {
    "lat_min": -90.0,
    "lat_max": 90.0,
    "lng_min": -180.0,
    "lng_max": 180.0
}


@dataclass
class DeviceLocation:
    """Geographic position with validation"""
    lat: float
    lng: float
    
    def validate(self) -> tuple[bool, Optional[str]]:
        """Validate coordinate ranges"""
        if not (COORDINATE_BOUNDS["lat_min"] <= self.lat <= COORDINATE_BOUNDS["lat_max"]):
            return False, f"Latitude must be between {COORDINATE_BOUNDS['lat_min']} and {COORDINATE_BOUNDS['lat_max']}"
        if not (COORDINATE_BOUNDS["lng_min"] <= self.lng <= COORDINATE_BOUNDS["lng_max"]):
            return False, f"Longitude must be between {COORDINATE_BOUNDS['lng_min']} and {COORDINATE_BOUNDS['lng_max']}"
        return True, None


@dataclass
class ThingSpeakConfig:
    """ThingSpeak data source configuration"""
    channel_id: str
    read_api_key: str
    field_tds: int = 1          # Which ThingSpeak field contains TDS data
    field_temperature: int = 2   # Which field contains temperature
    field_voltage: int = 3       # Which field contains voltage
    
    def validate(self) -> tuple[bool, Optional[str]]:
        """Validate configuration structure"""
        if not self.channel_id or not self.channel_id.strip():
            return False, "ThingSpeak channel ID is required"
        if not self.read_api_key or not self.read_api_key.strip():
            return False, "ThingSpeak Read API key is required"
        if not (1 <= self.field_tds <= 8):
            return False, "TDS field must be between 1 and 8"
        if not (1 <= self.field_temperature <= 8):
            return False, "Temperature field must be between 1 and 8"
        if not (1 <= self.field_voltage <= 8):
            return False, "Voltage field must be between 1 and 8"
        return True, None


@dataclass
class DeviceMetadata:
    """Device identification and network metadata"""
    device_id: str              # Organization's unique device identifier
    sim_number: Optional[str]   # SIM card number for cellular devices
    install_date: str           # ISO 8601 date string
    last_maintenance: Optional[str] = None
    firmware_version: Optional[str] = None
    hardware_revision: Optional[str] = None


@dataclass
class DeviceAudit:
    """Audit trail for device lifecycle"""
    created_by: str
    created_at: str
    modified_by: Optional[str] = None
    modified_at: Optional[str] = None
    disabled_by: Optional[str] = None
    disabled_at: Optional[str] = None
    disabled_reason: Optional[str] = None


@dataclass
class Device:
    """
    Complete device asset representation
    Represents a physical IoT device deployed in real-world infrastructure
    """
    # Identity
    id: str                     # Internal UUID
    name: str                   # Human-readable location name
    type: DeviceType
    status: DeviceStatus
    
    # Physical deployment
    position: DeviceLocation
    location_description: Optional[str] = None  # Additional context (e.g., "Building A, Floor 2, Tank Room")
    
    # Device metadata
    metadata: DeviceMetadata
    
    # Data source configuration
    thingspeak: ThingSpeakConfig
    
    # Operational thresholds
    thresholds: dict = field(default_factory=lambda: {
        "tds_max": 500,
        "temperature_max": 35,
        "voltage_min": 3.3
    })
    
    # Audit trail
    audit: DeviceAudit
    
    # Validation state
    is_validated: bool = False
    validation_errors: list[str] = field(default_factory=list)
    last_validation_attempt: Optional[str] = None
    
    # Operational state
    is_enabled: bool = True
    last_seen: Optional[str] = None
    
    def to_dict(self) -> dict:
        """Convert to dictionary for JSON serialization"""
        return {
            "id": self.id,
            "name": self.name,
            "type": self.type.value,
            "status": self.status.value,
            "position": {
                "lat": self.position.lat,
                "lng": self.position.lng
            },
            "location_description": self.location_description,
            "metadata": {
                "device_id": self.metadata.device_id,
                "sim_number": self.metadata.sim_number,
                "install_date": self.metadata.install_date,
                "last_maintenance": self.metadata.last_maintenance,
                "firmware_version": self.metadata.firmware_version,
                "hardware_revision": self.metadata.hardware_revision
            },
            "thingspeak": {
                "channel_id": self.thingspeak.channel_id,
                "read_api_key": self.thingspeak.read_api_key,
                "field_tds": self.thingspeak.field_tds,
                "field_temperature": self.thingspeak.field_temperature,
                "field_voltage": self.thingspeak.field_voltage
            },
            "thresholds": self.thresholds,
            "audit": {
                "created_by": self.audit.created_by,
                "created_at": self.audit.created_at,
                "modified_by": self.audit.modified_by,
                "modified_at": self.audit.modified_at,
                "disabled_by": self.audit.disabled_by,
                "disabled_at": self.audit.disabled_at,
                "disabled_reason": self.audit.disabled_reason
            },
            "is_validated": self.is_validated,
            "validation_errors": self.validation_errors,
            "last_validation_attempt": self.last_validation_attempt,
            "is_enabled": self.is_enabled,
            "last_seen": self.last_seen
        }
    
    @classmethod
    def from_dict(cls, data: dict) -> 'Device':
        """Create Device from dictionary"""
        return cls(
            id=data["id"],
            name=data["name"],
            type=DeviceType(data["type"]),
            status=DeviceStatus(data["status"]),
            position=DeviceLocation(
                lat=data["position"]["lat"],
                lng=data["position"]["lng"]
            ),
            location_description=data.get("location_description"),
            metadata=DeviceMetadata(
                device_id=data["metadata"]["device_id"],
                sim_number=data["metadata"].get("sim_number"),
                install_date=data["metadata"]["install_date"],
                last_maintenance=data["metadata"].get("last_maintenance"),
                firmware_version=data["metadata"].get("firmware_version"),
                hardware_revision=data["metadata"].get("hardware_revision")
            ),
            thingspeak=ThingSpeakConfig(
                channel_id=data["thingspeak"]["channel_id"],
                read_api_key=data["thingspeak"]["read_api_key"],
                field_tds=data["thingspeak"].get("field_tds", 1),
                field_temperature=data["thingspeak"].get("field_temperature", 2),
                field_voltage=data["thingspeak"].get("field_voltage", 3)
            ),
            thresholds=data.get("thresholds", {
                "tds_max": 500,
                "temperature_max": 35,
                "voltage_min": 3.3
            }),
            audit=DeviceAudit(
                created_by=data["audit"]["created_by"],
                created_at=data["audit"]["created_at"],
                modified_by=data["audit"].get("modified_by"),
                modified_at=data["audit"].get("modified_at"),
                disabled_by=data["audit"].get("disabled_by"),
                disabled_at=data["audit"].get("disabled_at"),
                disabled_reason=data["audit"].get("disabled_reason")
            ),
            is_validated=data.get("is_validated", False),
            validation_errors=data.get("validation_errors", []),
            last_validation_attempt=data.get("last_validation_attempt"),
            is_enabled=data.get("is_enabled", True),
            last_seen=data.get("last_seen")
        )
    
    def validate_structure(self) -> tuple[bool, list[str]]:
        """Validate device configuration structure"""
        errors = []
        
        # Validate name
        if not self.name or not self.name.strip():
            errors.append("Device name is required")
        
        # Validate coordinates
        coord_valid, coord_error = self.position.validate()
        if not coord_valid:
            errors.append(coord_error)
        
        # Validate ThingSpeak config
        ts_valid, ts_error = self.thingspeak.validate()
        if not ts_valid:
            errors.append(ts_error)
        
        # Validate device ID
        if not self.metadata.device_id or not self.metadata.device_id.strip():
            errors.append("Device ID is required")
        
        return len(errors) == 0, errors
