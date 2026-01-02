/**
 * Shift Handover and Operational Continuity Framework
 * 
 * Core Principle: "Operators change, context must not"
 * 
 * Automatically aggregates operational context for seamless shift transitions
 * A new operator must understand the situation within minutes, without external briefings
 * 
 * The dashboard answers: "What happened before I logged in?"
 * Not the outgoing operator, not a meeting, not tribal knowledge
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Shift Information
 */
export interface ShiftInfo {
  shiftId: string;
  shiftName: string;  // e.g., "Day Shift", "Night Shift", "Weekend"
  startTime: number;
  endTime: number | null;  // null if current shift
  
  // Operators
  primaryOperator: string;
  secondaryOperators: string[];
  
  // Handover status
  handoverCompleted: boolean;
  handoverCompletedAt?: number;
  handoverCompletedBy?: string;
}

/**
 * Shift Change Event
 * Tracks what changed during a shift
 */
export interface ShiftChangeEvent {
  eventId: string;
  timestamp: number;
  category: 'incident' | 'device' | 'threshold' | 'outage' | 'configuration' | 'personnel';
  
  // Description
  summary: string;
  details?: string;
  
  // Impact
  impactLevel: 'high' | 'medium' | 'low';
  affectedEntities: string[];
  
  // Attribution
  triggeredBy?: string;  // Operator who made change
  automatic?: boolean;   // Was it automatic or manual?
}

/**
 * Incident Handover Status
 * Tracks incident state across shift boundaries
 */
export interface IncidentHandoverStatus {
  incidentId: string;
  
  // Current state
  status: 'active' | 'monitoring' | 'resolved' | 'escalated';
  severity: 'critical' | 'major' | 'minor' | 'warning';
  
  // Timeline
  detectedAt: number;
  lastActionAt: number;
  resolvedAt?: number;
  
  // Ownership
  currentOwner?: string;
  lastAcknowledgedBy?: string;
  lastAcknowledgedAt?: number;
  
  // Actions taken
  actionsTaken: string[];
  
  // Current situation
  currentSituation: string;
  nextSteps?: string;
  
  // Flags
  requiresHandover: boolean;  // Does incoming operator need to know?
  spansMultipleShifts: boolean;
  escalationPending: boolean;
}

/**
 * Shift Summary
 * Comprehensive snapshot of operational state for handover
 */
export interface ShiftSummary {
  shiftInfo: ShiftInfo;
  generatedAt: number;
  
  // Incidents
  activeIncidents: IncidentHandoverStatus[];
  recentlyResolvedIncidents: IncidentHandoverStatus[];
  
  // Changes during shift
  significantChanges: ShiftChangeEvent[];
  
  // System health snapshot
  platformHealthState: 'healthy' | 'degraded' | 'impaired' | 'outage';
  degradedServices: string[];
  
  // Operational metrics
  metrics: {
    totalIncidents: number;
    incidentsResolved: number;
    averageResponseTime: number;
    devicesOnline: number;
    devicesOffline: number;
  };
  
  // Handover highlights
  highlights: string[];
  warnings: string[];
  
  // Next shift priorities
  priorities?: string[];
}

/**
 * Shift Handover Store
 */
interface ShiftHandoverStore {
  currentShift: ShiftInfo | null;
  previousShift: ShiftInfo | null;
  
  // Shift summaries (last 7 shifts)
  recentShiftSummaries: ShiftSummary[];
  
  // Current shift events
  currentShiftEvents: ShiftChangeEvent[];
  
  // Incident handover tracking
  incidentHandovers: Map<string, IncidentHandoverStatus>;
  
  // Handover acknowledgment
  lastHandoverViewed: number | null;
  handoverAcknowledged: boolean;
  
  // Methods
  startShift: (shiftInfo: Omit<ShiftInfo, 'endTime' | 'handoverCompleted'>) => void;
  endShift: (operatorId: string) => ShiftSummary;
  
  recordShiftEvent: (event: Omit<ShiftChangeEvent, 'eventId' | 'timestamp'>) => void;
  
  updateIncidentHandover: (incidentId: string, status: Partial<IncidentHandoverStatus>) => void;
  
  generateShiftSummary: () => ShiftSummary;
  acknowledgeHandover: () => void;
  
  // Queries
  getUnacknowledgedHandover: () => ShiftSummary | null;
  getActiveIncidentsRequiringHandover: () => IncidentHandoverStatus[];
  getRecentChanges: (hoursBack: number) => ShiftChangeEvent[];
  getIncidentHandoverStatus: (incidentId: string) => IncidentHandoverStatus | undefined;
}

export const useShiftHandover = create<ShiftHandoverStore>()(
  persist(
    (set, get) => ({
      currentShift: null,
      previousShift: null,
      recentShiftSummaries: [],
      currentShiftEvents: [],
      incidentHandovers: new Map(),
      lastHandoverViewed: null,
      handoverAcknowledged: false,
      
      startShift: (shiftInfo) => {
        const now = Date.now();
        
        // End previous shift if exists
        const currentShift = get().currentShift;
        if (currentShift) {
          get().endShift(shiftInfo.primaryOperator);
        }
        
        const newShift: ShiftInfo = {
          ...shiftInfo,
          endTime: null,
          handoverCompleted: false
        };
        
        set({
          currentShift: newShift,
          currentShiftEvents: [],
          handoverAcknowledged: false
        });
        
        console.log('Shift started:', newShift.shiftName, 'Operator:', newShift.primaryOperator);
      },
      
      endShift: (operatorId) => {
        const now = Date.now();
        const currentShift = get().currentShift;
        
        if (!currentShift) {
          throw new Error('No active shift to end');
        }
        
        // Generate summary
        const summary = get().generateShiftSummary();
        
        // Update shift info
        const endedShift: ShiftInfo = {
          ...currentShift,
          endTime: now,
          handoverCompleted: true,
          handoverCompletedAt: now,
          handoverCompletedBy: operatorId
        };
        
        // Store summary
        set(state => {
          const newSummaries = [summary, ...state.recentShiftSummaries].slice(0, 7);
          
          return {
            previousShift: endedShift,
            recentShiftSummaries: newSummaries
          };
        });
        
        console.log('Shift ended and summary generated');
        return summary;
      },
      
      recordShiftEvent: (event) => {
        const now = Date.now();
        const newEvent: ShiftChangeEvent = {
          eventId: `event-${now}-${Math.random().toString(36).substr(2, 9)}`,
          timestamp: now,
          ...event
        };
        
        set(state => ({
          currentShiftEvents: [...state.currentShiftEvents, newEvent]
        }));
      },
      
      updateIncidentHandover: (incidentId, status) => {
        set(state => {
          const newHandovers = new Map(state.incidentHandovers);
          const existing = newHandovers.get(incidentId);
          
          newHandovers.set(incidentId, {
            incidentId,
            status: status.status || existing?.status || 'active',
            severity: status.severity || existing?.severity || 'warning',
            detectedAt: status.detectedAt || existing?.detectedAt || Date.now(),
            lastActionAt: status.lastActionAt || existing?.lastActionAt || Date.now(),
            resolvedAt: status.resolvedAt,
            currentOwner: status.currentOwner,
            lastAcknowledgedBy: status.lastAcknowledgedBy,
            lastAcknowledgedAt: status.lastAcknowledgedAt,
            actionsTaken: status.actionsTaken || existing?.actionsTaken || [],
            currentSituation: status.currentSituation || existing?.currentSituation || 'Under investigation',
            nextSteps: status.nextSteps,
            requiresHandover: status.requiresHandover ?? existing?.requiresHandover ?? true,
            spansMultipleShifts: status.spansMultipleShifts ?? existing?.spansMultipleShifts ?? false,
            escalationPending: status.escalationPending ?? existing?.escalationPending ?? false
          });
          
          return { incidentHandovers: newHandovers };
        });
      },
      
      generateShiftSummary: () => {
        const currentShift = get().currentShift;
        if (!currentShift) {
          throw new Error('No active shift');
        }
        
        const now = Date.now();
        const incidentHandovers = Array.from(get().incidentHandovers.values());
        
        // Active incidents
        const activeIncidents = incidentHandovers.filter(
          i => i.status === 'active' || i.status === 'monitoring' || i.status === 'escalated'
        );
        
        // Recently resolved (within this shift)
        const recentlyResolved = incidentHandovers.filter(
          i => i.status === 'resolved' && 
               i.resolvedAt && 
               i.resolvedAt >= currentShift.startTime
        );
        
        // Significant changes
        const significantChanges = get().currentShiftEvents.filter(
          e => e.impactLevel === 'high' || e.impactLevel === 'medium'
        );
        
        // Generate highlights
        const highlights: string[] = [];
        
        if (activeIncidents.length > 0) {
          highlights.push(`${activeIncidents.length} active incident${activeIncidents.length > 1 ? 's' : ''} requiring attention`);
        }
        
        const criticalIncidents = activeIncidents.filter(i => i.severity === 'critical');
        if (criticalIncidents.length > 0) {
          highlights.push(`${criticalIncidents.length} critical incident${criticalIncidents.length > 1 ? 's' : ''} active`);
        }
        
        if (recentlyResolved.length > 0) {
          highlights.push(`${recentlyResolved.length} incident${recentlyResolved.length > 1 ? 's' : ''} resolved this shift`);
        }
        
        if (significantChanges.length > 0) {
          highlights.push(`${significantChanges.length} significant change${significantChanges.length > 1 ? 's' : ''} made`);
        }
        
        // Generate warnings
        const warnings: string[] = [];
        
        const unownedIncidents = activeIncidents.filter(i => !i.currentOwner);
        if (unownedIncidents.length > 0) {
          warnings.push(`${unownedIncidents.length} incident${unownedIncidents.length > 1 ? 's have' : ' has'} no assigned owner`);
        }
        
        const escalationPending = activeIncidents.filter(i => i.escalationPending);
        if (escalationPending.length > 0) {
          warnings.push(`${escalationPending.length} incident${escalationPending.length > 1 ? 's' : ''} awaiting escalation response`);
        }
        
        const oldIncidents = activeIncidents.filter(i => {
          const hoursSinceLastAction = (now - i.lastActionAt) / (1000 * 60 * 60);
          return hoursSinceLastAction > 4;
        });
        if (oldIncidents.length > 0) {
          warnings.push(`${oldIncidents.length} incident${oldIncidents.length > 1 ? 's have' : ' has'} had no action in >4 hours`);
        }
        
        const summary: ShiftSummary = {
          shiftInfo: currentShift,
          generatedAt: now,
          activeIncidents,
          recentlyResolvedIncidents: recentlyResolved,
          significantChanges,
          platformHealthState: 'healthy',  // Would integrate with platform health store
          degradedServices: [],
          metrics: {
            totalIncidents: incidentHandovers.length,
            incidentsResolved: recentlyResolved.length,
            averageResponseTime: 0,  // Would calculate from incident data
            devicesOnline: 0,
            devicesOffline: 0
          },
          highlights,
          warnings
        };
        
        return summary;
      },
      
      acknowledgeHandover: () => {
        set({
          lastHandoverViewed: Date.now(),
          handoverAcknowledged: true
        });
      },
      
      getUnacknowledgedHandover: () => {
        const acknowledged = get().handoverAcknowledged;
        const summaries = get().recentShiftSummaries;
        
        if (acknowledged || summaries.length === 0) {
          return null;
        }
        
        return summaries[0];
      },
      
      getActiveIncidentsRequiringHandover: () => {
        return Array.from(get().incidentHandovers.values()).filter(
          i => (i.status === 'active' || i.status === 'monitoring' || i.status === 'escalated') &&
               i.requiresHandover
        );
      },
      
      getRecentChanges: (hoursBack) => {
        const cutoff = Date.now() - (hoursBack * 60 * 60 * 1000);
        return get().currentShiftEvents.filter(e => e.timestamp >= cutoff);
      },
      
      getIncidentHandoverStatus: (incidentId) => {
        return get().incidentHandovers.get(incidentId);
      }
    }),
    {
      name: 'shift-handover',
      partialize: (state) => ({
        currentShift: state.currentShift,
        previousShift: state.previousShift,
        recentShiftSummaries: state.recentShiftSummaries,
        currentShiftEvents: state.currentShiftEvents,
        incidentHandovers: Array.from(state.incidentHandovers.entries()),
        lastHandoverViewed: state.lastHandoverViewed,
        handoverAcknowledged: state.handoverAcknowledged
      }),
      merge: (persisted: any, current) => ({
        ...current,
        currentShift: persisted?.currentShift || null,
        previousShift: persisted?.previousShift || null,
        recentShiftSummaries: persisted?.recentShiftSummaries || [],
        currentShiftEvents: persisted?.currentShiftEvents || [],
        incidentHandovers: new Map(persisted?.incidentHandovers || []),
        lastHandoverViewed: persisted?.lastHandoverViewed || null,
        handoverAcknowledged: persisted?.handoverAcknowledged || false
      })
    }
  )
);

/**
 * Standard Shift Definitions
 */
export const STANDARD_SHIFTS = {
  day: {
    shiftName: 'Day Shift',
    startHour: 8,
    durationHours: 8
  },
  evening: {
    shiftName: 'Evening Shift',
    startHour: 16,
    durationHours: 8
  },
  night: {
    shiftName: 'Night Shift',
    startHour: 0,
    durationHours: 8
  },
  weekend: {
    shiftName: 'Weekend Shift',
    startHour: 8,
    durationHours: 12
  }
};

/**
 * Hook: Current Shift Context
 */
export function useCurrentShiftContext() {
  const currentShift = useShiftHandover(state => state.currentShift);
  const activeIncidents = useShiftHandover(state => state.getActiveIncidentsRequiringHandover());
  const recentChanges = useShiftHandover(state => state.getRecentChanges(4));
  
  return {
    currentShift,
    activeIncidents,
    recentChanges,
    hasActiveShift: currentShift !== null,
    requiresHandover: activeIncidents.length > 0
  };
}

/**
 * Hook: Unacknowledged Handover
 */
export function useUnacknowledgedHandover() {
  const unacknowledged = useShiftHandover(state => state.getUnacknowledgedHandover());
  const acknowledge = useShiftHandover(state => state.acknowledgeHandover);
  
  return {
    handover: unacknowledged,
    hasUnacknowledged: unacknowledged !== null,
    acknowledge
  };
}
