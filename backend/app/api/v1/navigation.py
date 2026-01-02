"""
Navigation API - Location hierarchy and device discovery endpoints
Provides organized access to infrastructure for efficient navigation
"""

from fastapi import APIRouter, HTTPException, Depends, Query
from pydantic import BaseModel
from typing import List, Optional, Dict
from collections import defaultdict
from datetime import datetime

from ...core.permissions import get_current_user, Permission
from ...models.device import Device, DeviceType, DeviceStatus
from ...models.device_db import DeviceDatabase

router = APIRouter(prefix="/navigation", tags=["navigation"])
db = DeviceDatabase()


# ============================================================================
# Response Models
# ============================================================================

class DeviceSummary(BaseModel):
    """Lightweight device info for navigation lists"""
    id: str
    name: str
    type: str
    status: str
    device_id: str
    last_seen: Optional[str]
    is_validated: bool


class LocationSummary(BaseModel):
    """Location group with device statistics"""
    location_name: str
    location_key: str  # Normalized key for grouping
    device_count: int
    status_distribution: Dict[str, int]
    center_position: Dict[str, float]  # Average lat/lng
    devices: List[DeviceSummary]
    has_alerts: bool
    has_critical: bool


class NavigationHierarchy(BaseModel):
    """Complete navigation structure"""
    total_locations: int
    total_devices: int
    locations: List[LocationSummary]


class DeviceDetail(BaseModel):
    """Full device information for detail dashboard"""
    id: str
    name: str
    type: str
    status: str
    position: Dict[str, float]
    location_description: Optional[str]
    metadata: dict
    thingspeak: dict
    thresholds: dict
    audit: dict
    is_validated: bool
    validation_errors: List[str]
    last_validation_attempt: Optional[str]
    is_enabled: bool
    last_seen: Optional[str]
    current_metrics: Optional[dict] = None  # Will be populated from ThingSpeak


# ============================================================================
# Helper Functions
# ============================================================================

def normalize_location_name(location: str) -> str:
    """
    Normalize location description to create consistent grouping keys
    Extracts primary location identifier from full description
    """
    if not location:
        return "Unassigned Location"
    
    # Take first significant part (before comma, dash, or 'at')
    parts = location.split(',')[0].split('-')[0].split(' at ')[0].strip()
    return parts if parts else location


def calculate_center_position(devices: List[Device]) -> Dict[str, float]:
    """Calculate geographic center of device cluster"""
    if not devices:
        return {"lat": 0.0, "lng": 0.0}
    
    avg_lat = sum(d.position.lat for d in devices) / len(devices)
    avg_lng = sum(d.position.lng for d in devices) / len(devices)
    return {"lat": round(avg_lat, 6), "lng": round(avg_lng, 6)}


def get_status_distribution(devices: List[Device]) -> Dict[str, int]:
    """Count devices by status"""
    distribution = defaultdict(int)
    for device in devices:
        distribution[device.status] = distribution.get(device.status, 0) + 1
    return dict(distribution)


# ============================================================================
# Navigation Endpoints
# ============================================================================

@router.get("/hierarchy", response_model=NavigationHierarchy)
async def get_navigation_hierarchy(
    search: Optional[str] = Query(None, description="Search locations or device names"),
    status_filter: Optional[str] = Query(None, description="Filter by device status"),
    user: dict = Depends(get_current_user)
):
    """
    Get complete location/device hierarchy for navigation
    Organizes devices by location for efficient discovery
    """
    try:
        # Viewers only see enabled devices, admins see all
        include_disabled = Permission.MANAGE_DEVICES.value in user.get("permissions", [])
        devices = db.get_all_devices(include_disabled=include_disabled)
        
        # Apply search filter
        if search:
            search_lower = search.lower()
            devices = [
                d for d in devices 
                if search_lower in d.name.lower() 
                or search_lower in d.metadata.device_id.lower()
                or (d.location_description and search_lower in d.location_description.lower())
            ]
        
        # Apply status filter
        if status_filter:
            devices = [d for d in devices if d.status == status_filter]
        
        # Group devices by location
        location_groups = defaultdict(list)
        for device in devices:
            location_key = normalize_location_name(device.location_description)
            location_groups[location_key].append(device)
        
        # Build location summaries
        locations = []
        for location_key, location_devices in sorted(location_groups.items()):
            # Create device summaries
            device_summaries = [
                DeviceSummary(
                    id=d.id,
                    name=d.name,
                    type=d.type,
                    status=d.status,
                    device_id=d.metadata.device_id,
                    last_seen=d.last_seen,
                    is_validated=d.is_validated
                )
                for d in sorted(location_devices, key=lambda x: x.name)
            ]
            
            # Calculate statistics
            status_dist = get_status_distribution(location_devices)
            has_critical = any(d.status == DeviceStatus.CRITICAL for d in location_devices)
            has_alerts = any(
                d.status in [DeviceStatus.WARNING, DeviceStatus.CRITICAL, DeviceStatus.OFFLINE] 
                for d in location_devices
            )
            
            locations.append(LocationSummary(
                location_name=location_key,
                location_key=location_key.lower().replace(" ", "_"),
                device_count=len(location_devices),
                status_distribution=status_dist,
                center_position=calculate_center_position(location_devices),
                devices=device_summaries,
                has_alerts=has_alerts,
                has_critical=has_critical
            ))
        
        return NavigationHierarchy(
            total_locations=len(locations),
            total_devices=len(devices),
            locations=locations
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load navigation hierarchy: {str(e)}")


@router.get("/locations/{location_key}")
async def get_location_details(
    location_key: str,
    user: dict = Depends(get_current_user)
):
    """
    Get detailed information for a specific location
    Returns all devices at that location with aggregated metrics
    """
    try:
        include_disabled = Permission.MANAGE_DEVICES.value in user.get("permissions", [])
        all_devices = db.get_all_devices(include_disabled=include_disabled)
        
        # Find devices matching this location
        location_devices = []
        for device in all_devices:
            normalized = normalize_location_name(device.location_description)
            if normalized.lower().replace(" ", "_") == location_key.lower():
                location_devices.append(device)
        
        if not location_devices:
            raise HTTPException(status_code=404, detail="Location not found or no devices at this location")
        
        return {
            "location_name": normalize_location_name(location_devices[0].location_description),
            "location_key": location_key,
            "device_count": len(location_devices),
            "status_distribution": get_status_distribution(location_devices),
            "center_position": calculate_center_position(location_devices),
            "devices": [
                {
                    "id": d.id,
                    "name": d.name,
                    "type": d.type,
                    "status": d.status,
                    "position": {"lat": d.position.lat, "lng": d.position.lng},
                    "device_id": d.metadata.device_id,
                    "last_seen": d.last_seen,
                    "is_validated": d.is_validated,
                    "thresholds": d.thresholds
                }
                for d in sorted(location_devices, key=lambda x: x.name)
            ]
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load location details: {str(e)}")


@router.get("/devices/{device_id}", response_model=DeviceDetail)
async def get_device_detail(
    device_id: str,
    user: dict = Depends(get_current_user)
):
    """
    Get comprehensive device information for detail dashboard
    Includes configuration, status, and real-time metrics
    """
    try:
        device = db.get_device(device_id)
        
        if not device:
            raise HTTPException(status_code=404, detail="Device not found")
        
        # Permission check: viewers cannot see disabled devices
        is_admin = Permission.MANAGE_DEVICES.value in user.get("permissions", [])
        if not device.is_enabled and not is_admin:
            raise HTTPException(status_code=404, detail="Device not found")
        
        return DeviceDetail(
            id=device.id,
            name=device.name,
            type=device.type,
            status=device.status,
            position={"lat": device.position.lat, "lng": device.position.lng},
            location_description=device.location_description,
            metadata={
                "device_id": device.metadata.device_id,
                "sim_number": device.metadata.sim_number,
                "install_date": device.metadata.install_date,
                "last_maintenance": device.metadata.last_maintenance,
                "firmware_version": device.metadata.firmware_version,
                "hardware_revision": device.metadata.hardware_revision
            },
            thingspeak={
                "channel_id": device.thingspeak.channel_id,
                "read_api_key": device.thingspeak.read_api_key,
                "field_tds": device.thingspeak.field_tds,
                "field_temperature": device.thingspeak.field_temperature,
                "field_voltage": device.thingspeak.field_voltage
            },
            thresholds=device.thresholds,
            audit={
                "created_by": device.audit.created_by,
                "created_at": device.audit.created_at,
                "modified_by": device.audit.modified_by,
                "modified_at": device.audit.modified_at,
                "disabled_by": device.audit.disabled_by,
                "disabled_at": device.audit.disabled_at,
                "disabled_reason": device.audit.disabled_reason
            },
            is_validated=device.is_validated,
            validation_errors=device.validation_errors,
            last_validation_attempt=device.last_validation_attempt,
            is_enabled=device.is_enabled,
            last_seen=device.last_seen,
            current_metrics=None  # TODO: Fetch from ThingSpeak in future enhancement
        )
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load device details: {str(e)}")


@router.get("/search")
async def search_assets(
    q: str = Query(..., min_length=1, description="Search query"),
    user: dict = Depends(get_current_user)
):
    """
    Fast search across all locations and devices
    Returns matching results grouped by type
    """
    try:
        include_disabled = Permission.MANAGE_DEVICES.value in user.get("permissions", [])
        devices = db.get_all_devices(include_disabled=include_disabled)
        
        query_lower = q.lower()
        
        # Search devices
        matching_devices = [
            {
                "id": d.id,
                "name": d.name,
                "type": d.type,
                "status": d.status,
                "device_id": d.metadata.device_id,
                "location": normalize_location_name(d.location_description),
                "match_reason": "name" if query_lower in d.name.lower() else "device_id"
            }
            for d in devices
            if query_lower in d.name.lower() or query_lower in d.metadata.device_id.lower()
        ]
        
        # Search locations
        location_names = set()
        for d in devices:
            loc = normalize_location_name(d.location_description)
            if query_lower in loc.lower():
                location_names.add(loc)
        
        matching_locations = [
            {
                "location_name": loc,
                "location_key": loc.lower().replace(" ", "_")
            }
            for loc in location_names
        ]
        
        return {
            "query": q,
            "locations": matching_locations,
            "devices": matching_devices[:20],  # Limit to top 20
            "total_matches": len(matching_locations) + len(matching_devices)
        }
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Search failed: {str(e)}")
