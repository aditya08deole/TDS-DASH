/**
 * Incident Mode Types
 * 
 * Dedicated emergency mode for critical situations.
 * Optimized for 2 AM, high-stress, low-attention operation.
 */

export type IncidentModeStatus = 'normal' | 'incident' | 'critical-incident';

export type IncidentModeActivation = 
  | 'automatic-threshold'      // Triggered by severity
  | 'automatic-multiple'       // Multiple incidents
  | 'manual-admin'            // Admin activated
  | 'manual-supervisor';      // Supervisor activated

export type IncidentModeExit = 
  | 'all-resolved'            // All incidents resolved
  | 'manual-acknowledgment'   // Authorized user exited
  | 'severity-downgrade'      // No critical incidents remain
  | 'timeout';                // Auto-exit after duration

export interface IncidentModeState {
  isActive: boolean;
  status: IncidentModeStatus;
  
  // Activation details
  activatedAt: Date;
  activatedBy: string;
  activationTrigger: IncidentModeActivation;
  activationReason: string;
  
  // Current focus
  focusedIncidentId: string | null;
  affectedLocationIds: string[];
  affectedDeviceIds: string[];
  
  // Operator guidance
  primaryGuidance: string;
  suggestedActions: string[];
  dataConfidenceWarning?: string;
  
  // Visual state
  mapFocused: boolean;
  autoRefreshEnabled: boolean;
  notificationsSupressed: boolean;
  
  // Exit tracking
  canExit: boolean;
  exitConditions: {
    allIncidentsResolved: boolean;
    criticalIncidentsCleared: boolean;
    manualAcknowledgmentRequired: boolean;
  };
  
  // History
  previousExits: IncidentModeExitRecord[];
  totalActivations: number;
  avgDuration: number;
}

export interface IncidentModeExitRecord {
  exitedAt: Date;
  exitedBy: string;
  exitTrigger: IncidentModeExit;
  duration: number;
  incidentsResolved: number;
  notes?: string;
}

export interface IncidentModeConfig {
  // Activation thresholds
  autoActivateOnSeverity: 'critical' | 'emergency';
  autoActivateOnMultiple: number; // Number of incidents
  requireAdminForManualExit: boolean;
  
  // Visual behavior
  usePulsing: boolean;
  pulseSpeed: 'slow' | 'medium' | 'fast';
  increaseTextSize: boolean;
  hideSecondaryUI: boolean;
  
  // Auto-exit
  enableAutoExit: boolean;
  autoExitDelay: number; // Minutes after resolution
  
  // Notifications
  suppressNonCriticalAlerts: boolean;
  notifyOnActivation: boolean;
  notifyOnExit: boolean;
}

export const DEFAULT_INCIDENT_MODE_CONFIG: IncidentModeConfig = {
  autoActivateOnSeverity: 'emergency',
  autoActivateOnMultiple: 3,
  requireAdminForManualExit: true,
  usePulsing: true,
  pulseSpeed: 'slow',
  increaseTextSize: true,
  hideSecondaryUI: true,
  enableAutoExit: true,
  autoExitDelay: 30,
  suppressNonCriticalAlerts: true,
  notifyOnActivation: true,
  notifyOnExit: true
};

/**
 * Incident Summary for Emergency Mode
 */
export interface EmergencyIncidentSummary {
  // Primary information (above the fold)
  whatIsWrong: string;              // Plain language description
  whereIsIt: {
    locationName: string;
    physicalContext: string;        // "Water treatment plant, Sector 3"
    coordinates?: [number, number];
    affectedRadius?: number;        // meters
  };
  howSevere: {
    level: 'critical' | 'emergency';
    scope: string;                  // "3 devices, 150k population affected"
    impactDescription: string;      // "Water quality below safe limits"
  };
  sinceWhen: {
    startTime: Date;
    elapsedTime: string;            // "52 minutes"
    trendSummary: string;           // "Worsening - values declining steadily"
  };
  
  // Operator guidance (below primary info)
  whatThisMeans: string;            // Neutral operational explanation
  suggestedNextSteps: string[];     // Concrete actions
  
  // Data confidence (critical for decisions)
  dataConfidence: {
    level: number;                  // 0-100
    warning?: string;               // "Low confidence: possible sensor fault"
    lastVerifiedAt?: Date;
    useWithCaution: boolean;
  };
  
  // Related information
  relatedIncidents: string[];       // IDs of related incidents
  affectedPopulation?: number;
  regulatoryImplications?: string;
}

/**
 * Incident Mode Layout State
 */
export interface IncidentModeLayout {
  // Panel visibility
  showIncidentSummary: boolean;
  showAffectedDevicesOnly: boolean;
  showMapView: boolean;
  showTimeline: boolean;
  
  // Hidden in incident mode
  hideAnalytics: boolean;
  hideConfiguration: boolean;
  hideSecondaryNav: boolean;
  hideNonCriticalAlerts: boolean;
  
  // Visual enhancements
  enlargeText: boolean;
  increasedContrast: boolean;
  reducedMotion: boolean;
  focusedPalette: boolean;
}
