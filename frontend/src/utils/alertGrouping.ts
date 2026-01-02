import { Incident, Alert, EscalationEvent, IncidentLifecycle, IncidentSeverity } from '../types/incident';

/**
 * Alert Grouping and Incident Consolidation Engine
 * Prevents alert fatigue by intelligently grouping related alerts into incidents
 */

interface GroupingConfig {
  // Time window for grouping alerts (minutes)
  groupingWindow: number;
  // Maximum alerts before forcing consolidation
  maxAlertsPerIncident: number;
  // Minimum time between duplicate alerts (seconds)
  deduplicationWindow: number;
}

const DEFAULT_CONFIG: GroupingConfig = {
  groupingWindow: 30,
  maxAlertsPerIncident: 50,
  deduplicationWindow: 60
};

/**
 * Determines if a new alert should be grouped with an existing incident
 */
export function shouldGroupAlert(
  alert: Alert,
  incident: Incident,
  config: GroupingConfig = DEFAULT_CONFIG
): boolean {
  // Same device - always group
  if (alert.deviceId === incident.deviceId) {
    return true;
  }
  
  // Same location and similar type - group if within time window
  if (alert.timestamp) {
    const alertTime = new Date(alert.timestamp);
    const incidentTime = new Date(incident.startTime);
    const minutesDiff = (alertTime.getTime() - incidentTime.getTime()) / 60000;
    
    if (minutesDiff <= config.groupingWindow) {
      return true;
    }
  }
  
  return false;
}

/**
 * Checks if an alert is a duplicate of recent alerts
 */
export function isDuplicateAlert(
  alert: Alert,
  recentAlerts: Alert[],
  config: GroupingConfig = DEFAULT_CONFIG
): boolean {
  const alertTime = new Date(alert.timestamp);
  
  return recentAlerts.some(existing => {
    const existingTime = new Date(existing.timestamp);
    const secondsDiff = (alertTime.getTime() - existingTime.getTime()) / 1000;
    
    return (
      existing.deviceId === alert.deviceId &&
      existing.parameter === alert.parameter &&
      Math.abs(existing.value || 0 - (alert.value || 0)) < 5 && // Value change < 5 units
      secondsDiff <= config.deduplicationWindow
    );
  });
}

/**
 * Consolidates a new alert into an existing incident
 */
export function consolidateAlert(
  incident: Incident,
  alert: Alert
): Incident {
  const updatedAlerts = [...incident.relatedAlerts, alert];
  const alertCount = incident.alertCount + 1;
  
  // Determine if suppression should be applied
  const shouldSuppress = alertCount > 5; // Suppress notifications after 5 alerts
  
  return {
    ...incident,
    alertCount,
    relatedAlerts: updatedAlerts,
    lastAlertAt: alert.timestamp,
    lastUpdate: new Date().toISOString(),
    notificationsSuppressed: shouldSuppress,
    suppressionReason: shouldSuppress 
      ? `Notifications suppressed after ${alertCount} alerts. Incident remains active.`
      : undefined
  };
}

/**
 * Creates a new incident from an alert
 */
export function createIncidentFromAlert(
  alert: Alert,
  deviceInfo: {
    deviceName: string;
    locationKey: string;
    locationName: string;
    coordinates?: [number, number];
  },
  type: Incident['type'],
  description: string,
  suggestedActions: string[]
): Incident {
  const now = new Date().toISOString();
  
  return {
    id: `incident-${alert.id}`,
    type,
    severity: mapAlertSeverityToIncident(alert.severity),
    lifecycle: 'detected',
    locationKey: deviceInfo.locationKey,
    locationName: deviceInfo.locationName,
    deviceId: alert.deviceId,
    deviceName: deviceInfo.deviceName,
    coordinates: deviceInfo.coordinates,
    startTime: alert.timestamp,
    detectedAt: alert.timestamp,
    lastUpdate: now,
    elapsedMinutes: 0,
    title: generateIncidentTitle(alert, type),
    description,
    parameter: alert.parameter,
    currentValue: alert.value,
    thresholdValue: undefined,
    unit: undefined,
    trend: 'stable',
    confidence: 95,
    suggestedActions,
    priority: calculateInitialPriority(alert.severity),
    acknowledged: false,
    escalationLevel: 0,
    escalationHistory: [],
    alertCount: 1,
    relatedAlerts: [alert],
    lastAlertAt: alert.timestamp,
    notificationsSuppressed: false
  };
}

/**
 * Progressive escalation based on duration and conditions
 */
export function evaluateEscalation(incident: Incident): {
  shouldEscalate: boolean;
  newLevel: number;
  reason: string;
  triggerType: EscalationEvent['triggerType'];
} {
  const now = new Date();
  const startTime = new Date(incident.startTime);
  const elapsedMinutes = (now.getTime() - startTime.getTime()) / 60000;
  
  // Escalation rules based on duration
  const durationRules = [
    { minutes: 30, level: 1, reason: 'Incident active for 30+ minutes without resolution' },
    { minutes: 60, level: 2, reason: 'Incident active for 1+ hour, requires immediate attention' },
    { minutes: 120, level: 3, reason: 'Critical: Incident active for 2+ hours' }
  ];
  
  for (const rule of durationRules.reverse()) {
    if (elapsedMinutes >= rule.minutes && incident.escalationLevel < rule.level) {
      return {
        shouldEscalate: true,
        newLevel: rule.level,
        reason: rule.reason,
        triggerType: 'duration'
      };
    }
  }
  
  // Escalation based on alert frequency (spreading problem)
  if (incident.alertCount > 20 && incident.escalationLevel === 0) {
    return {
      shouldEscalate: true,
      newLevel: 1,
      reason: 'High alert frequency indicates worsening condition',
      triggerType: 'spread'
    };
  }
  
  return {
    shouldEscalate: false,
    newLevel: incident.escalationLevel,
    reason: '',
    triggerType: 'duration'
  };
}

/**
 * Applies escalation to an incident
 */
export function escalateIncident(
  incident: Incident,
  escalation: ReturnType<typeof evaluateEscalation>
): Incident {
  if (!escalation.shouldEscalate) return incident;
  
  const now = new Date().toISOString();
  const escalationEvent: EscalationEvent = {
    timestamp: now,
    fromLevel: incident.escalationLevel,
    toLevel: escalation.newLevel,
    reason: escalation.reason,
    triggerType: escalation.triggerType
  };
  
  // Increase severity on escalation
  let newSeverity = incident.severity;
  if (escalation.newLevel >= 2 && incident.severity === 'warning') {
    newSeverity = 'critical';
  } else if (escalation.newLevel >= 3) {
    newSeverity = 'emergency';
  }
  
  return {
    ...incident,
    lifecycle: 'escalated',
    escalationLevel: escalation.newLevel,
    lastEscalatedAt: now,
    escalationHistory: [...incident.escalationHistory, escalationEvent],
    severity: newSeverity,
    priority: Math.min(10, incident.priority + escalation.newLevel),
    lastUpdate: now
  };
}

/**
 * Determines lifecycle transition based on conditions
 */
export function updateLifecycle(incident: Incident): IncidentLifecycle {
  if (incident.lifecycle === 'resolved') return 'resolved';
  
  if (incident.acknowledged && incident.escalationLevel === 0) {
    return 'acknowledged';
  }
  
  if (incident.escalationLevel > 0) {
    return 'escalated';
  }
  
  const elapsedMinutes = (new Date().getTime() - new Date(incident.startTime).getTime()) / 60000;
  if (elapsedMinutes > 10) {
    return 'ongoing';
  }
  
  return 'detected';
}

// Helper functions

function mapAlertSeverityToIncident(severity: Alert['severity']): IncidentSeverity {
  const mapping: Record<Alert['severity'], IncidentSeverity> = {
    informational: 'informational',
    warning: 'warning',
    critical: 'critical',
    emergency: 'emergency'
  };
  return mapping[severity];
}

function generateIncidentTitle(alert: Alert, type: Incident['type']): string {
  const titles: Record<Incident['type'], string> = {
    threshold_exceeded: `${alert.parameter || 'Parameter'} Threshold Exceeded`,
    device_offline: 'Device Communication Lost',
    data_stale: 'Data Collection Stalled',
    communication_loss: 'Network Communication Failure',
    sensor_failure: 'Sensor Malfunction Detected'
  };
  return titles[type];
}

function calculateInitialPriority(severity: Alert['severity']): number {
  const priorities: Record<Alert['severity'], number> = {
    informational: 2,
    warning: 5,
    critical: 8,
    emergency: 10
  };
  return priorities[severity];
}

/**
 * Rate limiting check for notifications
 */
export function shouldSendNotification(
  incident: Incident,
  lastNotificationTime?: Date
): { send: boolean; reason?: string } {
  // Always notify on first detection
  if (incident.alertCount === 1) {
    return { send: true };
  }
  
  // Suppress if explicitly marked
  if (incident.notificationsSuppressed) {
    return { 
      send: false, 
      reason: incident.suppressionReason || 'Notifications suppressed for this incident'
    };
  }
  
  // Rate limit: No more than one notification per 15 minutes for ongoing incidents
  if (lastNotificationTime) {
    const minutesSinceLastNotification = (Date.now() - lastNotificationTime.getTime()) / 60000;
    if (minutesSinceLastNotification < 15) {
      return { 
        send: false, 
        reason: `Rate limited: Last notification sent ${Math.floor(minutesSinceLastNotification)} minutes ago`
      };
    }
  }
  
  // Always notify on escalation
  if (incident.lifecycle === 'escalated' && incident.escalationHistory.length > 0) {
    const lastEscalation = incident.escalationHistory[incident.escalationHistory.length - 1];
    const escalationAge = (Date.now() - new Date(lastEscalation.timestamp).getTime()) / 1000;
    if (escalationAge < 60) { // Within last minute
      return { send: true, reason: 'Incident escalated' };
    }
  }
  
  return { send: true };
}
