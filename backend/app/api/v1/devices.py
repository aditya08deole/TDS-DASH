"""
Device Management API - Admin-only endpoints for device lifecycle management
Provides CRUD operations with validation, verification, and audit trails
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
import uuid
import httpx

from ...core.permissions import require_permission, Permission, get_current_user
from ...models.device import (
    Device, DeviceType, DeviceStatus, 
    DeviceLocation, ThingSpeakConfig, DeviceMetadata, DeviceAudit
)
from ...models.device_db import DeviceDatabase

router = APIRouter(prefix="/devices", tags=["devices"])
db = DeviceDatabase()


# ============================================================================
# Request/Response Models
# ============================================================================

class DeviceCreateRequest(BaseModel):
    """Request model for creating a new device"""
    name: str = Field(..., min_length=1, max_length=200, description="Human-readable location name")
    type: DeviceType
    position_lat: float = Field(..., ge=-90, le=90, description="Latitude coordinate")
    position_lng: float = Field(..., ge=-180, le=180, description="Longitude coordinate")
    location_description: Optional[str] = Field(None, description="Additional location context")
    
    device_id: str = Field(..., min_length=1, description="Unique device identifier")
    sim_number: Optional[str] = None
    install_date: str = Field(default_factory=lambda: datetime.utcnow().date().isoformat())
    
    thingspeak_channel_id: str
    thingspeak_read_api_key: str
    thingspeak_field_tds: int = Field(default=1, ge=1, le=8)
    thingspeak_field_temperature: int = Field(default=2, ge=1, le=8)
    thingspeak_field_voltage: int = Field(default=3, ge=1, le=8)
    
    thresholds: Optional[dict] = Field(default_factory=lambda: {
        "tds_max": 500,
        "temperature_max": 35,
        "voltage_min": 3.3
    })


class DeviceUpdateRequest(BaseModel):
    """Request model for updating device configuration"""
    name: Optional[str] = None
    type: Optional[DeviceType] = None
    position_lat: Optional[float] = Field(None, ge=-90, le=90)
    position_lng: Optional[float] = Field(None, ge=-180, le=180)
    location_description: Optional[str] = None
    
    sim_number: Optional[str] = None
    last_maintenance: Optional[str] = None
    firmware_version: Optional[str] = None
    hardware_revision: Optional[str] = None
    
    thingspeak_channel_id: Optional[str] = None
    thingspeak_read_api_key: Optional[str] = None
    thingspeak_field_tds: Optional[int] = Field(None, ge=1, le=8)
    thingspeak_field_temperature: Optional[int] = Field(None, ge=1, le=8)
    thingspeak_field_voltage: Optional[int] = Field(None, ge=1, le=8)
    
    thresholds: Optional[dict] = None


class ValidationResult(BaseModel):
    """Result of device validation check"""
    is_valid: bool
    errors: List[str]
    warnings: List[str]
    connectivity_verified: bool
    last_data_timestamp: Optional[str] = None


# ============================================================================
# ThingSpeak Verification Service
# ============================================================================

async def verify_thingspeak_connectivity(
    channel_id: str, 
    read_api_key: str,
    field_tds: int = 1,
    field_temperature: int = 2
) -> tuple[bool, Optional[str], Optional[dict]]:
    """
    Verify ThingSpeak API connectivity and data availability
    Returns: (success, error_message, sample_data)
    """
    url = f"https://api.thingspeak.com/channels/{channel_id}/feeds.json"
    params = {
        "api_key": read_api_key,
        "results": 1  # Get only the most recent entry
    }
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url, params=params)
            
            if response.status_code == 401:
                return False, "Invalid ThingSpeak API key or unauthorized access", None
            
            if response.status_code == 404:
                return False, f"ThingSpeak channel '{channel_id}' not found", None
            
            if response.status_code != 200:
                return False, f"ThingSpeak API error: HTTP {response.status_code}", None
            
            data = response.json()
            
            # Check if channel has any data
            if not data.get("feeds") or len(data["feeds"]) == 0:
                return False, "Channel exists but has no data entries", None
            
            # Verify required fields exist
            feed = data["feeds"][0]
            tds_field = f"field{field_tds}"
            temp_field = f"field{field_temperature}"
            
            if tds_field not in feed or feed[tds_field] is None:
                return False, f"Field {field_tds} (TDS) has no data in latest entry", None
            
            # Extract sample data
            sample_data = {
                "timestamp": feed.get("created_at"),
                "tds": feed.get(tds_field),
                "temperature": feed.get(temp_field),
                "entry_id": feed.get("entry_id")
            }
            
            return True, None, sample_data
            
    except httpx.TimeoutException:
        return False, "Connection timeout - ThingSpeak API unreachable", None
    except Exception as e:
        return False, f"Connection error: {str(e)}", None


# ============================================================================
# API Endpoints
# ============================================================================

@router.post("/", status_code=201)
@require_permission(Permission.MANAGE_DEVICES)
async def create_device(request: DeviceCreateRequest, current_user: dict = Depends(get_current_user)):
    """
    Create a new device with validation
    Admin-only operation with full audit trail
    """
    device_id = str(uuid.uuid4())
    timestamp = datetime.utcnow().isoformat()
    
    # Create device object
    device = Device(
        id=device_id,
        name=request.name,
        type=request.type,
        status=DeviceStatus.PENDING,
        position=DeviceLocation(lat=request.position_lat, lng=request.position_lng),
        location_description=request.location_description,
        metadata=DeviceMetadata(
            device_id=request.device_id,
            sim_number=request.sim_number,
            install_date=request.install_date
        ),
        thingspeak=ThingSpeakConfig(
            channel_id=request.thingspeak_channel_id,
            read_api_key=request.thingspeak_read_api_key,
            field_tds=request.thingspeak_field_tds,
            field_temperature=request.thingspeak_field_temperature,
            field_voltage=request.thingspeak_field_voltage
        ),
        thresholds=request.thresholds,
        audit=DeviceAudit(
            created_by=current_user["username"],
            created_at=timestamp
        ),
        is_validated=False,
        is_enabled=True
    )
    
    # Validate structure
    is_valid, errors = device.validate_structure()
    if not is_valid:
        raise HTTPException(status_code=400, detail={
            "message": "Device validation failed",
            "errors": errors
        })
    
    # Verify ThingSpeak connectivity
    connectivity_ok, error_msg, sample_data = await verify_thingspeak_connectivity(
        request.thingspeak_channel_id,
        request.thingspeak_read_api_key,
        request.thingspeak_field_tds,
        request.thingspeak_field_temperature
    )
    
    if not connectivity_ok:
        raise HTTPException(status_code=400, detail={
            "message": "ThingSpeak connectivity verification failed",
            "errors": [error_msg]
        })
    
    # Mark as validated
    device.is_validated = True
    device.status = DeviceStatus.OPERATIONAL
    device.last_validation_attempt = timestamp
    device.last_seen = sample_data.get("timestamp") if sample_data else None
    
    # Save to database
    try:
        created_device = db.create_device(device, current_user["username"])
        return {
            "message": "Device created and validated successfully",
            "device": created_device.to_dict(),
            "validation": {
                "connectivity_verified": True,
                "sample_data": sample_data
            }
        }
    except ValueError as e:
        raise HTTPException(status_code=409, detail={"message": str(e)})


@router.get("/")
async def list_devices(
    include_disabled: bool = False,
    current_user: dict = Depends(get_current_user)
):
    """
    List all devices
    Viewers see only enabled devices, Admins can see all
    """
    if current_user["role"] == "admin":
        devices = db.get_all_devices(include_disabled=include_disabled)
    else:
        devices = db.get_all_devices(include_disabled=False)
    
    return {
        "devices": [d.to_dict() for d in devices],
        "count": len(devices)
    }


@router.get("/{device_id}")
async def get_device(device_id: str, current_user: dict = Depends(get_current_user)):
    """Get device details by ID"""
    device = db.get_device(device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    # Viewers cannot see disabled devices
    if not device.is_enabled and current_user["role"] != "admin":
        raise HTTPException(status_code=404, detail="Device not found")
    
    return device.to_dict()


@router.put("/{device_id}")
@require_permission(Permission.MANAGE_DEVICES)
async def update_device(
    device_id: str,
    request: DeviceUpdateRequest,
    current_user: dict = Depends(get_current_user)
):
    """
    Update device configuration
    Admin-only with validation and audit trail
    """
    device = db.get_device(device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    # Build updates dict
    updates = {}
    if request.name is not None:
        updates["name"] = request.name
    if request.type is not None:
        updates["type"] = request.type.value
    if request.position_lat is not None:
        updates["position_lat"] = request.position_lat
    if request.position_lng is not None:
        updates["position_lng"] = request.position_lng
    if request.location_description is not None:
        updates["location_description"] = request.location_description
    if request.sim_number is not None:
        updates["sim_number"] = request.sim_number
    if request.last_maintenance is not None:
        updates["last_maintenance"] = request.last_maintenance
    if request.firmware_version is not None:
        updates["firmware_version"] = request.firmware_version
    if request.hardware_revision is not None:
        updates["hardware_revision"] = request.hardware_revision
    if request.thingspeak_channel_id is not None:
        updates["thingspeak_channel_id"] = request.thingspeak_channel_id
    if request.thingspeak_read_api_key is not None:
        updates["thingspeak_read_api_key"] = request.thingspeak_read_api_key
    if request.thingspeak_field_tds is not None:
        updates["thingspeak_field_tds"] = request.thingspeak_field_tds
    if request.thingspeak_field_temperature is not None:
        updates["thingspeak_field_temperature"] = request.thingspeak_field_temperature
    if request.thingspeak_field_voltage is not None:
        updates["thingspeak_field_voltage"] = request.thingspeak_field_voltage
    if request.thresholds is not None:
        updates["thresholds"] = request.thresholds
    
    # If ThingSpeak config changed, re-verify connectivity
    if any(k.startswith("thingspeak_") for k in updates.keys()):
        channel_id = updates.get("thingspeak_channel_id", device.thingspeak.channel_id)
        api_key = updates.get("thingspeak_read_api_key", device.thingspeak.read_api_key)
        
        connectivity_ok, error_msg, _ = await verify_thingspeak_connectivity(
            channel_id, api_key
        )
        
        if not connectivity_ok:
            raise HTTPException(status_code=400, detail={
                "message": "ThingSpeak connectivity verification failed",
                "errors": [error_msg]
            })
    
    try:
        updated_device = db.update_device(device_id, updates, current_user["username"])
        return {
            "message": "Device updated successfully",
            "device": updated_device.to_dict()
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail={"message": str(e)})


@router.post("/{device_id}/disable")
@require_permission(Permission.MANAGE_DEVICES)
async def disable_device(
    device_id: str,
    reason: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Disable a device (soft delete)
    Admin-only with audit trail
    """
    device = db.get_device(device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    disabled_device = db.disable_device(device_id, reason, current_user["username"])
    return {
        "message": "Device disabled successfully",
        "device": disabled_device.to_dict()
    }


@router.post("/{device_id}/enable")
@require_permission(Permission.MANAGE_DEVICES)
async def enable_device(
    device_id: str,
    current_user: dict = Depends(get_current_user)
):
    """Re-enable a disabled device"""
    device = db.get_device(device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    enabled_device = db.enable_device(device_id, current_user["username"])
    return {
        "message": "Device enabled successfully",
        "device": enabled_device.to_dict()
    }


@router.delete("/{device_id}")
@require_permission(Permission.MANAGE_DEVICES)
async def delete_device(
    device_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Permanently delete a device
    Admin-only - use with extreme caution
    """
    device = db.get_device(device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    db.delete_device(device_id, current_user["username"])
    return {"message": "Device permanently deleted"}


@router.get("/{device_id}/audit")
@require_permission(Permission.MANAGE_DEVICES)
async def get_device_audit_log(
    device_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Retrieve audit log for a device
    Admin-only
    """
    device = db.get_device(device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    audit_log = db.get_audit_log(device_id)
    return {
        "device_id": device_id,
        "device_name": device.name,
        "audit_log": audit_log
    }


@router.post("/{device_id}/validate")
@require_permission(Permission.MANAGE_DEVICES)
async def validate_device(
    device_id: str,
    current_user: dict = Depends(get_current_user)
):
    """
    Manually trigger device validation
    Checks structure and ThingSpeak connectivity
    """
    device = db.get_device(device_id)
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    
    # Validate structure
    is_valid, struct_errors = device.validate_structure()
    
    # Verify connectivity
    connectivity_ok, error_msg, sample_data = await verify_thingspeak_connectivity(
        device.thingspeak.channel_id,
        device.thingspeak.read_api_key,
        device.thingspeak.field_tds,
        device.thingspeak.field_temperature
    )
    
    errors = []
    warnings = []
    
    if not is_valid:
        errors.extend(struct_errors)
    
    if not connectivity_ok:
        errors.append(error_msg)
    
    # Update validation state
    timestamp = datetime.utcnow().isoformat()
    updates = {
        "is_validated": is_valid and connectivity_ok,
        "validation_errors": errors,
        "last_validation_attempt": timestamp
    }
    
    if connectivity_ok and sample_data:
        updates["last_seen"] = sample_data.get("timestamp")
        updates["status"] = DeviceStatus.OPERATIONAL.value if is_valid else DeviceStatus.WARNING.value
    else:
        updates["status"] = DeviceStatus.OFFLINE.value
    
    db.update_device(device_id, updates, current_user["username"])
    
    return {
        "device_id": device_id,
        "validation_result": {
            "is_valid": is_valid and connectivity_ok,
            "errors": errors,
            "warnings": warnings,
            "connectivity_verified": connectivity_ok,
            "last_data_timestamp": sample_data.get("timestamp") if sample_data else None,
            "sample_data": sample_data
        }
    }
