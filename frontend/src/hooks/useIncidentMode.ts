/**
 * Incident Mode Manager
 * 
 * Orchestrates incident mode activation, monitoring, and exit logic.
 * Integrates with incident store and automatically manages mode transitions.
 */

import { useEffect, useCallback } from 'react';
import { useIncidentModeStore } from '../store/useIncidentModeStore';
import { useIncidentStore } from '../store/useIncidentStore';
import { generateEmergencySummary } from '../utils/emergencySummaryGenerator';

export function useIncidentModeManager() {
  const { mode, checkAutoActivation, checkExitConditions, updateEmergencySummary, config } = useIncidentModeStore();
  const incidents = useIncidentStore(state => state.incidents);
  
  /**
   * Check for auto-activation conditions
   */
  const checkActivation = useCallback(() => {
    if (mode?.isActive) return; // Already active
    
    const criticalIncidents = incidents.filter(i => i.severity === 'critical' && i.status === 'active');
    const emergencyIncidents = incidents.filter(i => i.severity === 'emergency' && i.status === 'active');
    
    checkAutoActivation(criticalIncidents, emergencyIncidents);
  }, [mode?.isActive, incidents, checkAutoActivation]);
  
  /**
   * Update emergency summary for focused incident
   */
  const updateSummary = useCallback(() => {
    if (!mode?.isActive || !mode.focusedIncidentId) return;
    
    const focusedIncident = incidents.find(i => i.id === mode.focusedIncidentId);
    if (!focusedIncident) return;
    
    // TODO: Get device and location data from stores
    // For now, create a basic summary structure
    const summaryInput = {
      incident: {
        id: focusedIncident.id,
        title: focusedIncident.title,
        description: focusedIncident.description,
        severity: focusedIncident.severity as 'critical' | 'emergency',
        category: focusedIncident.category || 'general',
        startTime: focusedIncident.timestamp,
        deviceId: focusedIncident.deviceId || 'unknown',
        locationId: focusedIncident.locationId || 'unknown',
        currentValue: focusedIncident.value,
        thresholdValue: focusedIncident.threshold,
        trend: 'stable' as 'stable' | 'improving' | 'worsening'
      },
      device: {
        name: `Device ${focusedIncident.deviceId}`,
        type: 'Sensor',
        location: focusedIncident.location || 'Unknown Location'
      },
      location: {
        name: focusedIncident.location || 'Unknown Location',
        type: 'Facility',
        coordinates: undefined,
        population: undefined,
        criticalInfrastructure: focusedIncident.severity === 'emergency'
      },
      dataConfidence: {
        level: 85, // TODO: Get from confidence store
        state: 'live-verified',
        anomalies: [],
        lastVerified: new Date()
      },
      relatedIncidents: incidents
        .filter(i => i.id !== focusedIncident.id && i.status === 'active')
        .map(i => i.id)
    };
    
    const summary = generateEmergencySummary(summaryInput);
    updateEmergencySummary(summary);
  }, [mode, incidents, updateEmergencySummary]);
  
  /**
   * Check exit conditions
   */
  const checkExit = useCallback(() => {
    if (!mode?.isActive) return;
    
    checkExitConditions();
  }, [mode?.isActive, checkExitConditions]);
  
  // Monitor incidents for auto-activation
  useEffect(() => {
    checkActivation();
  }, [incidents, checkActivation]);
  
  // Update summary when focused incident changes
  useEffect(() => {
    if (mode?.isActive) {
      updateSummary();
    }
  }, [mode?.focusedIncidentId, incidents, updateSummary]);
  
  // Check exit conditions periodically
  useEffect(() => {
    if (!mode?.isActive) return;
    
    const interval = setInterval(() => {
      checkExit();
    }, 30000); // Every 30 seconds
    
    return () => clearInterval(interval);
  }, [mode?.isActive, checkExit]);
  
  return {
    isIncidentMode: mode?.isActive ?? false,
    incidentModeStatus: mode?.status ?? 'normal'
  };
}

/**
 * Manual Incident Mode Controls (for Admin/Supervisor)
 */
export function useIncidentModeControls() {
  const { activateIncidentMode, exitIncidentMode, setFocusedIncident, config } = useIncidentModeStore();
  
  const manualActivate = useCallback((reason: string, username: string, incidentId?: string) => {
    activateIncidentMode('manual-admin', reason, username, incidentId);
  }, [activateIncidentMode]);
  
  const manualExit = useCallback((username: string, notes?: string) => {
    if (config.requireAdminForManualExit) {
      // TODO: Check if user has admin role
      // For now, allow exit
    }
    exitIncidentMode('manual-acknowledgment', username, notes);
  }, [exitIncidentMode, config.requireAdminForManualExit]);
  
  const changeFocus = useCallback((incidentId: string) => {
    setFocusedIncident(incidentId);
  }, [setFocusedIncident]);
  
  return {
    manualActivate,
    manualExit,
    changeFocus
  };
}
