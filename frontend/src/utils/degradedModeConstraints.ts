/**
 * Degraded Mode Constraints
 * 
 * Appropriate interaction limitations for offline/degraded conditions
 * Prevents actions requiring guaranteed connectivity
 * Allows read-only critical access
 * 
 * Design Philosophy:
 * - Disable configuration changes that need server sync
 * - Prevent alert acknowledgment/dismissal (can't guarantee delivery)
 * - Allow viewing critical data (incidents, alerts, status)
 * - Clear messaging about what's disabled and why
 */

import create from 'zustand';
import { NetworkState, useNetworkHealthStore } from './networkHealth';

export type ConstraintLevel = 'none' | 'partial' | 'strict';

export interface ActionConstraint {
  actionId: string;
  actionName: string;
  category: string;
  
  // Constraint rules
  allowedInOnline: boolean;
  allowedInDegraded: boolean;
  allowedInOffline: boolean;
  
  // Requires confirmation in degraded?
  requiresConfirmationInDegraded: boolean;
  degradedWarningMessage?: string;
  
  // Alternative action available?
  alternativeInDegraded?: string;
  alternativeInOffline?: string;
}

export interface ConstraintCategory {
  categoryId: string;
  categoryName: string;
  description: string;
  actions: string[]; // action IDs
}

interface DegradedModeConstraintsStore {
  constraintLevel: ConstraintLevel;
  
  // Action registry
  actions: Record<string, ActionConstraint>;
  categories: Record<string, ConstraintCategory>;
  
  // Methods
  registerAction: (action: ActionConstraint) => void;
  isActionAllowed: (actionId: string, networkState?: NetworkState) => boolean;
  getActionConstraint: (actionId: string) => ActionConstraint | null;
  requiresConfirmation: (actionId: string, networkState?: NetworkState) => boolean;
  getDisabledReason: (actionId: string, networkState?: NetworkState) => string | null;
  
  setConstraintLevel: (level: ConstraintLevel) => void;
}

// Predefined action constraints
const PREDEFINED_ACTIONS: ActionConstraint[] = [
  // Critical - Always allowed (read-only)
  {
    actionId: 'view_incidents',
    actionName: 'View Incidents',
    category: 'viewing',
    allowedInOnline: true,
    allowedInDegraded: true,
    allowedInOffline: true,
    requiresConfirmationInDegraded: false
  },
  {
    actionId: 'view_alerts',
    actionName: 'View Alerts',
    category: 'viewing',
    allowedInOnline: true,
    allowedInDegraded: true,
    allowedInOffline: true,
    requiresConfirmationInDegraded: false
  },
  {
    actionId: 'view_system_health',
    actionName: 'View System Health',
    category: 'viewing',
    allowedInOnline: true,
    allowedInDegraded: true,
    allowedInOffline: true,
    requiresConfirmationInDegraded: false
  },
  {
    actionId: 'view_devices',
    actionName: 'View Devices',
    category: 'viewing',
    allowedInOnline: true,
    allowedInDegraded: true,
    allowedInOffline: true,
    requiresConfirmationInDegraded: false
  },
  
  // Incident Management - Restricted in degraded/offline
  {
    actionId: 'acknowledge_incident',
    actionName: 'Acknowledge Incident',
    category: 'incident_management',
    allowedInOnline: true,
    allowedInDegraded: false,
    allowedInOffline: false,
    requiresConfirmationInDegraded: false,
    degradedWarningMessage: 'Cannot acknowledge incidents in degraded mode. Acknowledgment requires guaranteed server delivery.',
    alternativeInDegraded: 'Add operator note instead'
  },
  {
    actionId: 'resolve_incident',
    actionName: 'Resolve Incident',
    category: 'incident_management',
    allowedInOnline: true,
    allowedInDegraded: false,
    allowedInOffline: false,
    requiresConfirmationInDegraded: false,
    degradedWarningMessage: 'Cannot resolve incidents in degraded mode. Resolution requires server confirmation.'
  },
  {
    actionId: 'escalate_incident',
    actionName: 'Escalate Incident',
    category: 'incident_management',
    allowedInOnline: true,
    allowedInDegraded: false,
    allowedInOffline: false,
    requiresConfirmationInDegraded: false,
    degradedWarningMessage: 'Cannot escalate incidents in degraded mode. Escalation notifications may not be delivered.'
  },
  {
    actionId: 'add_operator_note',
    actionName: 'Add Operator Note (Local)',
    category: 'incident_management',
    allowedInOnline: true,
    allowedInDegraded: true,
    allowedInOffline: true,
    requiresConfirmationInDegraded: true,
    degradedWarningMessage: 'Note will be saved locally and synced when connection is restored.'
  },
  
  // Alert Management - Restricted
  {
    actionId: 'dismiss_alert',
    actionName: 'Dismiss Alert',
    category: 'alert_management',
    allowedInOnline: true,
    allowedInDegraded: false,
    allowedInOffline: false,
    requiresConfirmationInDegraded: false,
    degradedWarningMessage: 'Cannot dismiss alerts in degraded mode. Dismissal must be synchronized with server.'
  },
  {
    actionId: 'snooze_alert',
    actionName: 'Snooze Alert',
    category: 'alert_management',
    allowedInOnline: true,
    allowedInDegraded: false,
    allowedInOffline: false,
    requiresConfirmationInDegraded: false,
    degradedWarningMessage: 'Cannot snooze alerts in degraded mode. Snooze state must be synchronized.'
  },
  
  // Configuration - Blocked in degraded/offline
  {
    actionId: 'update_settings',
    actionName: 'Update Settings',
    category: 'configuration',
    allowedInOnline: true,
    allowedInDegraded: false,
    allowedInOffline: false,
    requiresConfirmationInDegraded: false,
    degradedWarningMessage: 'Cannot modify settings in degraded mode. Settings changes require server synchronization.'
  },
  {
    actionId: 'add_recipient',
    actionName: 'Add Alert Recipient',
    category: 'configuration',
    allowedInOnline: true,
    allowedInDegraded: false,
    allowedInOffline: false,
    requiresConfirmationInDegraded: false,
    degradedWarningMessage: 'Cannot add recipients in degraded mode. Recipient changes require immediate server update.'
  },
  {
    actionId: 'modify_thresholds',
    actionName: 'Modify Alert Thresholds',
    category: 'configuration',
    allowedInOnline: true,
    allowedInDegraded: false,
    allowedInOffline: false,
    requiresConfirmationInDegraded: false,
    degradedWarningMessage: 'Cannot modify thresholds in degraded mode. Threshold changes affect real-time alerting.'
  },
  
  // Device Management - Restricted
  {
    actionId: 'reboot_device',
    actionName: 'Reboot Device',
    category: 'device_management',
    allowedInOnline: true,
    allowedInDegraded: false,
    allowedInOffline: false,
    requiresConfirmationInDegraded: false,
    degradedWarningMessage: 'Cannot reboot devices in degraded mode. Command delivery cannot be guaranteed.'
  },
  {
    actionId: 'update_device_config',
    actionName: 'Update Device Configuration',
    category: 'device_management',
    allowedInOnline: true,
    allowedInDegraded: false,
    allowedInOffline: false,
    requiresConfirmationInDegraded: false,
    degradedWarningMessage: 'Cannot update device configuration in degraded mode. Configuration changes require reliable connection.'
  },
  
  // Reports - Restricted in offline, warned in degraded
  {
    actionId: 'generate_report',
    actionName: 'Generate Report',
    category: 'reports',
    allowedInOnline: true,
    allowedInDegraded: true,
    allowedInOffline: false,
    requiresConfirmationInDegraded: true,
    degradedWarningMessage: 'Report generation may take longer than usual due to degraded connection. Consider waiting for better connectivity.',
    alternativeInOffline: 'View cached incident history'
  },
  {
    actionId: 'export_data',
    actionName: 'Export Data',
    category: 'reports',
    allowedInOnline: true,
    allowedInDegraded: true,
    allowedInOffline: false,
    requiresConfirmationInDegraded: true,
    degradedWarningMessage: 'Data export may be incomplete or slow due to degraded connection.'
  },
  
  // Shift Handover - Allowed with warning
  {
    actionId: 'create_handover',
    actionName: 'Create Shift Handover',
    category: 'handover',
    allowedInOnline: true,
    allowedInDegraded: true,
    allowedInOffline: true,
    requiresConfirmationInDegraded: true,
    degradedWarningMessage: 'Handover will be saved locally and synchronized when connection is restored.',
    alternativeInDegraded: 'Create local handover note'
  },
  {
    actionId: 'view_handover',
    actionName: 'View Shift Handover',
    category: 'handover',
    allowedInOnline: true,
    allowedInDegraded: true,
    allowedInOffline: true,
    requiresConfirmationInDegraded: false
  }
];

const PREDEFINED_CATEGORIES: ConstraintCategory[] = [
  {
    categoryId: 'viewing',
    categoryName: 'Viewing & Monitoring',
    description: 'Read-only access to system data',
    actions: ['view_incidents', 'view_alerts', 'view_system_health', 'view_devices']
  },
  {
    categoryId: 'incident_management',
    categoryName: 'Incident Management',
    description: 'Actions that modify incident state',
    actions: ['acknowledge_incident', 'resolve_incident', 'escalate_incident', 'add_operator_note']
  },
  {
    categoryId: 'alert_management',
    categoryName: 'Alert Management',
    description: 'Actions that modify alert state',
    actions: ['dismiss_alert', 'snooze_alert']
  },
  {
    categoryId: 'configuration',
    categoryName: 'System Configuration',
    description: 'Settings and configuration changes',
    actions: ['update_settings', 'add_recipient', 'modify_thresholds']
  },
  {
    categoryId: 'device_management',
    categoryName: 'Device Management',
    description: 'Direct device control actions',
    actions: ['reboot_device', 'update_device_config']
  },
  {
    categoryId: 'reports',
    categoryName: 'Reports & Exports',
    description: 'Data export and report generation',
    actions: ['generate_report', 'export_data']
  },
  {
    categoryId: 'handover',
    categoryName: 'Shift Handover',
    description: 'Operational continuity actions',
    actions: ['create_handover', 'view_handover']
  }
];

export const useDegradedModeConstraintsStore = create<DegradedModeConstraintsStore>((set, get) => {
  // Initialize with predefined actions
  const actionsMap: Record<string, ActionConstraint> = {};
  PREDEFINED_ACTIONS.forEach(action => {
    actionsMap[action.actionId] = action;
  });
  
  const categoriesMap: Record<string, ConstraintCategory> = {};
  PREDEFINED_CATEGORIES.forEach(category => {
    categoriesMap[category.categoryId] = category;
  });
  
  return {
    constraintLevel: 'partial',
    actions: actionsMap,
    categories: categoriesMap,
    
    registerAction: (action) => {
      set(state => ({
        actions: {
          ...state.actions,
          [action.actionId]: action
        }
      }));
    },
    
    isActionAllowed: (actionId, networkState) => {
      const action = get().actions[actionId];
      
      if (!action) {
        // Unknown action, be conservative and disallow
        return false;
      }
      
      const currentState = networkState || useNetworkHealthStore.getState().currentState;
      
      switch (currentState) {
        case 'online':
          return action.allowedInOnline;
        case 'degraded':
          return action.allowedInDegraded;
        case 'offline':
          return action.allowedInOffline;
        default:
          return false;
      }
    },
    
    getActionConstraint: (actionId) => {
      return get().actions[actionId] || null;
    },
    
    requiresConfirmation: (actionId, networkState) => {
      const action = get().actions[actionId];
      
      if (!action) {
        return false;
      }
      
      const currentState = networkState || useNetworkHealthStore.getState().currentState;
      
      if (currentState === 'degraded') {
        return action.requiresConfirmationInDegraded;
      }
      
      return false;
    },
    
    getDisabledReason: (actionId, networkState) => {
      const action = get().actions[actionId];
      
      if (!action) {
        return 'Unknown action';
      }
      
      const currentState = networkState || useNetworkHealthStore.getState().currentState;
      const isAllowed = get().isActionAllowed(actionId, currentState);
      
      if (isAllowed) {
        return null;
      }
      
      if (currentState === 'degraded' && action.degradedWarningMessage) {
        return action.degradedWarningMessage;
      }
      
      // Generic messages
      if (currentState === 'offline') {
        return `Cannot ${action.actionName.toLowerCase()} while offline. This action requires an active connection.`;
      }
      
      if (currentState === 'degraded') {
        return `Cannot ${action.actionName.toLowerCase()} in degraded mode. This action requires reliable connectivity.`;
      }
      
      return 'Action not allowed in current network state';
    },
    
    setConstraintLevel: (level) => {
      set({ constraintLevel: level });
    }
  };
});

/**
 * Custom hooks
 */
export function useActionConstraint(actionId: string) {
  const networkState = useNetworkHealthStore(state => state.currentState);
  
  return useDegradedModeConstraintsStore(state => ({
    isAllowed: state.isActionAllowed(actionId, networkState),
    requiresConfirmation: state.requiresConfirmation(actionId, networkState),
    disabledReason: state.getDisabledReason(actionId, networkState),
    action: state.getActionConstraint(actionId)
  }));
}

export function useCategoryConstraints(categoryId: string) {
  const networkState = useNetworkHealthStore(state => state.currentState);
  const constraints = useDegradedModeConstraintsStore();
  
  const category = constraints.categories[categoryId];
  
  if (!category) {
    return null;
  }
  
  const actionStatuses = category.actions.map(actionId => {
    const action = constraints.actions[actionId];
    return {
      actionId,
      action,
      isAllowed: constraints.isActionAllowed(actionId, networkState),
      requiresConfirmation: constraints.requiresConfirmation(actionId, networkState),
      disabledReason: constraints.getDisabledReason(actionId, networkState)
    };
  });
  
  const allowedCount = actionStatuses.filter(a => a.isAllowed).length;
  const totalCount = actionStatuses.length;
  
  return {
    category,
    actions: actionStatuses,
    allowedCount,
    totalCount,
    allAllowed: allowedCount === totalCount,
    noneAllowed: allowedCount === 0
  };
}

/**
 * Get all constraints for current network state
 */
export function getAllConstraints() {
  const networkState = useNetworkHealthStore.getState().currentState;
  const store = useDegradedModeConstraintsStore.getState();
  
  const disabledActions: Array<{
    actionId: string;
    actionName: string;
    category: string;
    reason: string;
    alternative?: string;
  }> = [];
  
  Object.values(store.actions).forEach(action => {
    if (!store.isActionAllowed(action.actionId, networkState)) {
      disabledActions.push({
        actionId: action.actionId,
        actionName: action.actionName,
        category: action.category,
        reason: store.getDisabledReason(action.actionId, networkState) || 'Not allowed',
        alternative: networkState === 'degraded' 
          ? action.alternativeInDegraded 
          : action.alternativeInOffline
      });
    }
  });
  
  return {
    networkState,
    disabledActions,
    disabledCount: disabledActions.length,
    totalActions: Object.keys(store.actions).length
  };
}
