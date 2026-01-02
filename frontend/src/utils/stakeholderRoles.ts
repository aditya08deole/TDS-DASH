/**
 * Stakeholder Role Definitions and Permissions
 * 
 * Defines four primary stakeholder categories with distinct information needs:
 * - Operator: Control-room staff, engineers, responders (detailed, immediate)
 * - Administrator: System owners, governance roles (configuration, audit)
 * - Decision-Maker: Management, officials, regulators (summaries, outcomes)
 * - Public: Citizens, media, external viewers (transparent, non-sensitive)
 * 
 * Design Principles:
 * - Single authoritative data source for all views
 * - Role-based information boundaries (not just access control)
 * - Consistent data, differentiated framing and aggregation
 * - Public-safe defaults with explicit opt-in for sensitive data
 */

import create from 'zustand';
import { persist } from 'zustand/middleware';

export type StakeholderRole = 'operator' | 'administrator' | 'decision_maker' | 'public';

export interface RoleDefinition {
  role: StakeholderRole;
  displayName: string;
  description: string;
  
  // Information access levels
  capabilities: {
    // Data visibility
    viewRawSensorData: boolean;
    viewDetailedIncidents: boolean;
    viewInternalAlerts: boolean;
    viewSystemHealth: boolean;
    viewDeviceIdentifiers: boolean;
    viewOperatorNotes: boolean;
    viewAuditLogs: boolean;
    viewConfidenceScores: boolean;
    
    // Operational actions
    acknowledgeIncidents: boolean;
    modifySettings: boolean;
    generateReports: boolean;
    manageUsers: boolean;
    controlDevices: boolean;
    
    // System access
    accessRealTimeData: boolean;
    accessHistoricalData: boolean;
    accessPredictiveAnalytics: boolean;
    
    // Communication
    seeOperationalLanguage: boolean;
    seePublicLanguage: boolean;
    seeTechnicalDetails: boolean;
    
    // View switching
    canSwitchToOperatorView: boolean;
    canSwitchToAdminView: boolean;
    canSwitchToDecisionMakerView: boolean;
    canSwitchToPublicView: boolean;
  };
  
  // Data filtering rules
  dataFilters: {
    // Incident filtering
    minIncidentSeverity?: 'minor' | 'major' | 'critical';
    showResolvedIncidents: boolean;
    showPredictiveAlerts: boolean;
    aggregateIncidents: boolean; // Show counts vs individual items
    
    // Device filtering
    showOfflineDevices: boolean;
    showMaintenanceMode: boolean;
    showDeviceDetails: boolean;
    
    // Temporal filtering
    maxHistoryDays: number;
    showFutureProjections: boolean;
    
    // Spatial filtering
    showPreciseLocations: boolean;
    aggregateByRegion: boolean;
    
    // Metric filtering
    showRawMetrics: boolean;
    showDerivedMetrics: boolean;
    showHealthScores: boolean;
  };
  
  // Presentation preferences
  presentation: {
    // Complexity level
    complexityLevel: 'minimal' | 'simplified' | 'standard' | 'detailed' | 'technical';
    
    // Language tone
    languageTone: 'public' | 'professional' | 'technical';
    
    // Default visualizations
    preferredChartTypes: string[];
    
    // Dashboard layout
    defaultDashboard: 'public' | 'summary' | 'operational' | 'administrative';
    
    // Refresh rates
    dataRefreshSeconds: number;
    
    // Density
    informationDensity: 'low' | 'medium' | 'high';
  };
}

// Role definitions
export const ROLE_DEFINITIONS: Record<StakeholderRole, RoleDefinition> = {
  operator: {
    role: 'operator',
    displayName: 'Operator',
    description: 'Control-room staff, engineers, on-call responders requiring immediate, detailed operational context',
    
    capabilities: {
      viewRawSensorData: true,
      viewDetailedIncidents: true,
      viewInternalAlerts: true,
      viewSystemHealth: true,
      viewDeviceIdentifiers: true,
      viewOperatorNotes: true,
      viewAuditLogs: false, // Limited to own actions
      viewConfidenceScores: true,
      
      acknowledgeIncidents: true,
      modifySettings: false, // Requires admin
      generateReports: true,
      manageUsers: false,
      controlDevices: true, // Within scope
      
      accessRealTimeData: true,
      accessHistoricalData: true,
      accessPredictiveAnalytics: true,
      
      seeOperationalLanguage: true,
      seePublicLanguage: false,
      seeTechnicalDetails: true,
      
      canSwitchToOperatorView: true,
      canSwitchToAdminView: false,
      canSwitchToDecisionMakerView: true, // Can preview what leaders see
      canSwitchToPublicView: true // Can preview public view
    },
    
    dataFilters: {
      minIncidentSeverity: undefined, // See all
      showResolvedIncidents: true,
      showPredictiveAlerts: true,
      aggregateIncidents: false, // Individual incidents
      
      showOfflineDevices: true,
      showMaintenanceMode: true,
      showDeviceDetails: true,
      
      maxHistoryDays: 90,
      showFutureProjections: true,
      
      showPreciseLocations: true,
      aggregateByRegion: false,
      
      showRawMetrics: true,
      showDerivedMetrics: true,
      showHealthScores: true
    },
    
    presentation: {
      complexityLevel: 'technical',
      languageTone: 'technical',
      preferredChartTypes: ['line', 'scatter', 'heatmap', 'timeseries'],
      defaultDashboard: 'operational',
      dataRefreshSeconds: 10,
      informationDensity: 'high'
    }
  },
  
  administrator: {
    role: 'administrator',
    displayName: 'Administrator',
    description: 'System owners, technical leads, governance roles requiring configuration and auditability',
    
    capabilities: {
      viewRawSensorData: true,
      viewDetailedIncidents: true,
      viewInternalAlerts: true,
      viewSystemHealth: true,
      viewDeviceIdentifiers: true,
      viewOperatorNotes: true,
      viewAuditLogs: true, // Full audit access
      viewConfidenceScores: true,
      
      acknowledgeIncidents: true,
      modifySettings: true, // Full configuration
      generateReports: true,
      manageUsers: true, // User management
      controlDevices: true,
      
      accessRealTimeData: true,
      accessHistoricalData: true,
      accessPredictiveAnalytics: true,
      
      seeOperationalLanguage: true,
      seePublicLanguage: true, // Can see both
      seeTechnicalDetails: true,
      
      canSwitchToOperatorView: true,
      canSwitchToAdminView: true,
      canSwitchToDecisionMakerView: true,
      canSwitchToPublicView: true // Can switch to any view
    },
    
    dataFilters: {
      minIncidentSeverity: undefined,
      showResolvedIncidents: true,
      showPredictiveAlerts: true,
      aggregateIncidents: false,
      
      showOfflineDevices: true,
      showMaintenanceMode: true,
      showDeviceDetails: true,
      
      maxHistoryDays: 365, // Full year
      showFutureProjections: true,
      
      showPreciseLocations: true,
      aggregateByRegion: false,
      
      showRawMetrics: true,
      showDerivedMetrics: true,
      showHealthScores: true
    },
    
    presentation: {
      complexityLevel: 'detailed',
      languageTone: 'professional',
      preferredChartTypes: ['line', 'bar', 'table', 'audit-log'],
      defaultDashboard: 'administrative',
      dataRefreshSeconds: 30,
      informationDensity: 'high'
    }
  },
  
  decision_maker: {
    role: 'decision_maker',
    displayName: 'Decision-Maker',
    description: 'Management, government authorities, regulators requiring high-level summaries and outcomes',
    
    capabilities: {
      viewRawSensorData: false, // Aggregated only
      viewDetailedIncidents: false, // Summaries only
      viewInternalAlerts: false,
      viewSystemHealth: true, // High-level status
      viewDeviceIdentifiers: false,
      viewOperatorNotes: false,
      viewAuditLogs: true, // Compliance oversight
      viewConfidenceScores: false, // Simplified to risk levels
      
      acknowledgeIncidents: false,
      modifySettings: false,
      generateReports: true, // Executive reports
      manageUsers: false,
      controlDevices: false,
      
      accessRealTimeData: true, // But aggregated
      accessHistoricalData: true, // Trends
      accessPredictiveAnalytics: true, // Risk forecasts
      
      seeOperationalLanguage: false,
      seePublicLanguage: false, // Professional summaries
      seeTechnicalDetails: false,
      
      canSwitchToOperatorView: false,
      canSwitchToAdminView: false,
      canSwitchToDecisionMakerView: true,
      canSwitchToPublicView: true // Can preview public view
    },
    
    dataFilters: {
      minIncidentSeverity: 'major', // Only significant incidents
      showResolvedIncidents: false, // Focus on active
      showPredictiveAlerts: true, // Risk awareness
      aggregateIncidents: true, // Counts and trends
      
      showOfflineDevices: false, // Overall availability
      showMaintenanceMode: false,
      showDeviceDetails: false,
      
      maxHistoryDays: 30, // Monthly trends
      showFutureProjections: true, // Planning
      
      showPreciseLocations: false,
      aggregateByRegion: true, // Regional summaries
      
      showRawMetrics: false,
      showDerivedMetrics: true, // KPIs
      showHealthScores: true // Overall health
    },
    
    presentation: {
      complexityLevel: 'simplified',
      languageTone: 'professional',
      preferredChartTypes: ['bar', 'pie', 'gauge', 'trend'],
      defaultDashboard: 'summary',
      dataRefreshSeconds: 60,
      informationDensity: 'medium'
    }
  },
  
  public: {
    role: 'public',
    displayName: 'Public Viewer',
    description: 'Citizens, media, non-technical stakeholders requiring transparent, non-sensitive information',
    
    capabilities: {
      viewRawSensorData: false,
      viewDetailedIncidents: false,
      viewInternalAlerts: false,
      viewSystemHealth: true, // Overall status only
      viewDeviceIdentifiers: false,
      viewOperatorNotes: false,
      viewAuditLogs: false,
      viewConfidenceScores: false,
      
      acknowledgeIncidents: false,
      modifySettings: false,
      generateReports: false,
      manageUsers: false,
      controlDevices: false,
      
      accessRealTimeData: true, // Public metrics only
      accessHistoricalData: true, // Limited history
      accessPredictiveAnalytics: false,
      
      seeOperationalLanguage: false,
      seePublicLanguage: true,
      seeTechnicalDetails: false,
      
      canSwitchToOperatorView: false,
      canSwitchToAdminView: false,
      canSwitchToDecisionMakerView: false,
      canSwitchToPublicView: true
    },
    
    dataFilters: {
      minIncidentSeverity: 'critical', // Only public-affecting incidents
      showResolvedIncidents: false,
      showPredictiveAlerts: false,
      aggregateIncidents: true, // High-level only
      
      showOfflineDevices: false,
      showMaintenanceMode: false,
      showDeviceDetails: false,
      
      maxHistoryDays: 7, // Weekly overview
      showFutureProjections: false,
      
      showPreciseLocations: false,
      aggregateByRegion: true,
      
      showRawMetrics: false,
      showDerivedMetrics: false,
      showHealthScores: true // Public health indicator
    },
    
    presentation: {
      complexityLevel: 'minimal',
      languageTone: 'public',
      preferredChartTypes: ['gauge', 'status', 'simple-bar'],
      defaultDashboard: 'public',
      dataRefreshSeconds: 300, // 5 minutes
      informationDensity: 'low'
    }
  }
};

// Zustand store for current stakeholder context
interface StakeholderStore {
  currentRole: StakeholderRole;
  currentUser?: {
    id: string;
    name: string;
    email: string;
    roles: StakeholderRole[];
  };
  
  // Methods
  setRole: (role: StakeholderRole) => void;
  setUser: (user: StakeholderStore['currentUser']) => void;
  getRoleDefinition: () => RoleDefinition;
  hasCapability: (capability: keyof RoleDefinition['capabilities']) => boolean;
  canSwitchTo: (targetRole: StakeholderRole) => boolean;
  
  // Audit
  logViewSwitch: (fromRole: StakeholderRole, toRole: StakeholderRole, reason?: string) => void;
}

export const useStakeholderStore = create<StakeholderStore>()(
  persist(
    (set, get) => ({
      currentRole: 'public', // Default to most restricted
      currentUser: undefined,
      
      setRole: (role) => {
        const fromRole = get().currentRole;
        
        // Validate role switch is allowed
        if (!get().canSwitchTo(role)) {
          console.error(`[Stakeholder] Role switch denied: ${fromRole} → ${role}`);
          return;
        }
        
        set({ currentRole: role });
        get().logViewSwitch(fromRole, role);
      },
      
      setUser: (user) => {
        set({ currentUser: user });
        
        // Auto-set role based on user's roles
        if (user && user.roles.length > 0) {
          // Default to highest privilege role
          const roleOrder: StakeholderRole[] = ['administrator', 'operator', 'decision_maker', 'public'];
          const assignedRole = roleOrder.find(r => user.roles.includes(r)) || 'public';
          set({ currentRole: assignedRole });
        }
      },
      
      getRoleDefinition: () => {
        return ROLE_DEFINITIONS[get().currentRole];
      },
      
      hasCapability: (capability) => {
        const role = get().getRoleDefinition();
        return role.capabilities[capability];
      },
      
      canSwitchTo: (targetRole) => {
        const currentRole = get().currentRole;
        const currentDef = ROLE_DEFINITIONS[currentRole];
        
        // Check if current role has permission to switch
        switch (targetRole) {
          case 'operator':
            return currentDef.capabilities.canSwitchToOperatorView;
          case 'administrator':
            return currentDef.capabilities.canSwitchToAdminView;
          case 'decision_maker':
            return currentDef.capabilities.canSwitchToDecisionMakerView;
          case 'public':
            return currentDef.capabilities.canSwitchToPublicView;
          default:
            return false;
        }
      },
      
      logViewSwitch: (fromRole, toRole, reason) => {
        const timestamp = new Date().toISOString();
        const user = get().currentUser;
        
        console.log(`[Stakeholder Audit] ${timestamp} - User ${user?.id || 'anonymous'} switched view: ${fromRole} → ${toRole}${reason ? ` (${reason})` : ''}`);
        
        // In production, send to audit log API
        // auditLog.record({ type: 'view_switch', fromRole, toRole, userId: user?.id, timestamp, reason });
      }
    }),
    {
      name: 'stakeholder-context',
      getStorage: () => localStorage,
      partialize: (state) => ({
        currentRole: state.currentRole,
        currentUser: state.currentUser
      })
    }
  )
);

// Custom hooks
export function useCurrentRole(): StakeholderRole {
  return useStakeholderStore(state => state.currentRole);
}

export function useRoleDefinition(): RoleDefinition {
  return useStakeholderStore(state => state.getRoleDefinition());
}

export function useHasCapability(capability: keyof RoleDefinition['capabilities']): boolean {
  return useStakeholderStore(state => state.hasCapability(capability));
}

export function useCanSwitchTo(targetRole: StakeholderRole): boolean {
  return useStakeholderStore(state => state.canSwitchTo(targetRole));
}

// Helper to check if data should be visible to current role
export function isDataVisibleToRole(
  dataType: 'incident' | 'device' | 'metric' | 'alert' | 'note' | 'audit',
  role?: StakeholderRole
): boolean {
  const currentRole = role || useStakeholderStore.getState().currentRole;
  const def = ROLE_DEFINITIONS[currentRole];
  
  switch (dataType) {
    case 'incident':
      return def.capabilities.viewDetailedIncidents;
    case 'device':
      return def.capabilities.viewDeviceIdentifiers;
    case 'metric':
      return def.capabilities.viewRawSensorData;
    case 'alert':
      return def.capabilities.viewInternalAlerts;
    case 'note':
      return def.capabilities.viewOperatorNotes;
    case 'audit':
      return def.capabilities.viewAuditLogs;
    default:
      return false;
  }
}

// Helper to get appropriate language tone
export function getLanguageTone(role?: StakeholderRole): 'public' | 'professional' | 'technical' {
  const currentRole = role || useStakeholderStore.getState().currentRole;
  return ROLE_DEFINITIONS[currentRole].presentation.languageTone;
}
