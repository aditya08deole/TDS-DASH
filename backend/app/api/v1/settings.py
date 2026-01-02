"""
Settings API - Global Calibration Management
Stores settings in JSON file for cross-device sync
RBAC: Admin-only for modifications
"""
from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from datetime import datetime
import json
import os
from pathlib import Path
from ...core.permissions import require_permission, Permission

router = APIRouter()

# Settings file path
SETTINGS_FILE = Path(__file__).parent.parent.parent.parent / "data" / "settings.json"

# Ensure directory exists
SETTINGS_FILE.parent.mkdir(parents=True, exist_ok=True)

class SystemSettings(BaseModel):
    tdsThreshold: float = 150
    tempThreshold: float = 35
    alertEmail: str = ""
    refreshInterval: int = 3000
    lastModified: str = None
    modifiedBy: str = "system"

DEFAULT_SETTINGS = SystemSettings(lastModified=datetime.now().isoformat())

def load_settings() -> SystemSettings:
    """Load settings from JSON file"""
    try:
        if SETTINGS_FILE.exists():
            with open(SETTINGS_FILE, 'r') as f:
                data = json.load(f)
                return SystemSettings(**data)
        else:
            # Create default settings file if it doesn't exist
            save_settings(DEFAULT_SETTINGS)
            return DEFAULT_SETTINGS
    except Exception as e:
        print(f"Error loading settings: {e}")
        return DEFAULT_SETTINGS

def save_settings(settings: SystemSettings):
    """
    Save settings to JSON file
    This overwrites the entire file - old settings are deleted/replaced
    Works on Vercel deployment for global cross-device sync
    """
    try:
        # Ensure directory exists
        SETTINGS_FILE.parent.mkdir(parents=True, exist_ok=True)
        
        # Write entire settings object (overwrites previous file completely)
        with open(SETTINGS_FILE, 'w') as f:
            json.dump(settings.dict(), f, indent=2)
    except Exception as e:
        print(f"Error saving settings: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to save settings: {str(e)}")

@router.get("/settings")
async def get_settings():
    """Get current system settings"""
    settings = load_settings()
    return {
        "status": "success",
        "settings": settings.dict()
    }

@router.post("/settings")
@require_permission(Permission.CONFIGURE_SETTINGS)
async def update_settings(request: Request, settings: SystemSettings):
    """Update system settings (Admin only)"""
    try:
        # Get user from request state
        user = getattr(request.state, 'user', {})
        username = user.get('username', 'unknown')
        
        # Add timestamp, modifier info and save
        settings.lastModified = datetime.now().isoformat()
        settings.modifiedBy = username
        save_settings(settings)
        
        return {
            "status": "success",
            "message": "Settings updated successfully",
            "settings": settings.dict()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/settings/reset")
async def reset_settings():
    """Reset settings to defaults"""
    try:
        default = DEFAULT_SETTINGS.copy()
        default.lastModified = datetime.now().isoformat()
        save_settings(default)
        
        return {
            "status": "success",
            "message": "Settings reset to defaults",
            "settings": default.dict()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
