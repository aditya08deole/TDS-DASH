/**
 * Component Integration Layer
 * 
 * Wires together the major systems:
 * - Map ↔ Incidents
 * - Platform Health ↔ Resilience Mode
 * - Severity ↔ Motion Priority
 * - RBAC ↔ Component Visibility
 * - Mode ↔ Layout & Behavior
 * 
 * This is the "nervous system" connecting all platform components.
 */

import { useEffect, useRef } from 'react';
import { useMotionCoordinator } from './motion/globalMotionCoordinator';
import { useModeController } from '../hooks/useModeController';
import { useRBACAdapter } from '../utils/rbacAdapter';
import { useIncidentMode } from '../hooks/useIncidentMode';

/**
 * Master integration hook
 * Use once at App level
 */
export function useSystemIntegration() {
  const motionCoordinator = useMotionCoordinator();
  const modeController = useModeController();
  const rbacAdapter = useRBACAdapter();
  const incidentMode = useIncidentMode();
  
  const previousIncidentCount = useRef(0);
  
  useEffect(() => {
    console.log('[Integration] System integration initialized');
    
    // Integration 1: Incident Detection → Mode Transition
    if (incidentMode.activeIncidents && incidentMode.activeIncidents.length > 0) {
      const criticalIncidents = incidentMode.activeIncidents.filter(
        (i: any) => i.severity === 'critical' || i.severity === 'emergency'
      );
      
      // Auto-activate incident mode for critical incidents (if operator)
      if (criticalIncidents.length > 0 && !incidentMode.isActive) {
        if (rbacAdapter.hasCapability('acknowledgeIncidents')) {
          console.log('[Integration] Critical incident detected, activating incident mode');
          modeController.goToIncidentMode();
        }
      }
      
      // Track incident count changes
      if (incidentMode.activeIncidents.length > previousIncidentCount.current) {
        console.log('[Integration] New incident detected:', 
          incidentMode.activeIncidents.length - previousIncidentCount.current);
      }
      previousIncidentCount.current = incidentMode.activeIncidents.length;
    }
    
    // Integration 2: Mode Changes → Motion System
    // (Already handled by ModeController → MotionCoordinator)
    
    // Integration 3: RBAC Changes → UI Refresh
    // (Automatic via zustand reactivity)
    
    return () => {
      console.log('[Integration] System integration cleanup');
    };
  }, [
    incidentMode.activeIncidents,
    incidentMode.isActive,
    modeController.currentMode,
    rbacAdapter.stakeholderRole
  ]);
  
  return {
    motionCoordinator,
    modeController,
    rbacAdapter,
    incidentMode,
    
    // Integrated actions
    handleIncidentActivation: (incidentId: string) => {
      console.log('[Integration] Incident activated:', incidentId);
      
      // 1. Update mode context with selected incident
      modeController.updateContext({ selectedIncidentId: incidentId });
      
      // 2. Transition to incident mode
      modeController.goToIncidentMode();
      
      // 3. Map will auto-focus via MapIncidentIntegration hook
    },
    
    handleIncidentResolution: () => {
      console.log('[Integration] Incident resolved, restoring normal mode');
      modeController.goToNormalMode();
    },
    
    handlePlatformHealthDegradation: () => {
      console.log('[Integration] Platform health degraded, activating resilience mode');
      // Future: Trigger resilience mode visualizations
    }
  };
}

/**
 * Map ↔ Incident Integration
 * Use in map components
 */
export function useMapIncidentIntegration() {
  const modeController = useModeController();
  const incidentMode = useIncidentMode();
  
  // Get selected incident from mode context
  const context = modeController.getContext();
  const selectedIncidentId = context.selectedIncidentId;
  
  useEffect(() => {
    if (selectedIncidentId && incidentMode.activeIncidents) {
      const incident = incidentMode.activeIncidents.find(
        (i: any) => i.id === selectedIncidentId
      );
      
      if (incident && incident.location) {
        console.log('[MapIncidentIntegration] Focusing map on incident:', selectedIncidentId);
        
        // Store map viewport in context
        modeController.updateContext({
          mapViewport: {
            center: incident.location.coordinates,
            zoom: 15
          }
        });
        
        // Trigger map focus animation
        // This would be picked up by map component via context
      }
    }
  }, [selectedIncidentId, incidentMode.activeIncidents]);
  
  return {
    selectedIncidentId,
    focusOnIncident: (incidentId: string) => {
      modeController.updateContext({ selectedIncidentId: incidentId });
    }
  };
}

/**
 * Severity ↔ Motion Priority Integration
 * Automatically maps incident severity to motion priority
 */
export function useSeverityMotionIntegration(severity: 'minor' | 'major' | 'critical' | 'emergency') {
  const { request } = useMotionCoordinator((state) => ({
    request: state.requestAnimation
  }));
  
  const getPriority = () => {
    switch (severity) {
      case 'emergency': return 'emergency' as const;
      case 'critical': return 'critical' as const;
      case 'major': return 'attention' as const;
      case 'minor': return 'informational' as const;
    }
  };
  
  return {
    priority: getPriority(),
    requestAnimation: (config: any) => {
      return request({
        ...config,
        priority: getPriority(),
        category: 'severity'
      });
    }
  };
}

/**
 * RBAC ↔ Component Visibility Integration
 * Simplified capability checking
 */
export function useComponentVisibility() {
  const rbac = useRBACAdapter();
  
  return {
    // Navigation
    showAdminMenu: rbac.hasCapability('modifySettings'),
    showOperatorPanel: rbac.hasCapability('acknowledgeIncidents'),
    showReports: rbac.hasCapability('generateReports'),
    showAuditLogs: rbac.hasCapability('viewAuditLogs'),
    
    // Data visibility
    showRawData: rbac.hasCapability('viewRawSensorData'),
    showDeviceIds: rbac.hasCapability('viewDeviceIdentifiers'),
    showOperatorNotes: rbac.hasCapability('viewOperatorNotes'),
    showConfidenceScores: rbac.hasCapability('viewConfidenceScores'),
    
    // Actions
    canAcknowledge: rbac.hasCapability('acknowledgeIncidents'),
    canModifySettings: rbac.hasCapability('modifySettings'),
    canControlDevices: rbac.hasCapability('controlDevices'),
    
    // Role info
    roleName: rbac.displayName,
    roleColor: getRoleIndicatorData().color
  };
}

/**
 * Mode ↔ Layout Integration
 * Provides mode-specific styling and behavior
 */
export function useModeAwareLayout() {
  const mode = useModeController();
  const layout = useModeLayout();
  
  return {
    ...layout,
    mode: mode.currentMode,
    transitioning: mode.transitioning,
    transitionProgress: mode.transitionProgress,
    
    // Mode-specific classes
    rootClassName: `mode-${mode.currentMode}${mode.transitioning ? ' transitioning' : ''}`,
    
    // Mode-specific behavior flags
    autoRefresh: mode.isNormal || mode.isIncident,
    refreshInterval: mode.isWall ? 30000 : mode.isLowBandwidth ? 60000 : 10000,
    enableAnimations: !mode.isLowBandwidth,
    enableAutoFocus: mode.isIncident || mode.isEmergency,
    
    // Layout helpers
    showComponent: (component: string) => {
      switch (component) {
        case 'sidebar':
          return layout.showSidebar;
        case 'header':
          return layout.showHeader;
        case 'footer':
          return layout.showFooter;
        default:
          return true;
      }
    }
  };
}

/**
 * Platform Health Integration
 * Monitors system health and triggers resilience mode
 */
export function usePlatformHealthIntegration() {
  const mode = useModeController();
  
  // Mock platform health - in production, this would connect to actual health service
  const platformHealth = {
    ingestion: 'healthy',
    api: 'healthy',
    notifications: 'healthy',
    latency: 120
  };
  
  useEffect(() => {
    // Check for degraded services
    const degradedServices = Object.values(platformHealth).filter(
      (status) => status === 'degraded' || status === 'unavailable'
    );
    
    if (degradedServices.length > 0 && mode.currentMode === 'normal') {
      console.log('[PlatformHealthIntegration] Degraded services detected, consider low-bandwidth mode');
      // Could auto-switch to low-bandwidth mode
    }
  }, [platformHealth, mode.currentMode]);
  
  return platformHealth;
}

// Re-export for convenience
import { getRoleIndicatorData } from '../utils/rbacAdapter';
import { useModeLayout } from '../hooks/useModeController';

export {
  initializeMotionCoordinator,
  initializeRBACAdapter,
  initializeModeController
} from './integrationInitializers';
