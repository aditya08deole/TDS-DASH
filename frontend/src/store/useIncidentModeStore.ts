/**
 * Incident Mode Store
 * 
 * Manages emergency mode state, activation, and exit conditions.
 * Designed for 2 AM crisis operation.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  IncidentModeState,
  IncidentModeStatus,
  IncidentModeActivation,
  IncidentModeExit,
  IncidentModeConfig,
  IncidentModeExitRecord,
  DEFAULT_INCIDENT_MODE_CONFIG,
  EmergencyIncidentSummary
} from '../types/incidentMode';

interface IncidentModeStore {
  // State
  mode: IncidentModeState | null;
  config: IncidentModeConfig;
  emergencySummary: EmergencyIncidentSummary | null;
  
  // Actions
  activateIncidentMode: (
    trigger: IncidentModeActivation,
    reason: string,
    activatedBy: string,
    focusedIncidentId?: string
  ) => void;
  
  exitIncidentMode: (
    exitTrigger: IncidentModeExit,
    exitedBy: string,
    notes?: string
  ) => void;
  
  updateEmergencySummary: (summary: EmergencyIncidentSummary) => void;
  
  checkAutoActivation: (
    criticalIncidents: any[],
    emergencyIncidents: any[]
  ) => boolean;
  
  checkExitConditions: () => void;
  
  setFocusedIncident: (incidentId: string) => void;
  
  updateConfig: (config: Partial<IncidentModeConfig>) => void;
  
  isIncidentMode: () => boolean;
}

export const useIncidentModeStore = create<IncidentModeStore>()(
  persist(
    (set, get) => ({
      mode: null,
      config: DEFAULT_INCIDENT_MODE_CONFIG,
      emergencySummary: null,
      
      activateIncidentMode: (trigger, reason, activatedBy, focusedIncidentId) => {
        const now = new Date();
        const currentMode = get().mode;
        
        // Log activation in audit trail (would be imported)
        console.log(`[INCIDENT MODE] Activated by ${activatedBy}: ${reason}`);
        
        const newMode: IncidentModeState = {
          isActive: true,
          status: trigger.includes('critical') ? 'critical-incident' : 'incident',
          activatedAt: now,
          activatedBy,
          activationTrigger: trigger,
          activationReason: reason,
          focusedIncidentId: focusedIncidentId || null,
          affectedLocationIds: [],
          affectedDeviceIds: [],
          primaryGuidance: 'Critical incident detected. Assess situation and take appropriate action.',
          suggestedActions: [
            'Review incident details and severity',
            'Verify data confidence levels',
            'Contact on-call supervisor if needed',
            'Document all actions taken'
          ],
          mapFocused: true,
          autoRefreshEnabled: true,
          notificationsSupressed: get().config.suppressNonCriticalAlerts,
          canExit: false,
          exitConditions: {
            allIncidentsResolved: false,
            criticalIncidentsCleared: false,
            manualAcknowledgmentRequired: true
          },
          previousExits: currentMode?.previousExits || [],
          totalActivations: (currentMode?.totalActivations || 0) + 1,
          avgDuration: currentMode?.avgDuration || 0
        };
        
        set({ mode: newMode });
        
        // Notify if configured
        if (get().config.notifyOnActivation) {
          // Would trigger notification system
          console.log('[INCIDENT MODE] Activation notification sent');
        }
      },
      
      exitIncidentMode: (exitTrigger, exitedBy, notes) => {
        const currentMode = get().mode;
        if (!currentMode) return;
        
        const now = new Date();
        const duration = Math.floor((now.getTime() - currentMode.activatedAt.getTime()) / 60000);
        
        const exitRecord: IncidentModeExitRecord = {
          exitedAt: now,
          exitedBy,
          exitTrigger,
          duration,
          incidentsResolved: 0, // Would come from incident store
          notes
        };
        
        // Log exit in audit trail
        console.log(`[INCIDENT MODE] Exited by ${exitedBy}: ${exitTrigger}`);
        
        // Calculate new average duration
        const allExits = [...currentMode.previousExits, exitRecord];
        const avgDuration = allExits.reduce((sum, exit) => sum + exit.duration, 0) / allExits.length;
        
        set({
          mode: {
            ...currentMode,
            isActive: false,
            status: 'normal',
            previousExits: allExits,
            avgDuration
          }
        });
        
        // Notify if configured
        if (get().config.notifyOnExit) {
          console.log('[INCIDENT MODE] Exit notification sent');
        }
        
        // After a delay, clear the mode entirely
        setTimeout(() => {
          set({ mode: null, emergencySummary: null });
        }, 5000);
      },
      
      updateEmergencySummary: (summary) => {
        set({ emergencySummary: summary });
        
        const mode = get().mode;
        if (mode) {
          set({
            mode: {
              ...mode,
              primaryGuidance: summary.whatThisMeans,
              suggestedActions: summary.suggestedNextSteps,
              dataConfidenceWarning: summary.dataConfidence.warning
            }
          });
        }
      },
      
      checkAutoActivation: (criticalIncidents, emergencyIncidents) => {
        const { config, mode } = get();
        
        // Already in incident mode
        if (mode?.isActive) return false;
        
        // Check emergency threshold
        if (config.autoActivateOnSeverity === 'emergency' && emergencyIncidents.length > 0) {
          get().activateIncidentMode(
            'automatic-threshold',
            `Emergency incident detected: ${emergencyIncidents[0].title}`,
            'System',
            emergencyIncidents[0].id
          );
          return true;
        }
        
        // Check critical threshold
        if (config.autoActivateOnSeverity === 'critical' && criticalIncidents.length > 0) {
          get().activateIncidentMode(
            'automatic-threshold',
            `Critical incident detected: ${criticalIncidents[0].title}`,
            'System',
            criticalIncidents[0].id
          );
          return true;
        }
        
        // Check multiple incidents threshold
        const totalIncidents = criticalIncidents.length + emergencyIncidents.length;
        if (totalIncidents >= config.autoActivateOnMultiple) {
          get().activateIncidentMode(
            'automatic-multiple',
            `${totalIncidents} critical incidents detected simultaneously`,
            'System'
          );
          return true;
        }
        
        return false;
      },
      
      checkExitConditions: () => {
        const mode = get().mode;
        if (!mode || !mode.isActive) return;
        
        // Would check with incident store for actual conditions
        // For now, just update the structure
        const allResolved = false; // TODO: Check incident store
        const criticalCleared = false; // TODO: Check incident store
        
        const exitConditions = {
          allIncidentsResolved: allResolved,
          criticalIncidentsCleared: criticalCleared,
          manualAcknowledgmentRequired: get().config.requireAdminForManualExit
        };
        
        const canExit = allResolved || (criticalCleared && !exitConditions.manualAcknowledgmentRequired);
        
        set({
          mode: {
            ...mode,
            exitConditions,
            canExit
          }
        });
        
        // Auto-exit if conditions met and enabled
        if (canExit && get().config.enableAutoExit && allResolved) {
          setTimeout(() => {
            if (get().mode?.canExit) {
              get().exitIncidentMode('all-resolved', 'System (auto-exit)');
            }
          }, get().config.autoExitDelay * 60000);
        }
      },
      
      setFocusedIncident: (incidentId) => {
        const mode = get().mode;
        if (mode) {
          set({
            mode: {
              ...mode,
              focusedIncidentId: incidentId
            }
          });
        }
      },
      
      updateConfig: (newConfig) => {
        set({ config: { ...get().config, ...newConfig } });
      },
      
      isIncidentMode: () => {
        return get().mode?.isActive ?? false;
      }
    }),
    {
      name: 'incident-mode',
      version: 1,
      partialize: (state) => ({
        config: state.config,
        mode: state.mode?.isActive ? state.mode : null
      })
    }
  )
);

/**
 * Hook to check if incident mode is active
 */
export function useIsIncidentMode(): boolean {
  return useIncidentModeStore(state => state.mode?.isActive ?? false);
}

/**
 * Hook to get emergency summary
 */
export function useEmergencySummary(): EmergencyIncidentSummary | null {
  return useIncidentModeStore(state => state.emergencySummary);
}
