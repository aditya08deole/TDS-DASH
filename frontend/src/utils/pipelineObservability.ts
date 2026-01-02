/**
 * Pipeline Observability Framework
 * 
 * Full data pipeline visibility: Device → Network → Ingestion → Processing → Storage → API → UI
 * Each stage exposes: connectivity, latency, error rates, backlog, last successful update
 * 
 * Principle: Failures must be localized and labeled precisely, not presented as generic errors
 */

import { create } from 'zustand';

/**
 * Pipeline Stage
 * Each stage in the data flow from device to UI
 */
export type PipelineStage = 
  | 'device'        // Physical sensor/device
  | 'network'       // Network connectivity (cellular, wifi, ethernet)
  | 'ingestion'     // Data reception and validation
  | 'processing'    // Transformation, enrichment, quality checks
  | 'storage'       // Database writes
  | 'api'           // REST API layer
  | 'ui';           // Frontend rendering

/**
 * Stage Health Status
 */
export interface StageHealth {
  stage: PipelineStage;
  status: 'operational' | 'degraded' | 'failed';
  
  // Precise failure localization
  specificIssue?: string;  // e.g., "Data ingestion delayed", "Map service unavailable"
  
  // Metrics
  metrics: {
    connectivityRate?: number;      // 0-100%
    avgLatencyMs?: number;
    p95LatencyMs?: number;
    errorRate?: number;             // 0-100%
    successRate?: number;           // 0-100%
    backlogCount?: number;
    throughputPerMin?: number;
  };
  
  // Timestamps
  lastSuccessfulUpdate: number | null;
  lastCheck: number;
  
  // Affected entities
  affectedDevices?: number;
  affectedLocations?: number;
}

/**
 * Data Freshness Indicator
 * Per-device or per-location data age
 */
export interface DataFreshness {
  entityId: string;
  entityType: 'device' | 'location';
  lastDataTimestamp: number;
  expectedIntervalSeconds: number;
  ageSeconds: number;
  isFresh: boolean;
  isStale: boolean;
  isExpired: boolean;
}

/**
 * Pipeline Observability Store
 */
interface PipelineObservabilityStore {
  stageHealth: Map<PipelineStage, StageHealth>;
  freshnessStatus: Map<string, DataFreshness>;
  
  // Data lag tracking
  ingestionLagBySource: Map<string, number>;  // source -> lag in seconds
  processingBacklog: number;
  
  // Methods
  updateStageHealth: (stage: PipelineStage, health: Partial<StageHealth>) => void;
  updateDataFreshness: (freshness: DataFreshness) => void;
  updateIngestionLag: (source: string, lagSeconds: number) => void;
  
  // Queries
  getStageStatus: (stage: PipelineStage) => StageHealth | undefined;
  getPipelineHealth: () => 'healthy' | 'degraded' | 'impaired';
  getStaleDevices: () => DataFreshness[];
  getWorstLag: () => { source: string; lagSeconds: number } | null;
  getHealthSummary: () => string[];
}

export const usePipelineObservability = create<PipelineObservabilityStore>((set, get) => ({
  stageHealth: new Map(),
  freshnessStatus: new Map(),
  ingestionLagBySource: new Map(),
  processingBacklog: 0,
  
  updateStageHealth: (stage, health) => {
    set(state => {
      const newStageHealth = new Map(state.stageHealth);
      const existing = newStageHealth.get(stage);
      
      newStageHealth.set(stage, {
        stage,
        status: health.status || existing?.status || 'operational',
        specificIssue: health.specificIssue,
        metrics: {
          ...existing?.metrics,
          ...health.metrics
        },
        lastSuccessfulUpdate: health.lastSuccessfulUpdate ?? existing?.lastSuccessfulUpdate ?? null,
        lastCheck: Date.now(),
        affectedDevices: health.affectedDevices,
        affectedLocations: health.affectedLocations
      });
      
      return { stageHealth: newStageHealth };
    });
  },
  
  updateDataFreshness: (freshness) => {
    set(state => {
      const newFreshnessStatus = new Map(state.freshnessStatus);
      newFreshnessStatus.set(freshness.entityId, freshness);
      return { freshnessStatus: newFreshnessStatus };
    });
  },
  
  updateIngestionLag: (source, lagSeconds) => {
    set(state => {
      const newLag = new Map(state.ingestionLagBySource);
      newLag.set(source, lagSeconds);
      return { ingestionLagBySource: newLag };
    });
  },
  
  getStageStatus: (stage) => {
    return get().stageHealth.get(stage);
  },
  
  getPipelineHealth: () => {
    const stages = Array.from(get().stageHealth.values());
    
    const failedCount = stages.filter(s => s.status === 'failed').length;
    const degradedCount = stages.filter(s => s.status === 'degraded').length;
    
    if (failedCount >= 2) return 'impaired';
    if (failedCount === 1 || degradedCount >= 3) return 'degraded';
    
    return 'healthy';
  },
  
  getStaleDevices: () => {
    return Array.from(get().freshnessStatus.values())
      .filter(f => f.isStale || f.isExpired);
  },
  
  getWorstLag: () => {
    const lags = Array.from(get().ingestionLagBySource.entries());
    
    if (lags.length === 0) return null;
    
    const worst = lags.reduce((max, current) => 
      current[1] > max[1] ? current : max
    );
    
    return { source: worst[0], lagSeconds: worst[1] };
  },
  
  getHealthSummary: () => {
    const stages = Array.from(get().stageHealth.values());
    const issues: string[] = [];
    
    stages.forEach(stage => {
      if (stage.status === 'failed' && stage.specificIssue) {
        issues.push(stage.specificIssue);
      } else if (stage.status === 'degraded' && stage.specificIssue) {
        issues.push(stage.specificIssue);
      }
    });
    
    const worstLag = get().getWorstLag();
    if (worstLag && worstLag.lagSeconds > 300) {  // > 5 minutes
      issues.push(`${worstLag.source} data delayed by ${Math.floor(worstLag.lagSeconds / 60)} minutes`);
    }
    
    const staleCount = get().getStaleDevices().length;
    if (staleCount > 0) {
      issues.push(`${staleCount} device${staleCount > 1 ? 's' : ''} reporting stale data`);
    }
    
    return issues;
  }
}));

/**
 * Initialize pipeline stages
 */
export function initializePipelineObservability() {
  const { updateStageHealth } = usePipelineObservability.getState();
  
  const stages: PipelineStage[] = ['device', 'network', 'ingestion', 'processing', 'storage', 'api', 'ui'];
  
  stages.forEach(stage => {
    updateStageHealth(stage, {
      status: 'operational',
      metrics: {},
      lastSuccessfulUpdate: Date.now()
    });
  });
  
  console.log('Pipeline observability initialized');
}

/**
 * Precise Failure Messages
 * Localized, specific descriptions instead of generic errors
 */
export const FAILURE_MESSAGES = {
  // Network stage
  'network.connectivity.low': 'Network connectivity issues detected',
  'network.packet.loss': 'High packet loss on network path',
  'network.latency.high': 'Network latency exceeds threshold',
  
  // Ingestion stage
  'ingestion.delayed': 'Data ingestion delayed - backlog building',
  'ingestion.validation.failing': 'Data validation errors detected',
  'ingestion.rate.limited': 'Ingestion rate throttled due to capacity',
  'ingestion.queue.full': 'Ingestion queue at capacity',
  
  // Processing stage
  'processing.slow': 'Data processing slower than expected',
  'processing.backlog': 'Processing backlog exceeds threshold',
  'processing.quality.degraded': 'Data quality checks failing',
  
  // Storage stage
  'storage.write.failing': 'Database write failures detected',
  'storage.latency.high': 'Database response time elevated',
  'storage.capacity.low': 'Storage capacity approaching limit',
  
  // API stage
  'api.latency.elevated': 'API response latency elevated',
  'api.error.rate.high': 'API error rate exceeds threshold',
  'api.timeout': 'API requests timing out',
  
  // UI stage
  'ui.render.slow': 'UI rendering performance degraded',
  'ui.map.unavailable': 'Map service unavailable',
  'ui.charts.unavailable': 'Chart rendering unavailable'
} as const;

/**
 * Data Freshness Calculation
 */
export function calculateDataFreshness(
  lastDataTimestamp: number,
  expectedIntervalSeconds: number,
  entityId: string,
  entityType: 'device' | 'location'
): DataFreshness {
  const now = Date.now();
  const ageSeconds = (now - lastDataTimestamp) / 1000;
  
  // Thresholds
  const staleThreshold = expectedIntervalSeconds * 2;     // 2x expected interval
  const expiredThreshold = expectedIntervalSeconds * 5;   // 5x expected interval
  
  return {
    entityId,
    entityType,
    lastDataTimestamp,
    expectedIntervalSeconds,
    ageSeconds,
    isFresh: ageSeconds <= expectedIntervalSeconds * 1.2,  // Within 120% of expected
    isStale: ageSeconds > staleThreshold && ageSeconds <= expiredThreshold,
    isExpired: ageSeconds > expiredThreshold
  };
}

/**
 * Dependency Health Check
 * Check status of external dependencies
 */
export interface DependencyStatus {
  name: string;
  type: 'maps' | 'notifications' | 'weather' | 'external-api';
  status: 'available' | 'degraded' | 'unavailable';
  lastSuccessful: number | null;
  latencyMs?: number;
  errorMessage?: string;
}

interface DependencyStore {
  dependencies: Map<string, DependencyStatus>;
  
  updateDependency: (name: string, status: Partial<DependencyStatus>) => void;
  getDependencyStatus: (name: string) => DependencyStatus | undefined;
  getUnavailableDependencies: () => DependencyStatus[];
}

export const useDependencies = create<DependencyStore>((set, get) => ({
  dependencies: new Map(),
  
  updateDependency: (name, status) => {
    set(state => {
      const newDeps = new Map(state.dependencies);
      const existing = newDeps.get(name);
      
      newDeps.set(name, {
        name,
        type: status.type || existing?.type || 'external-api',
        status: status.status || existing?.status || 'available',
        lastSuccessful: status.lastSuccessful ?? existing?.lastSuccessful ?? null,
        latencyMs: status.latencyMs,
        errorMessage: status.errorMessage
      });
      
      return { dependencies: newDeps };
    });
  },
  
  getDependencyStatus: (name) => {
    return get().dependencies.get(name);
  },
  
  getUnavailableDependencies: () => {
    return Array.from(get().dependencies.values())
      .filter(d => d.status === 'unavailable' || d.status === 'degraded');
  }
}));

/**
 * Last Successful Heartbeat Tracking
 */
export interface HeartbeatStatus {
  component: string;
  lastHeartbeat: number;
  expectedIntervalMs: number;
  isAlive: boolean;
  missedHeartbeats: number;
}

interface HeartbeatStore {
  heartbeats: Map<string, HeartbeatStatus>;
  
  recordHeartbeat: (component: string, expectedIntervalMs: number) => void;
  checkHeartbeat: (component: string) => HeartbeatStatus | undefined;
  getDeadComponents: () => HeartbeatStatus[];
}

export const useHeartbeats = create<HeartbeatStore>((set, get) => ({
  heartbeats: new Map(),
  
  recordHeartbeat: (component, expectedIntervalMs) => {
    const now = Date.now();
    
    set(state => {
      const newHeartbeats = new Map(state.heartbeats);
      const existing = newHeartbeats.get(component);
      
      newHeartbeats.set(component, {
        component,
        lastHeartbeat: now,
        expectedIntervalMs,
        isAlive: true,
        missedHeartbeats: 0
      });
      
      return { heartbeats: newHeartbeats };
    });
  },
  
  checkHeartbeat: (component) => {
    const heartbeat = get().heartbeats.get(component);
    if (!heartbeat) return undefined;
    
    const now = Date.now();
    const timeSinceLastMs = now - heartbeat.lastHeartbeat;
    const missedBeats = Math.floor(timeSinceLastMs / heartbeat.expectedIntervalMs);
    const isAlive = missedBeats < 3;  // Dead after 3 missed heartbeats
    
    return {
      ...heartbeat,
      missedHeartbeats: missedBeats,
      isAlive
    };
  },
  
  getDeadComponents: () => {
    const components = Array.from(get().heartbeats.keys());
    return components
      .map(c => get().checkHeartbeat(c))
      .filter((h): h is HeartbeatStatus => h !== undefined && !h.isAlive);
  }
}));

/**
 * Pipeline Stage Metrics Helper
 */
export function getPipelineStageGuidance(stage: PipelineStage, health: StageHealth): string {
  if (health.status === 'operational') {
    return `${stage} stage operating normally`;
  }
  
  if (health.specificIssue) {
    return health.specificIssue;
  }
  
  // Fallback generic messages
  const fallbacks = {
    device: 'Device connectivity issues',
    network: 'Network connectivity degraded',
    ingestion: 'Data ingestion experiencing delays',
    processing: 'Data processing backlog detected',
    storage: 'Database performance degraded',
    api: 'API response times elevated',
    ui: 'UI rendering performance impacted'
  };
  
  return fallbacks[stage];
}

/**
 * Hook: Pipeline Health Overview
 */
export function usePipelineHealth() {
  const { stageHealth, getPipelineHealth, getHealthSummary } = usePipelineObservability();
  
  const stages = Array.from(stageHealth.values());
  const failedStages = stages.filter(s => s.status === 'failed');
  const degradedStages = stages.filter(s => s.status === 'degraded');
  
  return {
    overallHealth: getPipelineHealth(),
    stages: stages,
    failedStages,
    degradedStages,
    issues: getHealthSummary(),
    hasIssues: failedStages.length > 0 || degradedStages.length > 0
  };
}
