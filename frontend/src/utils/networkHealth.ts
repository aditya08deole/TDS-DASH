/**
 * Network Health Detection and Monitoring
 * 
 * Automatically detects network conditions and adapts system behavior
 * Designed for rural infrastructure, unreliable connectivity, high latency
 * 
 * States:
 * - Online (healthy connection)
 * - Degraded (slow or intermittent)
 * - Offline (no live connectivity)
 */

import create from 'zustand';
import { persist } from 'zustand/middleware';

export type NetworkState = 'online' | 'degraded' | 'offline';

export interface NetworkHealthMetrics {
  // Connection status
  isConnected: boolean;
  lastSuccessfulRequest: number;
  lastFailedRequest?: number;
  consecutiveFailures: number;
  
  // Performance metrics
  averageLatencyMs: number;
  recentLatencies: number[];
  packetLossPercent: number;
  
  // Bandwidth estimation
  estimatedBandwidthKbps?: number;
  
  // Health score (0-100)
  healthScore: number;
}

export interface NetworkHealthConfig {
  // Thresholds for state detection
  degradedLatencyThreshold: number;      // ms
  offlineConsecutiveFailures: number;
  degradedPacketLossThreshold: number;   // percent
  lowBandwidthThreshold: number;         // kbps
  
  // Monitoring intervals
  healthCheckIntervalMs: number;
  healthCheckEndpoint: string;
  
  // Adaptive behavior
  autoAdaptRefreshRates: boolean;
  autoDisableHeavyComponents: boolean;
  autoEnableCacheFallback: boolean;
}

export interface NetworkStateTransition {
  transitionId: string;
  timestamp: number;
  fromState: NetworkState;
  toState: NetworkState;
  reason: string;
  metrics: NetworkHealthMetrics;
}

interface NetworkHealthStore {
  // Current state
  currentState: NetworkState;
  metrics: NetworkHealthMetrics;
  config: NetworkHealthConfig;
  
  // History
  stateHistory: NetworkStateTransition[];
  lastStateChange: number;
  
  // Mode flags
  lowBandwidthModeActive: boolean;
  offlineModeActive: boolean;
  
  // Methods
  updateMetrics: (metrics: Partial<NetworkHealthMetrics>) => void;
  recordRequestSuccess: (latencyMs: number) => void;
  recordRequestFailure: () => void;
  calculateHealthScore: () => number;
  determineNetworkState: () => NetworkState;
  transitionToState: (newState: NetworkState, reason: string) => void;
  updateConfig: (config: Partial<NetworkHealthConfig>) => void;
  
  // Health check
  performHealthCheck: () => Promise<void>;
}

const DEFAULT_CONFIG: NetworkHealthConfig = {
  degradedLatencyThreshold: 2000,      // 2 seconds
  offlineConsecutiveFailures: 3,
  degradedPacketLossThreshold: 10,     // 10%
  lowBandwidthThreshold: 100,          // 100 kbps
  
  healthCheckIntervalMs: 30000,        // 30 seconds
  healthCheckEndpoint: '/api/health',
  
  autoAdaptRefreshRates: true,
  autoDisableHeavyComponents: true,
  autoEnableCacheFallback: true
};

const DEFAULT_METRICS: NetworkHealthMetrics = {
  isConnected: true,
  lastSuccessfulRequest: Date.now(),
  consecutiveFailures: 0,
  averageLatencyMs: 0,
  recentLatencies: [],
  packetLossPercent: 0,
  healthScore: 100
};

export const useNetworkHealthStore = create<NetworkHealthStore>()(
  persist(
    (set, get) => ({
      currentState: 'online',
      metrics: DEFAULT_METRICS,
      config: DEFAULT_CONFIG,
      stateHistory: [],
      lastStateChange: Date.now(),
      lowBandwidthModeActive: false,
      offlineModeActive: false,
      
      updateMetrics: (metricsUpdate) => {
        set(state => ({
          metrics: {
            ...state.metrics,
            ...metricsUpdate
          }
        }));
        
        // Recalculate health and potentially transition state
        const newHealthScore = get().calculateHealthScore();
        const newState = get().determineNetworkState();
        
        if (newState !== get().currentState) {
          get().transitionToState(newState, 'Metrics threshold crossed');
        }
      },
      
      recordRequestSuccess: (latencyMs) => {
        set(state => {
          const recentLatencies = [...state.metrics.recentLatencies, latencyMs].slice(-10);
          const averageLatencyMs = recentLatencies.reduce((a, b) => a + b, 0) / recentLatencies.length;
          
          return {
            metrics: {
              ...state.metrics,
              isConnected: true,
              lastSuccessfulRequest: Date.now(),
              consecutiveFailures: 0,
              averageLatencyMs,
              recentLatencies
            }
          };
        });
        
        const newHealthScore = get().calculateHealthScore();
        const newState = get().determineNetworkState();
        
        if (newState !== get().currentState) {
          get().transitionToState(newState, 'Request success, conditions improved');
        }
      },
      
      recordRequestFailure: () => {
        set(state => ({
          metrics: {
            ...state.metrics,
            lastFailedRequest: Date.now(),
            consecutiveFailures: state.metrics.consecutiveFailures + 1
          }
        }));
        
        const { consecutiveFailures } = get().metrics;
        const { offlineConsecutiveFailures } = get().config;
        
        if (consecutiveFailures >= offlineConsecutiveFailures) {
          get().transitionToState('offline', `${consecutiveFailures} consecutive failures`);
        } else {
          get().transitionToState('degraded', 'Request failures detected');
        }
      },
      
      calculateHealthScore: () => {
        const { metrics, config } = get();
        let score = 100;
        
        // Penalize for high latency
        if (metrics.averageLatencyMs > config.degradedLatencyThreshold) {
          const latencyPenalty = Math.min(40, (metrics.averageLatencyMs / config.degradedLatencyThreshold) * 20);
          score -= latencyPenalty;
        }
        
        // Penalize for packet loss
        score -= metrics.packetLossPercent * 2;
        
        // Penalize for consecutive failures
        score -= metrics.consecutiveFailures * 15;
        
        // Penalize for low bandwidth
        if (metrics.estimatedBandwidthKbps && metrics.estimatedBandwidthKbps < config.lowBandwidthThreshold) {
          score -= 20;
        }
        
        // Penalize for time since last success
        const minutesSinceSuccess = (Date.now() - metrics.lastSuccessfulRequest) / (1000 * 60);
        if (minutesSinceSuccess > 5) {
          score -= Math.min(30, minutesSinceSuccess * 2);
        }
        
        return Math.max(0, Math.min(100, score));
      },
      
      determineNetworkState: () => {
        const { metrics, config } = get();
        const healthScore = get().calculateHealthScore();
        
        // Offline if consecutive failures exceed threshold
        if (metrics.consecutiveFailures >= config.offlineConsecutiveFailures) {
          return 'offline';
        }
        
        // Offline if no successful request in last 5 minutes
        const minutesSinceSuccess = (Date.now() - metrics.lastSuccessfulRequest) / (1000 * 60);
        if (minutesSinceSuccess > 5) {
          return 'offline';
        }
        
        // Degraded if health score is low
        if (healthScore < 50) {
          return 'degraded';
        }
        
        // Degraded if latency is high
        if (metrics.averageLatencyMs > config.degradedLatencyThreshold) {
          return 'degraded';
        }
        
        // Degraded if packet loss is high
        if (metrics.packetLossPercent > config.degradedPacketLossThreshold) {
          return 'degraded';
        }
        
        return 'online';
      },
      
      transitionToState: (newState, reason) => {
        const currentState = get().currentState;
        
        if (newState === currentState) {
          return;
        }
        
        const transition: NetworkStateTransition = {
          transitionId: `trans-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          timestamp: Date.now(),
          fromState: currentState,
          toState: newState,
          reason,
          metrics: { ...get().metrics }
        };
        
        set(state => ({
          currentState: newState,
          lastStateChange: Date.now(),
          stateHistory: [...state.stateHistory.slice(-20), transition],
          lowBandwidthModeActive: newState !== 'online',
          offlineModeActive: newState === 'offline'
        }));
        
        // Log transition for debugging
        console.log(`[Network Health] ${currentState} → ${newState}: ${reason}`);
      },
      
      updateConfig: (configUpdate) => {
        set(state => ({
          config: {
            ...state.config,
            ...configUpdate
          }
        }));
      },
      
      performHealthCheck: async () => {
        const startTime = Date.now();
        
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
          
          const response = await fetch(get().config.healthCheckEndpoint, {
            method: 'GET',
            signal: controller.signal,
            cache: 'no-cache'
          });
          
          clearTimeout(timeoutId);
          
          const latency = Date.now() - startTime;
          
          if (response.ok) {
            get().recordRequestSuccess(latency);
          } else {
            get().recordRequestFailure();
          }
        } catch (error) {
          console.warn('[Network Health] Health check failed:', error);
          get().recordRequestFailure();
        }
      }
    }),
    {
      name: 'network-health-storage',
      getStorage: () => localStorage,
      partialize: (state) => ({
        config: state.config,
        metrics: {
          ...state.metrics,
          recentLatencies: state.metrics.recentLatencies.slice(-5) // Keep only 5 recent
        }
      })
    }
  )
);

// Start health check monitoring
let healthCheckInterval: NodeJS.Timeout | null = null;

export function startNetworkHealthMonitoring() {
  if (healthCheckInterval) {
    return;
  }
  
  const store = useNetworkHealthStore.getState();
  
  // Initial health check
  store.performHealthCheck();
  
  // Periodic health checks
  healthCheckInterval = setInterval(() => {
    store.performHealthCheck();
  }, store.config.healthCheckIntervalMs);
  
  // Listen to online/offline events
  window.addEventListener('online', () => {
    console.log('[Network Health] Browser detected online');
    store.transitionToState('online', 'Browser online event');
  });
  
  window.addEventListener('offline', () => {
    console.log('[Network Health] Browser detected offline');
    store.transitionToState('offline', 'Browser offline event');
  });
}

export function stopNetworkHealthMonitoring() {
  if (healthCheckInterval) {
    clearInterval(healthCheckInterval);
    healthCheckInterval = null;
  }
}

// Custom hooks
export function useNetworkHealth() {
  return useNetworkHealthStore(state => ({
    currentState: state.currentState,
    metrics: state.metrics,
    healthScore: state.calculateHealthScore(),
    lastStateChange: state.lastStateChange
  }));
}

export function useNetworkStateHistory() {
  return useNetworkHealthStore(state => state.stateHistory);
}

export function useLowBandwidthMode() {
  return useNetworkHealthStore(state => state.lowBandwidthModeActive);
}

export function useOfflineMode() {
  return useNetworkHealthStore(state => state.offlineModeActive);
}
