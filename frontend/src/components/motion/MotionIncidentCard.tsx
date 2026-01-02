/**
 * Motion-Enhanced Incident Card
 * Integrates severity-driven motion system
 */

import React, { useCallback } from 'react';
import { useIncidentMotion } from '../../services/motion/useMotion';
import { SeverityLevel, SEVERITY_COLORS } from '../../services/motion/severityMotion';
import { BaseIncident } from '../../utils/dataAggregation';
import { formatTimeAgo } from '../../utils/languageAdaptation';
import { useRoleDefinition } from '../../utils/stakeholderRoles';

interface MotionIncidentCardProps {
  incident: BaseIncident;
  isNew?: boolean;
  onAcknowledge?: (id: string) => void;
  onResolve?: (id: string) => void;
}

export const MotionIncidentCard: React.FC<MotionIncidentCardProps> = ({
  incident,
  isNew = false,
  onAcknowledge,
  onResolve
}) => {
  const roleDef = useRoleDefinition();
  
  // Map incident severity to motion system
  const severityLevel: SeverityLevel = incident.severity as SeverityLevel;
  
  // Get motion-enhanced ref
  const motionRef = useIncidentMotion(
    incident.id,
    severityLevel,
    incident.status,
    isNew
  );
  
  const handleAcknowledge = useCallback(() => {
    onAcknowledge?.(incident.id);
  }, [incident.id, onAcknowledge]);
  
  const handleResolve = useCallback(() => {
    onResolve?.(incident.id);
  }, [incident.id, onResolve]);
  
  const colors = SEVERITY_COLORS[severityLevel];
  
  return (
    <div
      ref={motionRef}
      className={`motion-incident-card severity-${severityLevel} status-${incident.status}`}
      style={{
        borderLeft: `4px solid ${colors.border}`,
        backgroundColor: colors.background,
        transition: 'transform 0.2s ease-out'
      }}
      data-incident-id={incident.id}
      data-severity={severityLevel}
      data-status={incident.status}
    >
      <div className="incident-header">
        <div className="severity-indicator">
          <span className={`severity-badge severity-${severityLevel}`}>
            {severityLevel.toUpperCase()}
          </span>
          {incident.status === 'acknowledged' && (
            <span className="status-badge acknowledged">✓ Acknowledged</span>
          )}
          {incident.status === 'resolved' && (
            <span className="status-badge resolved">✓ Resolved</span>
          )}
        </div>
        <span className="time-stamp">
          {formatTimeAgo(incident.detectedAt, roleDef.presentation.languageTone)}
        </span>
      </div>
      
      <div className="incident-body">
        <h3 className="incident-title">{incident.description}</h3>
        
        {incident.location && (
          <div className="location-info">
            <span className="location-icon">📍</span>
            <span className="location-name">{incident.location.name}</span>
            {incident.location.region && (
              <span className="location-region"> • {incident.location.region}</span>
            )}
          </div>
        )}
        
        {roleDef.capabilities.viewDeviceIdentifiers && incident.affectedDevices && (
          <div className="affected-devices">
            <strong>Affected:</strong> {incident.affectedDevices.length} device(s)
          </div>
        )}
        
        {roleDef.capabilities.viewConfidenceScores && incident.confidenceScore && (
          <div className="confidence-indicator">
            <span className="confidence-label">Confidence:</span>
            <span className="confidence-value">{incident.confidenceScore}%</span>
          </div>
        )}
        
        {roleDef.capabilities.viewOperatorNotes && incident.operatorNotes && incident.operatorNotes.length > 0 && (
          <div className="operator-notes">
            <strong>Notes:</strong>
            <ul>
              {incident.operatorNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      
      {roleDef.capabilities.acknowledgeIncidents && incident.status === 'active' && (
        <div className="incident-actions">
          <button 
            className="action-btn acknowledge-btn"
            onClick={handleAcknowledge}
          >
            Acknowledge
          </button>
          <button 
            className="action-btn resolve-btn"
            onClick={handleResolve}
          >
            Resolve
          </button>
        </div>
      )}
      
      {incident.status === 'acknowledged' && roleDef.capabilities.acknowledgeIncidents && (
        <div className="incident-actions">
          <button 
            className="action-btn resolve-btn"
            onClick={handleResolve}
          >
            Mark Resolved
          </button>
        </div>
      )}
    </div>
  );
};

/**
 * Motion-Enhanced Map Marker
 */
export const MotionMapMarker: React.FC<{
  incidentId: string;
  severity: SeverityLevel;
  status: 'active' | 'acknowledged' | 'resolved';
  position: { lat: number; lon: number };
  onClick?: () => void;
}> = ({ incidentId, severity, status, position, onClick }) => {
  const motionRef = useIncidentMotion(incidentId, severity, status, false);
  const colors = SEVERITY_COLORS[severity];
  
  return (
    <div
      ref={motionRef}
      className={`motion-map-marker severity-${severity} status-${status}`}
      style={{
        position: 'absolute',
        left: `${position.lon}px`,
        top: `${position.lat}px`,
        width: '20px',
        height: '20px',
        borderRadius: '50%',
        border: `3px solid ${colors.border}`,
        backgroundColor: colors.background,
        cursor: 'pointer',
        transform: 'translate(-50%, -50%)',
        zIndex: severity === 'emergency' ? 1000 : severity === 'critical' ? 900 : 800
      }}
      onClick={onClick}
      data-incident-id={incidentId}
    >
      <div className="marker-inner" style={{
        width: '100%',
        height: '100%',
        borderRadius: '50%',
        backgroundColor: colors.border
      }} />
    </div>
  );
};

/**
 * Motion-Enhanced Location Header
 * Pulses when location has critical incidents
 */
export const MotionLocationHeader: React.FC<{
  locationId: string;
  locationName: string;
  criticalCount: number;
  emergencyCount: number;
}> = ({ locationId, locationName, criticalCount, emergencyCount }) => {
  // Determine most severe status
  const hasCritical = criticalCount > 0 || emergencyCount > 0;
  const severity: SeverityLevel = emergencyCount > 0 ? 'emergency' : 'critical';
  
  const motionRef = useIncidentMotion(
    `location-${locationId}`,
    severity,
    hasCritical ? 'active' : 'resolved',
    false
  );
  
  if (!hasCritical) {
    return (
      <div className="location-header">
        <h2>{locationName}</h2>
        <span className="status-indicator normal">All Normal</span>
      </div>
    );
  }
  
  const colors = SEVERITY_COLORS[severity];
  
  return (
    <div
      ref={motionRef}
      className="location-header critical"
      style={{
        borderLeft: `6px solid ${colors.border}`,
        backgroundColor: colors.background,
        padding: '12px 16px',
        marginBottom: '16px',
        borderRadius: '6px'
      }}
      data-location-id={locationId}
    >
      <h2>{locationName}</h2>
      <div className="critical-indicators">
        {emergencyCount > 0 && (
          <span className="emergency-count">
            🚨 {emergencyCount} Emergency
          </span>
        )}
        {criticalCount > 0 && (
          <span className="critical-count">
            ⚠️ {criticalCount} Critical
          </span>
        )}
      </div>
    </div>
  );
};

export default MotionIncidentCard;
