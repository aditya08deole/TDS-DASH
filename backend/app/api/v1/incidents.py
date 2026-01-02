"""
Incident Detection and Response API
Emergency-ready infrastructure monitoring backend
"""

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional, Literal
from datetime import datetime, timedelta
from ..core.auth_middleware import verify_token

router = APIRouter()

# Types
IncidentSeverity = Literal['normal', 'degraded', 'critical', 'emergency']
IncidentTrend = Literal['worsening', 'stable', 'improving']
IncidentType = Literal['threshold_exceeded', 'device_offline', 'data_stale', 'communication_loss', 'sensor_failure']

# Threshold configurations (ppm)
THRESHOLDS = {
    'TDS': {'critical': 500, 'warning': 400, 'unit': 'ppm'},
    'Temperature': {'critical': 35, 'warning': 30, 'unit': '°C'},
    'pH': {'critical': 8.5, 'warning': 8.0, 'unit': 'pH'},
    'Turbidity': {'critical': 5, 'warning': 3, 'unit': 'NTU'}
}

DATA_STALE_THRESHOLD_MINUTES = 15
OFFLINE_THRESHOLD_MINUTES = 30

class Incident(BaseModel):
    id: str
    type: IncidentType
    severity: IncidentSeverity
    
    # Location and device
    locationKey: str
    locationName: str
    deviceId: str
    deviceName: str
    coordinates: Optional[List[float]] = None
    
    # Temporal
    startTime: str
    lastUpdate: str
    elapsedMinutes: int
    
    # Details
    title: str
    description: str
    parameter: Optional[str] = None
    currentValue: Optional[float] = None
    thresholdValue: Optional[float] = None
    unit: Optional[str] = None
    
    # Analysis
    trend: IncidentTrend
    confidence: int
    affectedCount: Optional[int] = None
    
    # Actions
    suggestedActions: List[str]
    priority: int
    
    # State
    acknowledged: bool
    acknowledgedBy: Optional[str] = None
    acknowledgedAt: Optional[str] = None

class IncidentSummary(BaseModel):
    totalIncidents: int
    criticalCount: int
    emergencyCount: int
    degradedCount: int
    affectedLocations: int
    affectedDevices: int
    mostSevere: Optional[Incident] = None
    oldestUnresolved: Optional[Incident] = None

class SystemState(BaseModel):
    mode: Literal['normal', 'incident', 'emergency']
    severity: IncidentSeverity
    activeIncidents: List[Incident]
    summary: IncidentSummary
    lastUpdate: str

def detect_threshold_incidents(devices_data: List[dict]) -> List[Incident]:
    """Detect threshold violations in sensor readings"""
    incidents = []
    now = datetime.now()
    
    for device in devices_data:
        device_id = device.get('id', '')
        device_name = device.get('name', 'Unknown Device')
        location = device.get('location', 'Unknown Location')
        coordinates = [device.get('position', {}).get('lat'), device.get('position', {}).get('lng')]
        
        # Check TDS reading
        tds = device.get('metrics', {}).get('tds', {}).get('value', 0)
        if tds > 0:
            threshold_config = THRESHOLDS['TDS']
            severity = None
            description = ""
            
            if tds >= threshold_config['critical']:
                severity = 'critical'
                description = f"TDS level of {tds:.1f} {threshold_config['unit']} exceeds critical threshold of {threshold_config['critical']} {threshold_config['unit']}. Immediate attention required."
            elif tds >= threshold_config['warning']:
                severity = 'degraded'
                description = f"TDS level of {tds:.1f} {threshold_config['unit']} exceeds warning threshold of {threshold_config['warning']} {threshold_config['unit']}. Monitor for escalation."
            
            if severity:
                # Determine trend
                trend = 'worsening' if tds > threshold_config['critical'] * 1.1 else 'stable'
                
                incidents.append(Incident(
                    id=f"threshold-{device_id}-TDS-{int(now.timestamp())}",
                    type='threshold_exceeded',
                    severity=severity,
                    locationKey=location.lower().replace(' ', '_'),
                    locationName=location,
                    deviceId=device_id,
                    deviceName=device_name,
                    coordinates=coordinates,
                    startTime=now.isoformat(),
                    lastUpdate=now.isoformat(),
                    elapsedMinutes=0,
                    title="TDS Above Safe Limit",
                    description=description,
                    parameter="TDS",
                    currentValue=tds,
                    thresholdValue=threshold_config['critical'] if severity == 'critical' else threshold_config['warning'],
                    unit=threshold_config['unit'],
                    trend=trend,
                    confidence=95,
                    suggestedActions=get_threshold_actions('TDS', severity),
                    priority=9 if severity == 'critical' else 6,
                    acknowledged=False
                ))
    
    return incidents

def detect_offline_incidents(devices_data: List[dict]) -> List[Incident]:
    """Detect offline or non-communicating devices"""
    incidents = []
    now = datetime.now()
    
    for device in devices_data:
        status = device.get('status', 'operational')
        if status == 'offline':
            device_id = device.get('id', '')
            device_name = device.get('name', 'Unknown Device')
            location = device.get('location', 'Unknown Location')
            coordinates = [device.get('position', {}).get('lat'), device.get('position', {}).get('lng')]
            
            # Estimate offline duration (in production, would track actual last-seen time)
            elapsed_minutes = 45  # Mock value
            
            severity = 'degraded'
            if elapsed_minutes > 60:
                severity = 'critical'
            if elapsed_minutes > 180:
                severity = 'emergency'
            
            incidents.append(Incident(
                id=f"offline-{device_id}-{int(now.timestamp())}",
                type='device_offline',
                severity=severity,
                locationKey=location.lower().replace(' ', '_'),
                locationName=location,
                deviceId=device_id,
                deviceName=device_name,
                coordinates=coordinates,
                startTime=(now - timedelta(minutes=elapsed_minutes)).isoformat(),
                lastUpdate=now.isoformat(),
                elapsedMinutes=elapsed_minutes,
                title="Device Communication Lost",
                description=f"{device_name} has been offline for {format_duration(elapsed_minutes)}. No data transmission detected.",
                trend='worsening' if elapsed_minutes > 120 else 'stable',
                confidence=100,
                suggestedActions=get_offline_actions(elapsed_minutes),
                priority=10 if severity == 'emergency' else 8 if severity == 'critical' else 5,
                acknowledged=False
            ))
    
    return incidents

def get_threshold_actions(parameter: str, severity: str) -> List[str]:
    """Get suggested actions for threshold violations"""
    base_actions = [
        f"Verify {parameter} sensor calibration",
        "Review recent water source changes",
        "Check for contamination upstream"
    ]
    
    if severity == 'critical':
        return [
            "IMMEDIATE: Notify water quality team",
            "IMMEDIATE: Consider suspending distribution",
            *base_actions,
            "Document readings for compliance report",
            "Prepare for escalation to supervisor"
        ]
    
    return [
        *base_actions,
        "Monitor for escalation over next 15 minutes",
        "Review historical trends for this location"
    ]

def get_offline_actions(elapsed_minutes: int) -> List[str]:
    """Get suggested actions for offline devices"""
    if elapsed_minutes > 180:
        return [
            "EMERGENCY: Dispatch field technician immediately",
            "Notify operations manager",
            "Activate backup monitoring if available",
            "Document outage in incident log",
            "Prepare manual sampling procedure"
        ]
    
    if elapsed_minutes > 60:
        return [
            "URGENT: Contact field maintenance team",
            "Check cellular/network connectivity",
            "Verify power supply status",
            "Review device logs for errors",
            "Prepare for manual inspection"
        ]
    
    return [
        "Check network connectivity status",
        "Attempt remote device restart",
        "Monitor for automatic reconnection",
        "Notify maintenance if offline exceeds 1 hour"
    ]

def format_duration(minutes: int) -> str:
    """Format duration in human-readable form"""
    if minutes < 60:
        return f"{minutes} minutes"
    hours = minutes // 60
    mins = minutes % 60
    return f"{hours}h {mins}m" if mins > 0 else f"{hours} hour{'s' if hours != 1 else ''}"

def calculate_summary(incidents: List[Incident]) -> IncidentSummary:
    """Calculate incident summary statistics"""
    critical_count = sum(1 for i in incidents if i.severity == 'critical')
    emergency_count = sum(1 for i in incidents if i.severity == 'emergency')
    degraded_count = sum(1 for i in incidents if i.severity == 'degraded')
    
    unique_locations = len(set(i.locationKey for i in incidents))
    unique_devices = len(set(i.deviceId for i in incidents))
    
    # Sort by severity and priority
    severity_order = {'emergency': 4, 'critical': 3, 'degraded': 2, 'normal': 1}
    sorted_by_severity = sorted(incidents, key=lambda i: (severity_order[i.severity], i.priority), reverse=True)
    
    # Sort by age
    sorted_by_age = sorted(incidents, key=lambda i: i.startTime)
    
    return IncidentSummary(
        totalIncidents=len(incidents),
        criticalCount=critical_count,
        emergencyCount=emergency_count,
        degradedCount=degraded_count,
        affectedLocations=unique_locations,
        affectedDevices=unique_devices,
        mostSevere=sorted_by_severity[0] if sorted_by_severity else None,
        oldestUnresolved=sorted_by_age[0] if sorted_by_age else None
    )

def determine_system_state(incidents: List[Incident]) -> tuple[Literal['normal', 'incident', 'emergency'], IncidentSeverity]:
    """Determine overall system state and severity"""
    if not incidents:
        return 'normal', 'normal'
    
    # Check for emergency
    if any(i.severity == 'emergency' for i in incidents):
        return 'emergency', 'emergency'
    
    # Check for critical
    if any(i.severity == 'critical' for i in incidents):
        return 'incident', 'critical'
    
    # Degraded
    if any(i.severity == 'degraded' for i in incidents):
        return 'incident', 'degraded'
    
    return 'normal', 'normal'

@router.get("/incidents/analyze", response_model=SystemState)
async def analyze_incidents(current_user: dict = Depends(verify_token)):
    """
    Comprehensive incident analysis endpoint
    Returns current system state with all active incidents
    """
    try:
        # Import here to avoid circular dependency
        from .devices import get_all_devices
        
        # Get current device data
        devices_data = await get_all_devices(current_user)
        
        # Detect incidents
        threshold_incidents = detect_threshold_incidents(devices_data)
        offline_incidents = detect_offline_incidents(devices_data)
        
        # Combine and sort by priority
        all_incidents = threshold_incidents + offline_incidents
        all_incidents.sort(key=lambda i: i.priority, reverse=True)
        
        # Calculate summary
        summary = calculate_summary(all_incidents)
        
        # Determine system state
        mode, severity = determine_system_state(all_incidents)
        
        return SystemState(
            mode=mode,
            severity=severity,
            activeIncidents=all_incidents,
            summary=summary,
            lastUpdate=datetime.now().isoformat()
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Incident analysis failed: {str(e)}")

@router.post("/incidents/{incident_id}/acknowledge")
async def acknowledge_incident(
    incident_id: str,
    current_user: dict = Depends(verify_token)
):
    """
    Acknowledge an incident
    In production, this would update persistent storage
    """
    username = current_user.get('username', 'Unknown')
    
    return {
        "success": True,
        "incident_id": incident_id,
        "acknowledged_by": username,
        "acknowledged_at": datetime.now().isoformat()
    }

@router.get("/incidents/history")
async def get_incident_history(
    limit: int = 50,
    current_user: dict = Depends(verify_token)
):
    """
    Get historical incidents
    In production, would query from database
    """
    return {
        "incidents": [],
        "total": 0,
        "message": "Historical incident tracking not yet implemented"
    }
