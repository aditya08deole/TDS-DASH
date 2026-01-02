/**
 * Extended Incident State Management
 * 
 * Supports partial resolution workflows:
 * - Investigating
 * - Mitigating (workaround applied, monitoring ongoing)
 * - Monitoring (issue mitigated, watching for recurrence)
 * - Resolving (final verification)
 * - Resolved
 * 
 * Real operations don't follow binary open/closed patterns
 */

import create from 'zustand';
import { persist } from 'zustand/middleware';

export type IncidentState = 
  | 'new'
  | 'acknowledged'
  | 'investigating'
  | 'mitigating'
  | 'monitoring'
  | 'resolving'
  | 'resolved'
  | 'closed';

export type MitigationType = 
  | 'workaround'
  | 'temporary-fix'
  | 'configuration-change'
  | 'manual-intervention'
  | 'service-restart'
  | 'isolation'
  | 'other';

export type MonitoringFrequency = 
  | 'continuous'
  | 'every-15-minutes'
  | 'every-hour'
  | 'every-4-hours'
  | 'daily'
  | 'manual';

export interface MitigationAction {
  mitigationId: string;
  incidentId: string;
  appliedAt: number;
  appliedBy: string;
  type: MitigationType;
  description: string;
  isTemporary: boolean;
  effectiveness: 'effective' | 'partial' | 'ineffective' | 'unknown';
  sideEffects?: string;
  requiresMonitoring: boolean;
  monitoringDuration?: number; // milliseconds
  monitoringInstructions?: string;
  permanentFixRequired: boolean;
  permanentFixDescription?: string;
}

export interface MonitoringTask {
  taskId: string;
  incidentId: string;
  description: string;
  frequency: MonitoringFrequency;
  startedAt: number;
  startedBy: string;
  nextCheckDue: number;
  lastCheckAt?: number;
  lastCheckBy?: string;
  lastCheckStatus?: 'stable' | 'degraded' | 'worsening' | 'resolved';
  checkHistory: MonitoringCheck[];
  autoReminderEnabled: boolean;
  endCondition: string;
  completed: boolean;
  completedAt?: number;
  completedBy?: string;
}

export interface MonitoringCheck {
  checkId: string;
  timestamp: number;
  checkedBy: string;
  status: 'stable' | 'degraded' | 'worsening' | 'resolved';
  notes: string;
  metricsSnapshot?: Record<string, number>;
}

export interface StateTransition {
  transitionId: string;
  incidentId: string;
  fromState: IncidentState;
  toState: IncidentState;
  timestamp: number;
  operatorId: string;
  reason: string;
  requiresHandover: boolean;
}

export interface ResolutionVerification {
  verificationId: string;
  incidentId: string;
  verifiedAt: number;
  verifiedBy: string;
  verificationMethod: 'manual-inspection' | 'automated-test' | 'monitoring-data' | 'user-confirmation';
  isSuccessful: boolean;
  notes: string;
  metricsChecked: string[];
}

export interface ExtendedIncidentState {
  incidentId: string;
  currentState: IncidentState;
  stateEnteredAt: number;
  stateHistory: StateTransition[];
  
  // Investigation
  investigationStartedAt?: number;
  investigationStartedBy?: string;
  investigationNotes?: string;
  rootCause?: string;
  
  // Mitigation
  mitigations: MitigationAction[];
  currentMitigation?: string; // mitigationId
  
  // Monitoring
  monitoringTasks: MonitoringTask[];
  activeMonitoringTasks: string[]; // taskIds
  
  // Resolution
  resolutionVerifications: ResolutionVerification[];
  resolutionConfirmed: boolean;
  
  // Handover requirements
  requiresHandoverInState: boolean;
  handoverInstructions?: string;
}

interface ExtendedIncidentStateStore {
  extendedStates: Map<string, ExtendedIncidentState>;
  
  // State transitions
  transitionState: (
    incidentId: string,
    toState: IncidentState,
    operatorId: string,
    reason: string
  ) => void;
  
  // Investigation
  startInvestigation: (
    incidentId: string,
    operatorId: string,
    notes?: string
  ) => void;
  
  recordRootCause: (
    incidentId: string,
    rootCause: string,
    operatorId: string
  ) => void;
  
  // Mitigation
  applyMitigation: (
    incidentId: string,
    mitigation: Omit<MitigationAction, 'mitigationId' | 'incidentId' | 'appliedAt'>
  ) => string;
  
  updateMitigationEffectiveness: (
    mitigationId: string,
    effectiveness: MitigationAction['effectiveness'],
    notes?: string
  ) => void;
  
  // Monitoring
  createMonitoringTask: (
    incidentId: string,
    task: Omit<MonitoringTask, 'taskId' | 'incidentId' | 'startedAt' | 'checkHistory' | 'completed'>
  ) => string;
  
  recordMonitoringCheck: (
    taskId: string,
    check: Omit<MonitoringCheck, 'checkId' | 'timestamp'>
  ) => void;
  
  completeMonitoringTask: (
    taskId: string,
    operatorId: string
  ) => void;
  
  getOverdueMonitoringTasks: () => MonitoringTask[];
  
  // Resolution
  verifyResolution: (
    incidentId: string,
    verification: Omit<ResolutionVerification, 'verificationId' | 'incidentId' | 'verifiedAt'>
  ) => void;
  
  confirmResolution: (incidentId: string) => void;
  
  // Queries
  getExtendedState: (incidentId: string) => ExtendedIncidentState | undefined;
  getIncidentsInState: (state: IncidentState) => ExtendedIncidentState[];
  getIncidentsRequiringHandover: () => ExtendedIncidentState[];
  getIncidentsBeingMonitored: () => ExtendedIncidentState[];
}

// State transition validation
const VALID_TRANSITIONS: Record<IncidentState, IncidentState[]> = {
  'new': ['acknowledged'],
  'acknowledged': ['investigating', 'mitigating', 'resolving'],
  'investigating': ['mitigating', 'resolving', 'closed'],
  'mitigating': ['monitoring', 'investigating', 'resolving'],
  'monitoring': ['resolved', 'mitigating', 'investigating'],
  'resolving': ['resolved', 'investigating'],
  'resolved': ['closed', 'monitoring'],
  'closed': []
};

// States that require handover
const HANDOVER_REQUIRED_STATES: IncidentState[] = [
  'investigating',
  'mitigating',
  'monitoring'
];

export const useExtendedIncidentStateStore = create<ExtendedIncidentStateStore>()(
  persist(
    (set, get) => ({
      extendedStates: new Map(),
      
      transitionState: (incidentId, toState, operatorId, reason) => {
        set(state => {
          const extendedStates = new Map(state.extendedStates);
          let incidentState = extendedStates.get(incidentId);
          
          if (!incidentState) {
            // Create new extended state
            incidentState = {
              incidentId,
              currentState: 'new',
              stateEnteredAt: Date.now(),
              stateHistory: [],
              mitigations: [],
              monitoringTasks: [],
              activeMonitoringTasks: [],
              resolutionVerifications: [],
              resolutionConfirmed: false,
              requiresHandoverInState: false
            };
          }
          
          // Validate transition
          const validNextStates = VALID_TRANSITIONS[incidentState.currentState];
          if (!validNextStates.includes(toState)) {
            console.warn(
              `Invalid transition from ${incidentState.currentState} to ${toState}`
            );
            return state;
          }
          
          // Record transition
          const transition: StateTransition = {
            transitionId: `trans-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            incidentId,
            fromState: incidentState.currentState,
            toState,
            timestamp: Date.now(),
            operatorId,
            reason,
            requiresHandover: HANDOVER_REQUIRED_STATES.includes(toState)
          };
          
          incidentState = {
            ...incidentState,
            currentState: toState,
            stateEnteredAt: Date.now(),
            stateHistory: [...incidentState.stateHistory, transition],
            requiresHandoverInState: HANDOVER_REQUIRED_STATES.includes(toState)
          };
          
          extendedStates.set(incidentId, incidentState);
          return { extendedStates };
        });
      },
      
      startInvestigation: (incidentId, operatorId, notes) => {
        set(state => {
          const extendedStates = new Map(state.extendedStates);
          const incidentState = extendedStates.get(incidentId);
          
          if (incidentState) {
            extendedStates.set(incidentId, {
              ...incidentState,
              investigationStartedAt: Date.now(),
              investigationStartedBy: operatorId,
              investigationNotes: notes
            });
          }
          
          return { extendedStates };
        });
        
        // Transition to investigating state
        get().transitionState(incidentId, 'investigating', operatorId, 'Investigation started');
      },
      
      recordRootCause: (incidentId, rootCause, operatorId) => {
        set(state => {
          const extendedStates = new Map(state.extendedStates);
          const incidentState = extendedStates.get(incidentId);
          
          if (incidentState) {
            extendedStates.set(incidentId, {
              ...incidentState,
              rootCause
            });
          }
          
          return { extendedStates };
        });
      },
      
      applyMitigation: (incidentId, mitigation) => {
        const mitigationId = `mit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        set(state => {
          const extendedStates = new Map(state.extendedStates);
          const incidentState = extendedStates.get(incidentId);
          
          if (incidentState) {
            const fullMitigation: MitigationAction = {
              ...mitigation,
              mitigationId,
              incidentId,
              appliedAt: Date.now()
            };
            
            extendedStates.set(incidentId, {
              ...incidentState,
              mitigations: [...incidentState.mitigations, fullMitigation],
              currentMitigation: mitigationId
            });
          }
          
          return { extendedStates };
        });
        
        // Transition to mitigating state
        get().transitionState(
          incidentId,
          'mitigating',
          mitigation.appliedBy,
          `Applied ${mitigation.type}: ${mitigation.description}`
        );
        
        return mitigationId;
      },
      
      updateMitigationEffectiveness: (mitigationId, effectiveness, notes) => {
        set(state => {
          const extendedStates = new Map(state.extendedStates);
          
          for (const [incidentId, incidentState] of extendedStates.entries()) {
            const mitigationIndex = incidentState.mitigations.findIndex(
              m => m.mitigationId === mitigationId
            );
            
            if (mitigationIndex !== -1) {
              const updatedMitigations = [...incidentState.mitigations];
              updatedMitigations[mitigationIndex] = {
                ...updatedMitigations[mitigationIndex],
                effectiveness,
                sideEffects: notes
              };
              
              extendedStates.set(incidentId, {
                ...incidentState,
                mitigations: updatedMitigations
              });
              
              break;
            }
          }
          
          return { extendedStates };
        });
      },
      
      createMonitoringTask: (incidentId, task) => {
        const taskId = `mon-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        // Calculate next check due based on frequency
        const frequencyMap: Record<MonitoringFrequency, number> = {
          'continuous': 5 * 60 * 1000, // 5 minutes
          'every-15-minutes': 15 * 60 * 1000,
          'every-hour': 60 * 60 * 1000,
          'every-4-hours': 4 * 60 * 60 * 1000,
          'daily': 24 * 60 * 60 * 1000,
          'manual': Infinity
        };
        
        const nextCheckDue = task.frequency === 'manual' 
          ? Infinity 
          : Date.now() + frequencyMap[task.frequency];
        
        set(state => {
          const extendedStates = new Map(state.extendedStates);
          const incidentState = extendedStates.get(incidentId);
          
          if (incidentState) {
            const fullTask: MonitoringTask = {
              ...task,
              taskId,
              incidentId,
              startedAt: Date.now(),
              nextCheckDue,
              checkHistory: [],
              completed: false
            };
            
            extendedStates.set(incidentId, {
              ...incidentState,
              monitoringTasks: [...incidentState.monitoringTasks, fullTask],
              activeMonitoringTasks: [...incidentState.activeMonitoringTasks, taskId]
            });
          }
          
          return { extendedStates };
        });
        
        // Transition to monitoring state
        get().transitionState(
          incidentId,
          'monitoring',
          task.startedBy,
          `Monitoring: ${task.description}`
        );
        
        return taskId;
      },
      
      recordMonitoringCheck: (taskId, check) => {
        const checkId = `chk-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        set(state => {
          const extendedStates = new Map(state.extendedStates);
          
          for (const [incidentId, incidentState] of extendedStates.entries()) {
            const taskIndex = incidentState.monitoringTasks.findIndex(
              t => t.taskId === taskId
            );
            
            if (taskIndex !== -1) {
              const task = incidentState.monitoringTasks[taskIndex];
              
              // Calculate next check due
              const frequencyMap: Record<MonitoringFrequency, number> = {
                'continuous': 5 * 60 * 1000,
                'every-15-minutes': 15 * 60 * 1000,
                'every-hour': 60 * 60 * 1000,
                'every-4-hours': 4 * 60 * 60 * 1000,
                'daily': 24 * 60 * 60 * 1000,
                'manual': Infinity
              };
              
              const nextCheckDue = task.frequency === 'manual'
                ? Infinity
                : Date.now() + frequencyMap[task.frequency];
              
              const fullCheck: MonitoringCheck = {
                ...check,
                checkId,
                timestamp: Date.now()
              };
              
              const updatedTasks = [...incidentState.monitoringTasks];
              updatedTasks[taskIndex] = {
                ...task,
                lastCheckAt: Date.now(),
                lastCheckBy: check.checkedBy,
                lastCheckStatus: check.status,
                nextCheckDue,
                checkHistory: [...task.checkHistory, fullCheck]
              };
              
              extendedStates.set(incidentId, {
                ...incidentState,
                monitoringTasks: updatedTasks
              });
              
              break;
            }
          }
          
          return { extendedStates };
        });
      },
      
      completeMonitoringTask: (taskId, operatorId) => {
        set(state => {
          const extendedStates = new Map(state.extendedStates);
          
          for (const [incidentId, incidentState] of extendedStates.entries()) {
            const taskIndex = incidentState.monitoringTasks.findIndex(
              t => t.taskId === taskId
            );
            
            if (taskIndex !== -1) {
              const updatedTasks = [...incidentState.monitoringTasks];
              updatedTasks[taskIndex] = {
                ...updatedTasks[taskIndex],
                completed: true,
                completedAt: Date.now(),
                completedBy: operatorId
              };
              
              const activeMonitoringTasks = incidentState.activeMonitoringTasks.filter(
                id => id !== taskId
              );
              
              extendedStates.set(incidentId, {
                ...incidentState,
                monitoringTasks: updatedTasks,
                activeMonitoringTasks
              });
              
              break;
            }
          }
          
          return { extendedStates };
        });
      },
      
      getOverdueMonitoringTasks: () => {
        const now = Date.now();
        const overdueTasks: MonitoringTask[] = [];
        
        for (const incidentState of get().extendedStates.values()) {
          for (const task of incidentState.monitoringTasks) {
            if (!task.completed && task.nextCheckDue < now && task.nextCheckDue !== Infinity) {
              overdueTasks.push(task);
            }
          }
        }
        
        return overdueTasks;
      },
      
      verifyResolution: (incidentId, verification) => {
        const verificationId = `ver-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        set(state => {
          const extendedStates = new Map(state.extendedStates);
          const incidentState = extendedStates.get(incidentId);
          
          if (incidentState) {
            const fullVerification: ResolutionVerification = {
              ...verification,
              verificationId,
              incidentId,
              verifiedAt: Date.now()
            };
            
            extendedStates.set(incidentId, {
              ...incidentState,
              resolutionVerifications: [
                ...incidentState.resolutionVerifications,
                fullVerification
              ]
            });
          }
          
          return { extendedStates };
        });
        
        // If verification successful, transition to resolved
        if (verification.isSuccessful) {
          get().transitionState(
            incidentId,
            'resolved',
            verification.verifiedBy,
            'Resolution verified successfully'
          );
        }
      },
      
      confirmResolution: (incidentId) => {
        set(state => {
          const extendedStates = new Map(state.extendedStates);
          const incidentState = extendedStates.get(incidentId);
          
          if (incidentState) {
            extendedStates.set(incidentId, {
              ...incidentState,
              resolutionConfirmed: true
            });
          }
          
          return { extendedStates };
        });
      },
      
      getExtendedState: (incidentId) => {
        return get().extendedStates.get(incidentId);
      },
      
      getIncidentsInState: (state) => {
        return Array.from(get().extendedStates.values()).filter(
          incident => incident.currentState === state
        );
      },
      
      getIncidentsRequiringHandover: () => {
        return Array.from(get().extendedStates.values()).filter(
          incident => incident.requiresHandoverInState
        );
      },
      
      getIncidentsBeingMonitored: () => {
        return Array.from(get().extendedStates.values()).filter(
          incident => incident.activeMonitoringTasks.length > 0
        );
      }
    }),
    {
      name: 'extended-incident-state-storage',
      getStorage: () => localStorage,
      serialize: (state) => {
        return JSON.stringify({
          ...state,
          extendedStates: Array.from(state.extendedStates.entries())
        });
      },
      deserialize: (str) => {
        const parsed = JSON.parse(str);
        return {
          ...parsed,
          extendedStates: new Map(parsed.extendedStates)
        };
      }
    }
  )
);

// Custom hooks
export function useIncidentExtendedState(incidentId: string) {
  return useExtendedIncidentStateStore(state => state.getExtendedState(incidentId));
}

export function useIncidentsInState(incidentState: IncidentState) {
  return useExtendedIncidentStateStore(state => state.getIncidentsInState(incidentState));
}

export function useIncidentsRequiringHandover() {
  return useExtendedIncidentStateStore(state => state.getIncidentsRequiringHandover());
}

export function useOverdueMonitoringTasks() {
  return useExtendedIncidentStateStore(state => state.getOverdueMonitoringTasks());
}
