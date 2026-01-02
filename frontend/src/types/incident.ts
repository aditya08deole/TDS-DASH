/**
 * Incident Response System Types
 * 2 AM Emergency-Ready Infrastructure
 */

import { DataConfidenceAssessment, DetectedAnomaly } from './dataConfidence';

export type IncidentSeverity = 'informational' | 'warning' | 'critical' | 'emergency';
export type IncidentTrend = 'worsening' | 'stable' | 'improving';
export type IncidentType = 'threshold_exceeded' | 'device_offline' | 'data_stale' | 'communication_loss' | 'sensor_failure';
export type IncidentLifecycle = 'detected' | 'ongoing' | 'escalated' | 'acknowledged' | 'resolved';
export type AlertSeverity = 'informational' | 'warning' | 'critical' | 'emergency';

/**
 * Data confidence context for incidents
 */
export interface IncidentDataConfidence {
  confidenceLevel: number;              // 0-100
  confidenceLabel: string;              // "High confidence", "Low confidence: possible sensor fault"
  shouldAutoEscalate: boolean;          // Whether to auto-escalate based on data quality
  advisoryNote?: string;                // Warning about data quality
  dataAnomalies: DetectedAnomaly[];     // Detected issues with the data
  isPossibleSensorFault: boolean;       // Flag for sensor issues
  lastVerifiedValue?: number;           // Last known good value
  lastVerifiedAt?: string;              // When it was verified
}

export interface Incident {
  id: string;
  type: IncidentType;
  severity: IncidentSeverity;
  
  // Location and device info
  locationKey: string;
  locationName: string;
  deviceId: string;
  deviceName: string;
  coordinates?: [number, number];
  
  // Temporal data
  startTime: string;
  lastUpdate: string;
  elapsedMinutes: number;
  
  // Incident details
  title: string;
  description: string;
  parameter?: string; // e.g., "TDS", "Temperature"
  currentValue?: number;
  thresholdValue?: number;
  unit?: string;
  
  // Analysis
  trend: IncidentTrend;
  confidence: number; // 0-100
  affectedCount?: number; // Number of devices/locations affected
  
  // Data confidence integration
  dataConfidence?: IncidentDataConfidence;
  
  // Action guidance
  suggestedActions: string[];
  priority: number; // 1-10, 10 being highest
  
  // Lifecycle
  lifecycle: IncidentLifecycle;
  detectedAt: string;
  resolvedAt?: string;
  
  // Acknowledgment
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  acknowledgedNotes?: string;
  
  // Escalation
  escalationLevel: number; // 0 = initial, 1+ = escalated
  lastEscalatedAt?: string;
  escalationHistory: EscalationEvent[];
  
  // Alert grouping
  alertCount: number; // Number of alerts consolidated into this incident
  relatedAlerts: Alert[];
  lastAlertAt: string;
  
  // Suppression
  notificationsSuppressed: boolean;
  suppressionReason?: string;
}

export interface IncidentSummary {
  totalIncidents: number;
  criticalCount: number;
  emergencyCount: number;
  degradedCount: number;
  affectedLocations: number;
  affectedDevices: number;
  mostSevere: Incident | null;
  oldestUnresolved: Incident | null;
}

export interface SystemState {
  mode: 'normal' | 'incident' | 'emergency';
  severity: IncidentSeverity;
  activeIncidents: Incident[];
  summary: IncidentSummary;
  lastUpdate: string;
}

export interface Alert {
  id: string;
  timestamp: string;
  severity: AlertSeverity;
  message: string;
  deviceId: string;
  parameter?: string;
  value?: number;
  suppressed: boolean;
}

export interface EscalationEvent {
  timestamp: string;
  fromLevel: number;
  toLevel: number;
  reason: string;
  triggerType: 'duration' | 'severity_increase' | 'spread' | 'manual';
}

export interface IncidentNote {
  id: string;
  timestamp: string;
  author: string;
  content: string;
  type: 'acknowledgment' | 'investigation' | 'action_taken' | 'resolution';
}

export interface EscalationRule {
  name: string;
  condition: {
    minDuration?: number; // minutes
    severityIncrease?: boolean;
    spreadThreshold?: number; // number of additional devices
  };
  action: {
    escalateLevel: number;
    notifyAdditional?: string[];
  };
}

export interface ActionGuidance {
  title: string;
  description: string;
  steps: string[];
  urgency: 'immediate' | 'soon' | 'routine';
  requiresExpertise: boolean;
  estimatedTime: string;
}
