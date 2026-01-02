/**
 * Incident Type Distinction System
 * 
 * CRITICAL: Clearly differentiate between:
 * 1. Environmental Incidents (real-world issues: flooding, high TDS, etc.)
 * 2. Platform Issues (monitoring system problems: data unavailable, service down, etc.)
 * 
 * Operators must NEVER confuse a platform failure with an environmental emergency
 * 
 * Visual indicators prevent confusion:
 * - Environmental incidents: Traditional severity colors (red/yellow)
 * - Platform issues: Blue/purple palette (distinct from environmental)
 * 
 * When platform is impaired, confidence in environmental incident detection drops
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Incident Type
 */
export type IncidentType = 
  | 'environmental'   // Real-world environmental issue
  | 'platform';       // Monitoring platform issue

/**
 * Incident Category Details
 */
export interface IncidentCategory {
  type: IncidentType;
  
  // Visual Identity (MUST be distinct)
  colorPalette: {
    critical: string;
    major: string;
    minor: string;
    warning: string;
  };
  iconSet: {
    critical: string;
    major: string;
    minor: string;
    warning: string;
  };
  
  // Labels
  labelPrefix: string;  // "ENV-" or "SYS-"
  displayName: string;
  
  // Behavior
  triggersEmergencyMode: boolean;
  affectsDataConfidence: boolean;
  requiresFieldResponse: boolean;
}

/**
 * Incident Confidence Adjustment
 * Platform issues reduce confidence in environmental incident detection
 */
export interface IncidentConfidenceAdjustment {
  originalConfidence: number;
  adjustedConfidence: number;
  adjustmentReason: string;
  platformIssues: string[];
}

/**
 * Incident Classification
 */
export interface IncidentClassification {
  incidentId: string;
  type: IncidentType;
  severity: 'critical' | 'major' | 'minor' | 'warning';
  
  // Display
  label: string;
  color: string;
  icon: string;
  
  // Confidence (for environmental incidents)
  confidence?: IncidentConfidenceAdjustment;
  
  // Platform impact warning
  platformImpactWarning?: string;
}

/**
 * Incident Type Distinction Store
 */
interface IncidentTypeDistinctionStore {
  // Category definitions
  categories: Map<IncidentType, IncidentCategory>;
  
  // Active incidents tracking
  activeIncidents: Map<string, IncidentClassification>;
  
  // Methods
  classifyIncident: (
    incidentId: string,
    type: IncidentType,
    severity: 'critical' | 'major' | 'minor' | 'warning',
    originalConfidence?: number
  ) => IncidentClassification;
  
  adjustConfidenceForPlatformIssues: (
    originalConfidence: number,
    platformIssues: string[]
  ) => IncidentConfidenceAdjustment;
  
  getIncidentVisuals: (type: IncidentType, severity: string) => {
    color: string;
    icon: string;
  };
  
  generateIncidentLabel: (type: IncidentType, incidentId: string) => string;
  
  // Queries
  getActiveEnvironmentalIncidents: () => IncidentClassification[];
  getActivePlatformIncidents: () => IncidentClassification[];
  
  // Settings
  updateIncident: (incidentId: string, classification: IncidentClassification) => void;
  removeIncident: (incidentId: string) => void;
}

export const useIncidentTypeDistinction = create<IncidentTypeDistinctionStore>()(
  persist(
    (set, get) => ({
      categories: new Map([
        ['environmental', {
          type: 'environmental',
          colorPalette: {
            critical: '#dc2626',    // Red
            major: '#f97316',       // Dark orange
            minor: '#f59e0b',       // Orange
            warning: '#eab308'      // Yellow
          },
          iconSet: {
            critical: '🔴',
            major: '⚠️',
            minor: '⚡',
            warning: '⚠'
          },
          labelPrefix: 'ENV-',
          displayName: 'Environmental Incident',
          triggersEmergencyMode: true,
          affectsDataConfidence: false,
          requiresFieldResponse: true
        }],
        ['platform', {
          type: 'platform',
          colorPalette: {
            critical: '#7c3aed',    // Purple (distinct from env red)
            major: '#6366f1',       // Indigo
            minor: '#3b82f6',       // Blue
            warning: '#06b6d4'      // Cyan
          },
          iconSet: {
            critical: '🔧',
            major: '⚙️',
            minor: '🔵',
            warning: 'ℹ'
          },
          labelPrefix: 'SYS-',
          displayName: 'Platform Issue',
          triggersEmergencyMode: false,
          affectsDataConfidence: true,
          requiresFieldResponse: false
        }]
      ]),
      
      activeIncidents: new Map(),
      
      classifyIncident: (incidentId, type, severity, originalConfidence) => {
        const category = get().categories.get(type);
        if (!category) {
          throw new Error(`Unknown incident type: ${type}`);
        }
        
        const color = category.colorPalette[severity];
        const icon = category.iconSet[severity];
        const label = get().generateIncidentLabel(type, incidentId);
        
        let confidence: IncidentConfidenceAdjustment | undefined;
        let platformImpactWarning: string | undefined;
        
        // For environmental incidents, check if platform issues affect confidence
        if (type === 'environmental' && originalConfidence !== undefined) {
          const platformIncidents = get().getActivePlatformIncidents();
          
          if (platformIncidents.length > 0) {
            const platformIssues = platformIncidents.map(i => i.label);
            confidence = get().adjustConfidenceForPlatformIssues(originalConfidence, platformIssues);
            
            platformImpactWarning = 
              `⚠ This alert may be affected by platform issues: ${platformIssues.join(', ')}. ` +
              `Verify through alternate means before taking action.`;
          }
        }
        
        const classification: IncidentClassification = {
          incidentId,
          type,
          severity,
          label,
          color,
          icon,
          confidence,
          platformImpactWarning
        };
        
        // Store classification
        set(state => {
          const newActiveIncidents = new Map(state.activeIncidents);
          newActiveIncidents.set(incidentId, classification);
          return { activeIncidents: newActiveIncidents };
        });
        
        return classification;
      },
      
      adjustConfidenceForPlatformIssues: (originalConfidence, platformIssues) => {
        // Reduce confidence based on severity of platform issues
        const criticalIssues = platformIssues.filter(i => i.includes('SYS-CRIT')).length;
        const majorIssues = platformIssues.filter(i => i.includes('SYS-MAJ')).length;
        
        let adjustmentFactor = 1.0;
        let adjustmentReason = '';
        
        if (criticalIssues > 0) {
          adjustmentFactor = 0.5;  // 50% confidence reduction
          adjustmentReason = `Critical platform issues may affect data reliability`;
        } else if (majorIssues > 0) {
          adjustmentFactor = 0.7;  // 30% confidence reduction
          adjustmentReason = `Major platform issues may affect data accuracy`;
        } else {
          adjustmentFactor = 0.85; // 15% confidence reduction
          adjustmentReason = `Minor platform issues detected`;
        }
        
        const adjustedConfidence = originalConfidence * adjustmentFactor;
        
        return {
          originalConfidence,
          adjustedConfidence,
          adjustmentReason,
          platformIssues
        };
      },
      
      getIncidentVisuals: (type, severity) => {
        const category = get().categories.get(type);
        if (!category) {
          return { color: '#9ca3af', icon: '•' };
        }
        
        const sev = severity as 'critical' | 'major' | 'minor' | 'warning';
        return {
          color: category.colorPalette[sev] || category.colorPalette.warning,
          icon: category.iconSet[sev] || category.iconSet.warning
        };
      },
      
      generateIncidentLabel: (type, incidentId) => {
        const category = get().categories.get(type);
        if (!category) return incidentId;
        
        return `${category.labelPrefix}${incidentId}`;
      },
      
      getActiveEnvironmentalIncidents: () => {
        return Array.from(get().activeIncidents.values())
          .filter(i => i.type === 'environmental');
      },
      
      getActivePlatformIncidents: () => {
        return Array.from(get().activeIncidents.values())
          .filter(i => i.type === 'platform');
      },
      
      updateIncident: (incidentId, classification) => {
        set(state => {
          const newActiveIncidents = new Map(state.activeIncidents);
          newActiveIncidents.set(incidentId, classification);
          return { activeIncidents: newActiveIncidents };
        });
      },
      
      removeIncident: (incidentId) => {
        set(state => {
          const newActiveIncidents = new Map(state.activeIncidents);
          newActiveIncidents.delete(incidentId);
          return { activeIncidents: newActiveIncidents };
        });
      }
    }),
    {
      name: 'incident-type-distinction',
      partialize: (state) => ({
        activeIncidents: Array.from(state.activeIncidents.entries())
      }),
      merge: (persisted: any, current) => ({
        ...current,
        activeIncidents: new Map(persisted?.activeIncidents || [])
      })
    }
  )
);

/**
 * Incident Type Badges
 * Display components for clear visual distinction
 */
export function IncidentTypeBadge({ type }: { type: IncidentType }) {
  const category = useIncidentTypeDistinction(state => state.categories.get(type));
  
  if (!category) return null;
  
  const color = type === 'environmental' 
    ? category.colorPalette.critical 
    : category.colorPalette.major;
  
  return {
    backgroundColor: color + '20',
    border: `2px solid ${color}`,
    borderRadius: '4px',
    padding: '4px 10px',
    fontSize: '12px',
    fontWeight: 600,
    color: color,
    textTransform: 'uppercase' as const,
    display: 'inline-block',
    label: category.displayName
  };
}

/**
 * Platform Impact Warning Component
 */
export function getPlatformImpactWarningDisplay(warning: string) {
  return {
    backgroundColor: '#fef3c7',
    border: '2px solid #f59e0b',
    borderRadius: '6px',
    padding: '12px 16px',
    fontSize: '14px',
    color: '#92400e',
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    marginTop: '12px',
    icon: '⚠',
    message: warning
  };
}

/**
 * Confidence Adjustment Display
 */
export function getConfidenceAdjustmentDisplay(adjustment: IncidentConfidenceAdjustment) {
  const confidenceDrop = adjustment.originalConfidence - adjustment.adjustedConfidence;
  const dropPercentage = (confidenceDrop / adjustment.originalConfidence * 100).toFixed(0);
  
  return {
    original: `${adjustment.originalConfidence.toFixed(1)}%`,
    adjusted: `${adjustment.adjustedConfidence.toFixed(1)}%`,
    drop: `${dropPercentage}%`,
    reason: adjustment.adjustmentReason,
    color: confidenceDrop > 30 ? '#dc2626' : '#f59e0b'
  };
}

/**
 * Hook: Incident Classification
 */
export function useIncidentClassification(incidentId: string) {
  const classification = useIncidentTypeDistinction(
    state => state.activeIncidents.get(incidentId)
  );
  
  return {
    classification,
    isEnvironmental: classification?.type === 'environmental',
    isPlatformIssue: classification?.type === 'platform',
    hasConfidenceAdjustment: classification?.confidence !== undefined,
    hasPlatformImpactWarning: classification?.platformImpactWarning !== undefined
  };
}

/**
 * Hook: Active Incidents Summary
 */
export function useActiveIncidentsSummary() {
  const environmentalIncidents = useIncidentTypeDistinction(
    state => state.getActiveEnvironmentalIncidents()
  );
  const platformIncidents = useIncidentTypeDistinction(
    state => state.getActivePlatformIncidents()
  );
  
  const criticalEnv = environmentalIncidents.filter(i => i.severity === 'critical').length;
  const criticalPlatform = platformIncidents.filter(i => i.severity === 'critical').length;
  
  return {
    environmental: {
      total: environmentalIncidents.length,
      critical: criticalEnv,
      incidents: environmentalIncidents
    },
    platform: {
      total: platformIncidents.length,
      critical: criticalPlatform,
      incidents: platformIncidents
    },
    hasEnvironmentalCritical: criticalEnv > 0,
    hasPlatformCritical: criticalPlatform > 0
  };
}

/**
 * Create Platform Incident
 * Helper to create a platform issue incident
 */
export function createPlatformIncident(
  issueId: string,
  severity: 'critical' | 'major' | 'minor' | 'warning',
  description: string
) {
  const { classifyIncident } = useIncidentTypeDistinction.getState();
  return classifyIncident(issueId, 'platform', severity);
}

/**
 * Create Environmental Incident
 * Helper to create an environmental incident with confidence tracking
 */
export function createEnvironmentalIncident(
  incidentId: string,
  severity: 'critical' | 'major' | 'minor' | 'warning',
  confidence: number
) {
  const { classifyIncident } = useIncidentTypeDistinction.getState();
  return classifyIncident(incidentId, 'environmental', severity, confidence);
}

/**
 * Sync Platform Issues from Platform Health
 * Automatically create platform incidents from platform health store
 */
export function syncPlatformIssuesFromHealth(
  criticalIssues: string[]
) {
  const { classifyIncident, removeIncident, activeIncidents } = 
    useIncidentTypeDistinction.getState();
  
  // Remove resolved platform incidents
  const existingPlatformIncidents = Array.from(activeIncidents.values())
    .filter(i => i.type === 'platform');
  
  existingPlatformIncidents.forEach(incident => {
    const issueStillActive = criticalIssues.some(
      issue => incident.label.includes(issue)
    );
    
    if (!issueStillActive) {
      removeIncident(incident.incidentId);
    }
  });
  
  // Create new platform incidents
  criticalIssues.forEach((issue, index) => {
    const issueId = `platform-${index}`;
    
    // Determine severity from issue description
    const severity = issue.toLowerCase().includes('critical') || issue.toLowerCase().includes('outage')
      ? 'critical'
      : issue.toLowerCase().includes('impaired') || issue.toLowerCase().includes('major')
      ? 'major'
      : 'minor';
    
    classifyIncident(issueId, 'platform', severity);
  });
}

/**
 * Visual Distinction Rules
 * 
 * CRITICAL RULES FOR UI IMPLEMENTATION:
 * 
 * 1. Environmental Incidents:
 *    - Use RED/ORANGE/YELLOW palette
 *    - Traditional alarm icons (🔴, ⚠️, ⚡)
 *    - Label prefix "ENV-"
 *    - Triggers emergency mode
 *    - Requires field response
 * 
 * 2. Platform Issues:
 *    - Use PURPLE/BLUE/CYAN palette (NEVER red/orange)
 *    - Technical/system icons (🔧, ⚙️, 🔵)
 *    - Label prefix "SYS-"
 *    - Does NOT trigger emergency mode
 *    - Requires technical response
 * 
 * 3. Combined Display:
 *    - Show environmental incidents in left column
 *    - Show platform issues in right column (or separate panel)
 *    - NEVER mix in same list without clear section headers
 *    - Platform issues reduce environmental incident confidence
 *    - Display confidence adjustment prominently
 * 
 * 4. Operator Guidance:
 *    - Environmental critical → "Take immediate field action"
 *    - Platform critical → "Verify alerts through alternate means"
 *    - Combined → "Platform issues may affect alert accuracy"
 */
