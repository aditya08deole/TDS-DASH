/**
 * Incident Ownership and Escalation Tracking
 * 
 * Prevents "responsibility gaps" and silent handoffs
 * Every incident must have clear ownership status
 * 
 * Principle: "No incident left behind"
 * Unowned incidents are explicitly visible, not silently ignored
 * 
 * On-call readiness indicators show who owns what and whether escalation is needed
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Incident Ownership Status
 */
export interface IncidentOwnership {
  incidentId: string;
  
  // Current owner
  currentOwner: string | null;
  ownershipAssignedAt: number | null;
  ownershipAssignedBy: string | null;
  
  // Acknowledgment
  acknowledged: boolean;
  acknowledgedBy: string | null;
  acknowledgedAt: number | null;
  
  // Escalation
  escalated: boolean;
  escalatedTo: string | null;
  escalatedAt: number | null;
  escalatedBy: string | null;
  escalationReason: string | null;
  escalationResponseReceived: boolean;
  escalationResponseAt: number | null;
  
  // Responsibility tracking
  lastActionBy: string | null;
  lastActionAt: number | null;
  actionHistory: OwnershipAction[];
  
  // Gaps
  hasResponsibilityGap: boolean;
  gapReason: string | null;
}

/**
 * Ownership Action
 * Audit trail of responsibility changes
 */
export interface OwnershipAction {
  actionId: string;
  timestamp: number;
  operatorId: string;
  actionType: 'assigned' | 'acknowledged' | 'escalated' | 'action-taken' | 'transferred' | 'released';
  details?: string;
}

/**
 * Escalation Level
 */
export type EscalationLevel = 
  | 'none'
  | 'supervisor'
  | 'manager'
  | 'technical-support'
  | 'field-team'
  | 'external-authority';

/**
 * Escalation Record
 */
export interface EscalationRecord {
  escalationId: string;
  incidentId: string;
  
  level: EscalationLevel;
  escalatedTo: string;
  escalatedBy: string;
  escalatedAt: number;
  
  reason: string;
  urgency: 'immediate' | 'urgent' | 'normal';
  
  // Response
  responseReceived: boolean;
  responseBy: string | null;
  responseAt: number | null;
  responseAction: string | null;
  
  // Follow-up
  followUpRequired: boolean;
  followUpDeadline: number | null;
  followUpCompleted: boolean;
}

/**
 * On-Call Status
 */
export interface OnCallStatus {
  role: string;
  operatorId: string;
  operatorName: string;
  
  onCallStart: number;
  onCallEnd: number;
  
  // Contact
  contactMethod: string;
  contactDetails: string;
  
  // Status
  available: boolean;
  currentLoad: number;  // Number of incidents currently owned
  maxLoad: number;      // Maximum incidents they should handle
}

/**
 * Incident Ownership Store
 */
interface IncidentOwnershipStore {
  ownership: Map<string, IncidentOwnership>;
  escalations: Map<string, EscalationRecord>;
  onCallRoster: Map<string, OnCallStatus>;
  
  // Methods
  assignOwnership: (incidentId: string, ownerId: string, assignedBy: string) => void;
  acknowledgeIncident: (incidentId: string, operatorId: string) => void;
  transferOwnership: (incidentId: string, fromOperator: string, toOperator: string, reason?: string) => void;
  releaseOwnership: (incidentId: string, operatorId: string) => void;
  
  // Escalation
  escalateIncident: (
    incidentId: string,
    level: EscalationLevel,
    escalatedTo: string,
    escalatedBy: string,
    reason: string,
    urgency: 'immediate' | 'urgent' | 'normal'
  ) => string;
  recordEscalationResponse: (
    escalationId: string,
    responseBy: string,
    responseAction: string
  ) => void;
  
  // Actions
  recordAction: (incidentId: string, operatorId: string, actionType: string, details?: string) => void;
  
  // On-call management
  setOnCallOperator: (status: OnCallStatus) => void;
  removeOnCallOperator: (operatorId: string) => void;
  
  // Queries
  getIncidentOwnership: (incidentId: string) => IncidentOwnership | undefined;
  getUnownedIncidents: () => IncidentOwnership[];
  getUnacknowledgedIncidents: () => IncidentOwnership[];
  getIncidentsWithResponsibilityGaps: () => IncidentOwnership[];
  getOperatorIncidents: (operatorId: string) => IncidentOwnership[];
  getPendingEscalations: () => EscalationRecord[];
  getOnCallOperators: () => OnCallStatus[];
  getAvailableOnCallOperator: () => OnCallStatus | null;
}

export const useIncidentOwnership = create<IncidentOwnershipStore>()(
  persist(
    (set, get) => ({
      ownership: new Map(),
      escalations: new Map(),
      onCallRoster: new Map(),
      
      assignOwnership: (incidentId, ownerId, assignedBy) => {
        const now = Date.now();
        
        set(state => {
          const newOwnership = new Map(state.ownership);
          const existing = newOwnership.get(incidentId);
          
          const action: OwnershipAction = {
            actionId: `action-${now}`,
            timestamp: now,
            operatorId: assignedBy,
            actionType: 'assigned',
            details: `Assigned to ${ownerId}`
          };
          
          newOwnership.set(incidentId, {
            incidentId,
            currentOwner: ownerId,
            ownershipAssignedAt: now,
            ownershipAssignedBy: assignedBy,
            acknowledged: false,
            acknowledgedBy: null,
            acknowledgedAt: null,
            escalated: existing?.escalated || false,
            escalatedTo: existing?.escalatedTo || null,
            escalatedAt: existing?.escalatedAt || null,
            escalatedBy: existing?.escalatedBy || null,
            escalationReason: existing?.escalationReason || null,
            escalationResponseReceived: existing?.escalationResponseReceived || false,
            escalationResponseAt: existing?.escalationResponseAt || null,
            lastActionBy: assignedBy,
            lastActionAt: now,
            actionHistory: [...(existing?.actionHistory || []), action],
            hasResponsibilityGap: false,
            gapReason: null
          });
          
          return { ownership: newOwnership };
        });
      },
      
      acknowledgeIncident: (incidentId, operatorId) => {
        const now = Date.now();
        
        set(state => {
          const newOwnership = new Map(state.ownership);
          const existing = newOwnership.get(incidentId);
          
          if (!existing) {
            // Auto-create ownership on acknowledgment
            const action: OwnershipAction = {
              actionId: `action-${now}`,
              timestamp: now,
              operatorId,
              actionType: 'acknowledged'
            };
            
            newOwnership.set(incidentId, {
              incidentId,
              currentOwner: operatorId,
              ownershipAssignedAt: now,
              ownershipAssignedBy: operatorId,
              acknowledged: true,
              acknowledgedBy: operatorId,
              acknowledgedAt: now,
              escalated: false,
              escalatedTo: null,
              escalatedAt: null,
              escalatedBy: null,
              escalationReason: null,
              escalationResponseReceived: false,
              escalationResponseAt: null,
              lastActionBy: operatorId,
              lastActionAt: now,
              actionHistory: [action],
              hasResponsibilityGap: false,
              gapReason: null
            });
          } else {
            const action: OwnershipAction = {
              actionId: `action-${now}`,
              timestamp: now,
              operatorId,
              actionType: 'acknowledged'
            };
            
            newOwnership.set(incidentId, {
              ...existing,
              acknowledged: true,
              acknowledgedBy: operatorId,
              acknowledgedAt: now,
              lastActionBy: operatorId,
              lastActionAt: now,
              actionHistory: [...existing.actionHistory, action]
            });
          }
          
          return { ownership: newOwnership };
        });
      },
      
      transferOwnership: (incidentId, fromOperator, toOperator, reason) => {
        const now = Date.now();
        
        set(state => {
          const newOwnership = new Map(state.ownership);
          const existing = newOwnership.get(incidentId);
          
          if (!existing) return state;
          
          const action: OwnershipAction = {
            actionId: `action-${now}`,
            timestamp: now,
            operatorId: fromOperator,
            actionType: 'transferred',
            details: `Transferred to ${toOperator}${reason ? `: ${reason}` : ''}`
          };
          
          newOwnership.set(incidentId, {
            ...existing,
            currentOwner: toOperator,
            ownershipAssignedAt: now,
            ownershipAssignedBy: fromOperator,
            acknowledged: false,  // New owner must acknowledge
            lastActionBy: fromOperator,
            lastActionAt: now,
            actionHistory: [...existing.actionHistory, action]
          });
          
          return { ownership: newOwnership };
        });
      },
      
      releaseOwnership: (incidentId, operatorId) => {
        const now = Date.now();
        
        set(state => {
          const newOwnership = new Map(state.ownership);
          const existing = newOwnership.get(incidentId);
          
          if (!existing) return state;
          
          const action: OwnershipAction = {
            actionId: `action-${now}`,
            timestamp: now,
            operatorId,
            actionType: 'released',
            details: 'Ownership released'
          };
          
          newOwnership.set(incidentId, {
            ...existing,
            currentOwner: null,
            lastActionBy: operatorId,
            lastActionAt: now,
            actionHistory: [...existing.actionHistory, action],
            hasResponsibilityGap: true,
            gapReason: 'Ownership released but incident still active'
          });
          
          return { ownership: newOwnership };
        });
      },
      
      escalateIncident: (incidentId, level, escalatedTo, escalatedBy, reason, urgency) => {
        const now = Date.now();
        const escalationId = `escalation-${now}-${Math.random().toString(36).substr(2, 9)}`;
        
        // Update ownership
        set(state => {
          const newOwnership = new Map(state.ownership);
          const existing = newOwnership.get(incidentId);
          
          const action: OwnershipAction = {
            actionId: `action-${now}`,
            timestamp: now,
            operatorId: escalatedBy,
            actionType: 'escalated',
            details: `Escalated to ${level}: ${escalatedTo}`
          };
          
          newOwnership.set(incidentId, {
            ...(existing || {
              incidentId,
              currentOwner: null,
              ownershipAssignedAt: null,
              ownershipAssignedBy: null,
              acknowledged: false,
              acknowledgedBy: null,
              acknowledgedAt: null,
              lastActionBy: null,
              lastActionAt: null,
              actionHistory: [],
              hasResponsibilityGap: false,
              gapReason: null
            }),
            escalated: true,
            escalatedTo,
            escalatedAt: now,
            escalatedBy,
            escalationReason: reason,
            escalationResponseReceived: false,
            escalationResponseAt: null,
            lastActionBy: escalatedBy,
            lastActionAt: now,
            actionHistory: [...(existing?.actionHistory || []), action]
          });
          
          return { ownership: newOwnership };
        });
        
        // Create escalation record
        const escalation: EscalationRecord = {
          escalationId,
          incidentId,
          level,
          escalatedTo,
          escalatedBy,
          escalatedAt: now,
          reason,
          urgency,
          responseReceived: false,
          responseBy: null,
          responseAt: null,
          responseAction: null,
          followUpRequired: urgency === 'immediate' || urgency === 'urgent',
          followUpDeadline: urgency === 'immediate' 
            ? now + (30 * 60 * 1000)  // 30 minutes
            : urgency === 'urgent'
            ? now + (2 * 60 * 60 * 1000)  // 2 hours
            : null,
          followUpCompleted: false
        };
        
        set(state => {
          const newEscalations = new Map(state.escalations);
          newEscalations.set(escalationId, escalation);
          return { escalations: newEscalations };
        });
        
        return escalationId;
      },
      
      recordEscalationResponse: (escalationId, responseBy, responseAction) => {
        const now = Date.now();
        
        set(state => {
          const newEscalations = new Map(state.escalations);
          const escalation = newEscalations.get(escalationId);
          
          if (!escalation) return state;
          
          newEscalations.set(escalationId, {
            ...escalation,
            responseReceived: true,
            responseBy,
            responseAt: now,
            responseAction
          });
          
          // Update incident ownership
          const newOwnership = new Map(state.ownership);
          const incidentOwnership = newOwnership.get(escalation.incidentId);
          
          if (incidentOwnership) {
            newOwnership.set(escalation.incidentId, {
              ...incidentOwnership,
              escalationResponseReceived: true,
              escalationResponseAt: now
            });
          }
          
          return { 
            escalations: newEscalations,
            ownership: newOwnership
          };
        });
      },
      
      recordAction: (incidentId, operatorId, actionType, details) => {
        const now = Date.now();
        
        set(state => {
          const newOwnership = new Map(state.ownership);
          const existing = newOwnership.get(incidentId);
          
          if (!existing) return state;
          
          const action: OwnershipAction = {
            actionId: `action-${now}`,
            timestamp: now,
            operatorId,
            actionType: 'action-taken',
            details: details || actionType
          };
          
          newOwnership.set(incidentId, {
            ...existing,
            lastActionBy: operatorId,
            lastActionAt: now,
            actionHistory: [...existing.actionHistory, action]
          });
          
          return { ownership: newOwnership };
        });
      },
      
      setOnCallOperator: (status) => {
        set(state => {
          const newRoster = new Map(state.onCallRoster);
          newRoster.set(status.operatorId, status);
          return { onCallRoster: newRoster };
        });
      },
      
      removeOnCallOperator: (operatorId) => {
        set(state => {
          const newRoster = new Map(state.onCallRoster);
          newRoster.delete(operatorId);
          return { onCallRoster: newRoster };
        });
      },
      
      getIncidentOwnership: (incidentId) => {
        return get().ownership.get(incidentId);
      },
      
      getUnownedIncidents: () => {
        return Array.from(get().ownership.values())
          .filter(o => !o.currentOwner);
      },
      
      getUnacknowledgedIncidents: () => {
        return Array.from(get().ownership.values())
          .filter(o => !o.acknowledged);
      },
      
      getIncidentsWithResponsibilityGaps: () => {
        const now = Date.now();
        return Array.from(get().ownership.values())
          .filter(o => {
            // No owner
            if (!o.currentOwner) return true;
            
            // Not acknowledged
            if (!o.acknowledged) return true;
            
            // Escalated but no response after deadline
            if (o.escalated && !o.escalationResponseReceived) {
              const hoursSinceEscalation = (now - (o.escalatedAt || 0)) / (1000 * 60 * 60);
              if (hoursSinceEscalation > 2) return true;  // 2 hours no response
            }
            
            // No action in long time
            const hoursSinceLastAction = (now - (o.lastActionAt || 0)) / (1000 * 60 * 60);
            if (hoursSinceLastAction > 4) return true;  // 4 hours no action
            
            return o.hasResponsibilityGap;
          });
      },
      
      getOperatorIncidents: (operatorId) => {
        return Array.from(get().ownership.values())
          .filter(o => o.currentOwner === operatorId);
      },
      
      getPendingEscalations: () => {
        return Array.from(get().escalations.values())
          .filter(e => !e.responseReceived)
          .sort((a, b) => a.escalatedAt - b.escalatedAt);
      },
      
      getOnCallOperators: () => {
        const now = Date.now();
        return Array.from(get().onCallRoster.values())
          .filter(o => o.onCallStart <= now && o.onCallEnd >= now);
      },
      
      getAvailableOnCallOperator: () => {
        const onCallOps = get().getOnCallOperators();
        
        // Sort by current load
        const sorted = onCallOps
          .filter(o => o.available && o.currentLoad < o.maxLoad)
          .sort((a, b) => a.currentLoad - b.currentLoad);
        
        return sorted[0] || null;
      }
    }),
    {
      name: 'incident-ownership',
      partialize: (state) => ({
        ownership: Array.from(state.ownership.entries()),
        escalations: Array.from(state.escalations.entries()),
        onCallRoster: Array.from(state.onCallRoster.entries())
      }),
      merge: (persisted: any, current) => ({
        ...current,
        ownership: new Map(persisted?.ownership || []),
        escalations: new Map(persisted?.escalations || []),
        onCallRoster: new Map(persisted?.onCallRoster || [])
      })
    }
  )
);

/**
 * Hook: Incident Ownership Status
 */
export function useIncidentOwnershipStatus(incidentId: string) {
  const ownership = useIncidentOwnership(state => state.getIncidentOwnership(incidentId));
  
  const isOwned = ownership?.currentOwner !== null;
  const isAcknowledged = ownership?.acknowledged || false;
  const isEscalated = ownership?.escalated || false;
  const hasGap = ownership?.hasResponsibilityGap || false;
  
  return {
    ownership,
    isOwned,
    isAcknowledged,
    isEscalated,
    hasGap,
    owner: ownership?.currentOwner,
    escalatedTo: ownership?.escalatedTo
  };
}

/**
 * Hook: Responsibility Gaps
 */
export function useResponsibilityGaps() {
  const unowned = useIncidentOwnership(state => state.getUnownedIncidents());
  const unacknowledged = useIncidentOwnership(state => state.getUnacknowledgedIncidents());
  const gaps = useIncidentOwnership(state => state.getIncidentsWithResponsibilityGaps());
  
  return {
    unownedIncidents: unowned,
    unacknowledgedIncidents: unacknowledged,
    responsibilityGaps: gaps,
    hasGaps: gaps.length > 0,
    gapCount: gaps.length
  };
}

/**
 * Hook: On-Call Status
 */
export function useOnCallStatus() {
  const onCallOperators = useIncidentOwnership(state => state.getOnCallOperators());
  const available = useIncidentOwnership(state => state.getAvailableOnCallOperator());
  
  return {
    onCallOperators,
    availableOperator: available,
    hasAvailableOperator: available !== null,
    onCallCount: onCallOperators.length
  };
}
