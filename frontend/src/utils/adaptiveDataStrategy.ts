/**
 * Adaptive Data Strategy Manager
 * 
 * Dynamically adjusts data fetching behavior based on network conditions
 * Prioritizes critical data over non-essential visuals
 * Defers heavy components under poor connectivity
 * 
 * Design Philosophy:
 * - Critical data (incidents, alerts, health) always prioritized
 * - Non-essential components disabled when bandwidth limited
 * - Refresh rates adapt to network health
 * - Operators always informed of what's being shown
 */

import create from 'zustand';
import { useNetworkHealthStore, NetworkState } from './networkHealth';

export type DataPriority = 'critical' | 'high' | 'medium' | 'low' | 'deferred';

export interface DataCategory {
  id: string;
  name: string;
  priority: DataPriority;
  
  // Refresh rates (seconds) per network state
  refreshRates: {
    online: number;
    degraded: number;
    offline: number;
  };
  
  // Size estimation
  estimatedPayloadKb: number;
  
  // Behavior flags
  enabledInDegraded: boolean;
  enabledInOffline: boolean;
  useCacheFallback: boolean;
  
  // Last fetch info
  lastFetchTime?: number;
  lastFetchSuccess?: boolean;
}

export interface AdaptiveStrategyConfig {
  // Auto-adaptation flags
  autoReduceRefreshRates: boolean;
  autoDisableNonCritical: boolean;
  autoDeferHeavyComponents: boolean;
  
  // Component control
  disableMapInDegraded: boolean;
  disableChartsInDegraded: boolean;
  disableHistoryInDegraded: boolean;
  simplifyMapInDegraded: boolean;
  
  // Data categories
  categories: Record<string, DataCategory>;
}

interface AdaptiveDataStore {
  config: AdaptiveStrategyConfig;
  
  // Active adaptations
  activeAdaptations: string[];
  
  // Methods
  updateConfig: (update: Partial<AdaptiveStrategyConfig>) => void;
  getRefreshInterval: (categoryId: string) => number;
  shouldFetchCategory: (categoryId: string) => boolean;
  shouldEnableComponent: (componentType: string) => boolean;
  applyAdaptations: (networkState: NetworkState) => void;
  clearAdaptations: () => void;
  updateLastFetch: (categoryId: string, success: boolean) => void;
}

const DEFAULT_CATEGORIES: Record<string, DataCategory> = {
  incidents: {
    id: 'incidents',
    name: 'Active Incidents',
    priority: 'critical',
    refreshRates: {
      online: 10,      // 10 seconds
      degraded: 30,    // 30 seconds
      offline: 0       // No refresh
    },
    estimatedPayloadKb: 50,
    enabledInDegraded: true,
    enabledInOffline: false,
    useCacheFallback: true
  },
  
  alerts: {
    id: 'alerts',
    name: 'System Alerts',
    priority: 'critical',
    refreshRates: {
      online: 15,
      degraded: 45,
      offline: 0
    },
    estimatedPayloadKb: 30,
    enabledInDegraded: true,
    enabledInOffline: false,
    useCacheFallback: true
  },
  
  systemHealth: {
    id: 'systemHealth',
    name: 'System Health Status',
    priority: 'critical',
    refreshRates: {
      online: 20,
      degraded: 60,
      offline: 0
    },
    estimatedPayloadKb: 20,
    enabledInDegraded: true,
    enabledInOffline: false,
    useCacheFallback: true
  },
  
  devices: {
    id: 'devices',
    name: 'Device Status',
    priority: 'high',
    refreshRates: {
      online: 30,
      degraded: 120,
      offline: 0
    },
    estimatedPayloadKb: 100,
    enabledInDegraded: true,
    enabledInOffline: false,
    useCacheFallback: true
  },
  
  locations: {
    id: 'locations',
    name: 'Location Data',
    priority: 'high',
    refreshRates: {
      online: 60,
      degraded: 180,
      offline: 0
    },
    estimatedPayloadKb: 80,
    enabledInDegraded: true,
    enabledInOffline: false,
    useCacheFallback: true
  },
  
  metrics: {
    id: 'metrics',
    name: 'Performance Metrics',
    priority: 'medium',
    refreshRates: {
      online: 30,
      degraded: 120,
      offline: 0
    },
    estimatedPayloadKb: 150,
    enabledInDegraded: false,
    enabledInOffline: false,
    useCacheFallback: true
  },
  
  detailedMap: {
    id: 'detailedMap',
    name: 'Detailed Map View',
    priority: 'medium',
    refreshRates: {
      online: 60,
      degraded: 0,
      offline: 0
    },
    estimatedPayloadKb: 500,
    enabledInDegraded: false,
    enabledInOffline: false,
    useCacheFallback: true
  },
  
  charts: {
    id: 'charts',
    name: 'Historical Charts',
    priority: 'low',
    refreshRates: {
      online: 60,
      degraded: 0,
      offline: 0
    },
    estimatedPayloadKb: 300,
    enabledInDegraded: false,
    enabledInOffline: false,
    useCacheFallback: true
  },
  
  history: {
    id: 'history',
    name: 'Historical Data',
    priority: 'low',
    refreshRates: {
      online: 120,
      degraded: 0,
      offline: 0
    },
    estimatedPayloadKb: 800,
    enabledInDegraded: false,
    enabledInOffline: false,
    useCacheFallback: true
  },
  
  reports: {
    id: 'reports',
    name: 'Report Generation',
    priority: 'deferred',
    refreshRates: {
      online: 0,       // On-demand only
      degraded: 0,
      offline: 0
    },
    estimatedPayloadKb: 1000,
    enabledInDegraded: false,
    enabledInOffline: false,
    useCacheFallback: false
  }
};

const DEFAULT_CONFIG: AdaptiveStrategyConfig = {
  autoReduceRefreshRates: true,
  autoDisableNonCritical: true,
  autoDeferHeavyComponents: true,
  
  disableMapInDegraded: true,
  disableChartsInDegraded: true,
  disableHistoryInDegraded: true,
  simplifyMapInDegraded: true,
  
  categories: DEFAULT_CATEGORIES
};

export const useAdaptiveDataStore = create<AdaptiveDataStore>((set, get) => ({
  config: DEFAULT_CONFIG,
  activeAdaptations: [],
  
  updateConfig: (update) => {
    set(state => ({
      config: {
        ...state.config,
        ...update
      }
    }));
  },
  
  getRefreshInterval: (categoryId) => {
    const { categories } = get().config;
    const category = categories[categoryId];
    
    if (!category) {
      return 60; // Default 60 seconds
    }
    
    const networkState = useNetworkHealthStore.getState().currentState;
    return category.refreshRates[networkState];
  },
  
  shouldFetchCategory: (categoryId) => {
    const { categories } = get().config;
    const category = categories[categoryId];
    
    if (!category) {
      return false;
    }
    
    const networkState = useNetworkHealthStore.getState().currentState;
    
    // Check if enabled for current network state
    if (networkState === 'degraded' && !category.enabledInDegraded) {
      return false;
    }
    
    if (networkState === 'offline' && !category.enabledInOffline) {
      return false;
    }
    
    // Check if refresh interval allows fetch
    const refreshInterval = category.refreshRates[networkState];
    if (refreshInterval === 0) {
      return false; // No auto-refresh
    }
    
    // Check if enough time has passed since last fetch
    if (category.lastFetchTime) {
      const timeSinceLastFetch = Date.now() - category.lastFetchTime;
      const shouldFetch = timeSinceLastFetch >= (refreshInterval * 1000);
      return shouldFetch;
    }
    
    return true; // First fetch
  },
  
  shouldEnableComponent: (componentType) => {
    const { config } = get();
    const networkState = useNetworkHealthStore.getState().currentState;
    
    if (networkState === 'online') {
      return true;
    }
    
    if (networkState === 'offline') {
      // Only critical components in offline mode
      return ['incidents', 'alerts', 'systemHealth'].includes(componentType);
    }
    
    // Degraded mode
    if (!config.autoDisableNonCritical) {
      return true;
    }
    
    // Apply component-specific rules
    if (componentType === 'detailedMap' && config.disableMapInDegraded) {
      return false;
    }
    
    if (componentType === 'charts' && config.disableChartsInDegraded) {
      return false;
    }
    
    if (componentType === 'history' && config.disableHistoryInDegraded) {
      return false;
    }
    
    // Check category priority
    const category = config.categories[componentType];
    if (category) {
      if (category.priority === 'low' || category.priority === 'deferred') {
        return false;
      }
    }
    
    return true;
  },
  
  applyAdaptations: (networkState) => {
    const { config } = get();
    const adaptations: string[] = [];
    
    if (networkState === 'degraded') {
      if (config.autoReduceRefreshRates) {
        adaptations.push('Reduced refresh rates for all data categories');
      }
      
      if (config.autoDisableNonCritical) {
        adaptations.push('Disabled non-critical components (charts, history, detailed maps)');
      }
      
      if (config.disableMapInDegraded) {
        adaptations.push('Detailed map disabled, simplified view active');
      }
      
      if (config.autoDeferHeavyComponents) {
        adaptations.push('Heavy components deferred until connectivity improves');
      }
    }
    
    if (networkState === 'offline') {
      adaptations.push('Operating in offline mode with cached data only');
      adaptations.push('Only critical incident and alert data available');
      adaptations.push('All data fetching paused until connection restored');
    }
    
    set({ activeAdaptations: adaptations });
  },
  
  clearAdaptations: () => {
    set({ activeAdaptations: [] });
  },
  
  updateLastFetch: (categoryId, success) => {
    set(state => ({
      config: {
        ...state.config,
        categories: {
          ...state.config.categories,
          [categoryId]: {
            ...state.config.categories[categoryId],
            lastFetchTime: Date.now(),
            lastFetchSuccess: success
          }
        }
      }
    }));
  }
}));

// Helper to get prioritized fetch order
export function getPrioritizedCategories(): DataCategory[] {
  const { categories } = useAdaptiveDataStore.getState().config;
  const networkState = useNetworkHealthStore.getState().currentState;
  
  const priorityOrder: Record<DataPriority, number> = {
    critical: 1,
    high: 2,
    medium: 3,
    low: 4,
    deferred: 5
  };
  
  return Object.values(categories)
    .filter(cat => {
      if (networkState === 'offline') return false;
      if (networkState === 'degraded') return cat.enabledInDegraded;
      return true;
    })
    .sort((a, b) => {
      const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      if (priorityDiff !== 0) return priorityDiff;
      
      // If same priority, sort by payload size (smaller first)
      return a.estimatedPayloadKb - b.estimatedPayloadKb;
    });
}

// Custom hooks
export function useAdaptiveRefresh(categoryId: string) {
  return useAdaptiveDataStore(state => ({
    refreshInterval: state.getRefreshInterval(categoryId),
    shouldFetch: state.shouldFetchCategory(categoryId)
  }));
}

export function useComponentEnabled(componentType: string) {
  return useAdaptiveDataStore(state => state.shouldEnableComponent(componentType));
}

export function useActiveAdaptations() {
  return useAdaptiveDataStore(state => state.activeAdaptations);
}

// Sync with network state changes
useNetworkHealthStore.subscribe((state) => {
  const adaptiveStore = useAdaptiveDataStore.getState();
  adaptiveStore.applyAdaptations(state.currentState);
});
