/**
 * Graceful Degradation Manager
 * 
 * Handles platform feature availability when services fail
 * Core principle: NEVER silently fail - always explain what is unavailable and why
 * 
 * Reduced Mode: Explicitly state reduced capabilities
 * Example: "Map service unavailable due to connection timeout. 
 *          Showing device list instead."
 * 
 * Honest communication builds operator trust in remaining functionality
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Feature Availability
 * Tracks which platform features are currently available
 */
export interface FeatureAvailability {
  featureId: string;
  featureName: string;
  category: 'visualization' | 'analysis' | 'interaction' | 'data-access';
  isAvailable: boolean;
  
  // Explicit unavailability reason
  unavailableReason?: string;
  unavailableSince?: number;
  
  // Fallback/alternative
  fallbackFeature?: string;
  alternativeApproach?: string;
  
  // Dependencies
  dependsOn: string[];  // Component IDs from platformHealth
}

/**
 * Degradation Mode
 * Defines operational modes when platform is impaired
 */
export type DegradationMode = 
  | 'full'          // All features available
  | 'reduced'       // Some features unavailable but alternatives exist
  | 'minimal'       // Only core features (device list, basic alerts)
  | 'emergency';    // Read-only, no new data processing

/**
 * Graceful Degradation Store
 */
interface GracefulDegradationStore {
  currentMode: DegradationMode;
  features: Map<string, FeatureAvailability>;
  
  // User preference: hide unavailable features vs show with explanation
  showUnavailableFeatures: boolean;
  
  // Automatic mode detection
  detectDegradationMode: () => DegradationMode;
  
  // Feature management
  registerFeature: (feature: FeatureAvailability) => void;
  updateFeatureAvailability: (
    featureId: string, 
    isAvailable: boolean, 
    reason?: string
  ) => void;
  
  // Queries
  isFeatureAvailable: (featureId: string) => boolean;
  getUnavailableFeatures: () => FeatureAvailability[];
  getFeatureAlternative: (featureId: string) => string | null;
  getDegradationSummary: () => string;
  
  // Settings
  setShowUnavailableFeatures: (show: boolean) => void;
}

export const useGracefulDegradation = create<GracefulDegradationStore>()(
  persist(
    (set, get) => ({
      currentMode: 'full',
      features: new Map(),
      showUnavailableFeatures: true,  // Default: show with explanation
      
      detectDegradationMode: () => {
        const features = Array.from(get().features.values());
        const unavailable = features.filter(f => !f.isAvailable);
        
        if (unavailable.length === 0) return 'full';
        
        // Count by category
        const unavailableViz = unavailable.filter(f => f.category === 'visualization').length;
        const unavailableAnalysis = unavailable.filter(f => f.category === 'analysis').length;
        const unavailableInteraction = unavailable.filter(f => f.category === 'interaction').length;
        const unavailableDataAccess = unavailable.filter(f => f.category === 'data-access').length;
        
        // Emergency: Data access impaired
        if (unavailableDataAccess > 0) return 'emergency';
        
        // Minimal: Most interaction/analysis unavailable
        if (unavailableInteraction >= 2 || unavailableAnalysis >= 2) return 'minimal';
        
        // Reduced: Some features unavailable
        if (unavailable.length > 0) return 'reduced';
        
        return 'full';
      },
      
      registerFeature: (feature) => {
        set(state => {
          const newFeatures = new Map(state.features);
          newFeatures.set(feature.featureId, feature);
          return { features: newFeatures };
        });
      },
      
      updateFeatureAvailability: (featureId, isAvailable, reason) => {
        set(state => {
          const newFeatures = new Map(state.features);
          const existing = newFeatures.get(featureId);
          
          if (!existing) return state;
          
          newFeatures.set(featureId, {
            ...existing,
            isAvailable,
            unavailableReason: reason,
            unavailableSince: !isAvailable ? Date.now() : undefined
          });
          
          const newMode = get().detectDegradationMode();
          
          return { 
            features: newFeatures,
            currentMode: newMode
          };
        });
      },
      
      isFeatureAvailable: (featureId) => {
        const feature = get().features.get(featureId);
        return feature?.isAvailable ?? false;
      },
      
      getUnavailableFeatures: () => {
        return Array.from(get().features.values())
          .filter(f => !f.isAvailable);
      },
      
      getFeatureAlternative: (featureId) => {
        const feature = get().features.get(featureId);
        if (!feature || feature.isAvailable) return null;
        
        return feature.fallbackFeature || feature.alternativeApproach || null;
      },
      
      getDegradationSummary: () => {
        const mode = get().currentMode;
        const unavailable = get().getUnavailableFeatures();
        
        if (mode === 'full') {
          return 'All platform features available';
        }
        
        const summaries = {
          reduced: `${unavailable.length} feature${unavailable.length > 1 ? 's' : ''} unavailable`,
          minimal: `Platform in minimal mode - ${unavailable.length} features offline`,
          emergency: 'Platform in emergency mode - read-only access'
        };
        
        return summaries[mode];
      },
      
      setShowUnavailableFeatures: (show) => {
        set({ showUnavailableFeatures: show });
      }
    }),
    {
      name: 'graceful-degradation',
      partialize: (state) => ({
        showUnavailableFeatures: state.showUnavailableFeatures
      })
    }
  )
);

/**
 * Standard Platform Features
 * Register these on app initialization
 */
export const STANDARD_FEATURES: FeatureAvailability[] = [
  // Visualization
  {
    featureId: 'map-view',
    featureName: 'Map Visualization',
    category: 'visualization',
    isAvailable: true,
    dependsOn: ['map-service'],
    fallbackFeature: 'device-list',
    alternativeApproach: 'Use device list view to see all devices by location'
  },
  {
    featureId: 'time-series-charts',
    featureName: 'Time Series Charts',
    category: 'visualization',
    isAvailable: true,
    dependsOn: ['analytics-engine', 'historical-data'],
    alternativeApproach: 'View raw data table instead of charts'
  },
  {
    featureId: 'confidence-visualization',
    featureName: 'Data Confidence Indicators',
    category: 'visualization',
    isAvailable: true,
    dependsOn: ['analytics-engine'],
    alternativeApproach: 'View sensor metadata and quality flags'
  },
  
  // Analysis
  {
    featureId: 'historical-queries',
    featureName: 'Historical Data Queries',
    category: 'analysis',
    isAvailable: true,
    dependsOn: ['historical-data', 'database'],
    alternativeApproach: 'Last 4 hours of data available from live buffer'
  },
  {
    featureId: 'trend-analysis',
    featureName: 'Trend Analysis',
    category: 'analysis',
    isAvailable: true,
    dependsOn: ['analytics-engine', 'historical-data'],
    alternativeApproach: 'Compare recent values manually'
  },
  {
    featureId: 'incident-detection',
    featureName: 'Automated Incident Detection',
    category: 'analysis',
    isAvailable: true,
    dependsOn: ['analytics-engine'],
    alternativeApproach: 'Manual threshold monitoring required'
  },
  
  // Interaction
  {
    featureId: 'notifications',
    featureName: 'Alert Notifications',
    category: 'interaction',
    isAvailable: true,
    dependsOn: ['notification-service'],
    alternativeApproach: 'Check alerts panel manually'
  },
  {
    featureId: 'device-commands',
    featureName: 'Device Command & Control',
    category: 'interaction',
    isAvailable: true,
    dependsOn: ['api-gateway', 'data-ingestion'],
    alternativeApproach: 'Device control unavailable - contact field team'
  },
  {
    featureId: 'report-generation',
    featureName: 'Automated Reports',
    category: 'interaction',
    isAvailable: true,
    dependsOn: ['report-generator'],
    alternativeApproach: 'Export raw data for manual report creation'
  },
  
  // Data Access
  {
    featureId: 'live-data-stream',
    featureName: 'Live Data Stream',
    category: 'data-access',
    isAvailable: true,
    dependsOn: ['api-gateway', 'data-ingestion'],
    alternativeApproach: 'Refresh manually to see latest data'
  },
  {
    featureId: 'data-export',
    featureName: 'Data Export',
    category: 'data-access',
    isAvailable: true,
    dependsOn: ['database', 'api-gateway'],
    alternativeApproach: 'Contact administrator for data backup'
  }
];

/**
 * Initialize Graceful Degradation
 */
export function initializeGracefulDegradation() {
  const { registerFeature } = useGracefulDegradation.getState();
  
  STANDARD_FEATURES.forEach(feature => {
    registerFeature(feature);
  });
  
  console.log('Graceful degradation initialized with', STANDARD_FEATURES.length, 'features');
}

/**
 * Degradation Mode Display Properties
 */
export const DEGRADATION_MODE_DISPLAY = {
  full: {
    label: 'Full Mode',
    description: 'All platform features available',
    color: '#22c55e',
    icon: '✓',
    showWarning: false
  },
  reduced: {
    label: 'Reduced Mode',
    description: 'Some features unavailable - alternatives provided',
    color: '#f59e0b',
    icon: '⚠',
    showWarning: true,
    warningMessage: 'Platform is operating in reduced mode. Some features are unavailable but alternatives are provided.'
  },
  minimal: {
    label: 'Minimal Mode',
    description: 'Only essential monitoring features available',
    color: '#f97316',
    icon: '⚠',
    showWarning: true,
    warningMessage: 'Platform is operating in minimal mode. Only core monitoring features are available.'
  },
  emergency: {
    label: 'Emergency Mode',
    description: 'Read-only access - no new data processing',
    color: '#ef4444',
    icon: '✕',
    showWarning: true,
    warningMessage: 'Platform is in emergency mode. System is read-only and not processing new data. Contact administrator immediately.'
  }
} as const;

/**
 * Hook: Feature Availability
 */
export function useFeatureAvailability(featureId: string) {
  const feature = useGracefulDegradation(state => state.features.get(featureId));
  const isAvailable = useGracefulDegradation(state => state.isFeatureAvailable(featureId));
  const getAlternative = useGracefulDegradation(state => state.getFeatureAlternative(featureId));
  
  return {
    feature,
    isAvailable,
    unavailableReason: feature?.unavailableReason,
    alternative: getAlternative,
    showExplanation: !isAvailable && feature !== undefined
  };
}

/**
 * Hook: Degradation Mode Status
 */
export function useDegradationMode() {
  const mode = useGracefulDegradation(state => state.currentMode);
  const summary = useGracefulDegradation(state => state.getDegradationSummary());
  const unavailableFeatures = useGracefulDegradation(state => state.getUnavailableFeatures());
  
  const display = DEGRADATION_MODE_DISPLAY[mode];
  
  return {
    mode,
    summary,
    display,
    unavailableFeatures,
    isFullMode: mode === 'full',
    isEmergencyMode: mode === 'emergency'
  };
}

/**
 * Unavailability Message Component Helper
 */
export function getUnavailabilityMessage(
  featureName: string,
  reason: string,
  alternative?: string
): string {
  let message = `${featureName} is currently unavailable. ${reason}.`;
  
  if (alternative) {
    message += ` Alternative: ${alternative}`;
  }
  
  return message;
}

/**
 * Auto-detect feature availability from component health
 * Call this periodically to sync feature availability with component health
 */
export function syncFeatureAvailabilityFromComponents(
  componentHealth: Map<string, { status: string; statusMessage?: string }>
) {
  const { updateFeatureAvailability } = useGracefulDegradation.getState();
  
  // Map features to their dependencies
  STANDARD_FEATURES.forEach(feature => {
    const allDependenciesHealthy = feature.dependsOn.every(depId => {
      const component = componentHealth.get(depId);
      return component?.status === 'operational';
    });
    
    if (!allDependenciesHealthy) {
      const failedDeps = feature.dependsOn.filter(depId => {
        const component = componentHealth.get(depId);
        return component?.status !== 'operational';
      });
      
      const reason = `Dependency unavailable: ${failedDeps.join(', ')}`;
      updateFeatureAvailability(feature.featureId, false, reason);
    } else {
      updateFeatureAvailability(feature.featureId, true);
    }
  });
}
