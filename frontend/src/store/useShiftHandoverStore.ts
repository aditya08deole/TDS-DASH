/**
 * Shift Handover System
 * 
 * Enables context preservation during shift changes.
 * Incoming operators see what previous shift was working on.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ShiftHandover {
  id: string;
  shiftStart: Date;
  shiftEnd: Date;
  
  // Personnel
  outgoingOperator: string;
  incomingOperator: string;
  supervisorOnDuty: string;
  
  // System state at handover
  activeIncidents: {
    id: string;
    severity: string;
    description: string;
    startTime: Date;
    status: string;
    actionsTaken: string[];
    pendingActions: string[];
  }[];
  
  offlineDevices: {
    deviceId: string;
    deviceName: string;
    offlineSince: Date;
    lastKnownStatus: string;
  }[];
  
  recentEvents: {
    timestamp: Date;
    type: string;
    description: string;
  }[];
  
  // Operator notes
  concerns: string[];
  watchItems: string[];
  completedTasks: string[];
  pendingTasks: string[];
  
  // System health
  systemHealth: 'normal' | 'degraded' | 'critical';
  dataQualityIssues: string[];
  infrastructureIssues: string[];
  
  // Handover quality
  handoverComplete: boolean;
  incomingAcknowledged: boolean;
  questionsResolved: boolean;
  
  notes: string;
  timestamp: Date;
}

export interface ShiftStatus {
  currentShift: 'day' | 'evening' | 'night' | 'weekend';
  operatorOnDuty: string;
  shiftStartTime: Date;
  nextHandoverTime: Date;
  handoverNeeded: boolean;
}

interface ShiftHandoverStore {
  // State
  currentShift: ShiftStatus | null;
  handoverHistory: ShiftHandover[];
  pendingHandover: ShiftHandover | null;
  
  // Actions
  startShift: (operator: string, supervisor: string) => void;
  
  prepareHandover: (outgoingOperator: string) => ShiftHandover;
  
  completeHandover: (handover: ShiftHandover, incomingOperator: string) => void;
  
  addShiftNote: (note: string, type: 'concern' | 'watch' | 'completed' | 'pending') => void;
  
  getActiveHandover: () => ShiftHandover | null;
  
  getLastHandover: () => ShiftHandover | null;
  
  generateHandoverReport: (handoverId: string) => string;
}

export const useShiftHandoverStore = create<ShiftHandoverStore>()(
  persist(
    (set, get) => ({
      currentShift: null,
      handoverHistory: [],
      pendingHandover: null,
      
      startShift: (operator, supervisor) => {
        const now = new Date();
        const shiftDuration = 8 * 60 * 60 * 1000; // 8 hours
        
        const currentShift: ShiftStatus = {
          currentShift: determineShiftPeriod(now),
          operatorOnDuty: operator,
          shiftStartTime: now,
          nextHandoverTime: new Date(now.getTime() + shiftDuration),
          handoverNeeded: false
        };
        
        set({ currentShift });
      },
      
      prepareHandover: (outgoingOperator) => {
        const now = new Date();
        const state = get();
        
        // Gather current system state (would come from other stores)
        const handover: ShiftHandover = {
          id: `handover-${now.getTime()}`,
          shiftStart: state.currentShift?.shiftStartTime || now,
          shiftEnd: now,
          outgoingOperator,
          incomingOperator: '',
          supervisorOnDuty: 'Supervisor', // TODO: Get from shift status
          
          activeIncidents: [], // TODO: Get from incident store
          offlineDevices: [], // TODO: Get from device store
          recentEvents: [], // TODO: Get from audit log
          
          concerns: [],
          watchItems: [],
          completedTasks: [],
          pendingTasks: [],
          
          systemHealth: 'normal', // TODO: Get from system health
          dataQualityIssues: [],
          infrastructureIssues: [],
          
          handoverComplete: false,
          incomingAcknowledged: false,
          questionsResolved: false,
          
          notes: '',
          timestamp: now
        };
        
        set({ pendingHandover: handover });
        return handover;
      },
      
      completeHandover: (handover, incomingOperator) => {
        const completedHandover = {
          ...handover,
          incomingOperator,
          handoverComplete: true,
          incomingAcknowledged: true,
          questionsResolved: true
        };
        
        set(state => ({
          handoverHistory: [completedHandover, ...state.handoverHistory],
          pendingHandover: null
        }));
      },
      
      addShiftNote: (note, type) => {
        set(state => {
          if (!state.pendingHandover) return state;
          
          const updated = { ...state.pendingHandover };
          switch (type) {
            case 'concern':
              updated.concerns = [...updated.concerns, note];
              break;
            case 'watch':
              updated.watchItems = [...updated.watchItems, note];
              break;
            case 'completed':
              updated.completedTasks = [...updated.completedTasks, note];
              break;
            case 'pending':
              updated.pendingTasks = [...updated.pendingTasks, note];
              break;
          }
          
          return { pendingHandover: updated };
        });
      },
      
      getActiveHandover: () => {
        return get().pendingHandover;
      },
      
      getLastHandover: () => {
        const history = get().handoverHistory;
        return history.length > 0 ? history[0] : null;
      },
      
      generateHandoverReport: (handoverId) => {
        const handover = get().handoverHistory.find(h => h.id === handoverId);
        if (!handover) return 'Handover not found';
        
        return `
SHIFT HANDOVER REPORT
=====================

Shift Period: ${handover.shiftStart.toLocaleString()} - ${handover.shiftEnd.toLocaleString()}
Outgoing Operator: ${handover.outgoingOperator}
Incoming Operator: ${handover.incomingOperator}
Supervisor: ${handover.supervisorOnDuty}

SYSTEM STATUS
-------------
System Health: ${handover.systemHealth.toUpperCase()}
Active Incidents: ${handover.activeIncidents.length}
Offline Devices: ${handover.offlineDevices.length}

ACTIVE INCIDENTS
----------------
${handover.activeIncidents.map(inc => `
- [${inc.severity}] ${inc.description}
  Started: ${inc.startTime.toLocaleString()}
  Status: ${inc.status}
  Actions Taken: ${inc.actionsTaken.join(', ') || 'None'}
  Pending: ${inc.pendingActions.join(', ') || 'None'}
`).join('\n') || 'None'}

OFFLINE DEVICES
---------------
${handover.offlineDevices.map(dev => `
- ${dev.deviceName} (${dev.deviceId})
  Offline Since: ${dev.offlineSince.toLocaleString()}
  Last Status: ${dev.lastKnownStatus}
`).join('\n') || 'None'}

ITEMS REQUIRING ATTENTION
-------------------------
${handover.concerns.map(c => `! ${c}`).join('\n') || 'None'}

WATCH ITEMS
-----------
${handover.watchItems.map(w => `• ${w}`).join('\n') || 'None'}

PENDING TASKS
-------------
${handover.pendingTasks.map(t => `[ ] ${t}`).join('\n') || 'None'}

COMPLETED THIS SHIFT
--------------------
${handover.completedTasks.map(t => `[✓] ${t}`).join('\n') || 'None'}

ADDITIONAL NOTES
----------------
${handover.notes || 'None'}

DATA QUALITY ISSUES
-------------------
${handover.dataQualityIssues.join('\n') || 'None'}

INFRASTRUCTURE ISSUES
---------------------
${handover.infrastructureIssues.join('\n') || 'None'}

HANDOVER STATUS
---------------
Complete: ${handover.handoverComplete ? 'Yes' : 'No'}
Acknowledged: ${handover.incomingAcknowledged ? 'Yes' : 'No'}
Questions Resolved: ${handover.questionsResolved ? 'Yes' : 'No'}

---
Generated: ${new Date().toLocaleString()}
        `.trim();
      }
    }),
    {
      name: 'shift-handover',
      version: 1
    }
  )
);

function determineShiftPeriod(date: Date): 'day' | 'evening' | 'night' | 'weekend' {
  const day = date.getDay();
  const hour = date.getHours();
  
  if (day === 0 || day === 6) return 'weekend';
  if (hour >= 6 && hour < 14) return 'day';
  if (hour >= 14 && hour < 22) return 'evening';
  return 'night';
}
