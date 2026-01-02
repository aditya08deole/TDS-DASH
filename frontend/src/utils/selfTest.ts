/**
 * Self-Test and Heartbeat System
 * 
 * Proactive validation that platform functions are working correctly
 * Heartbeat intervals ensure continuous monitoring of critical services
 * 
 * Test scenarios:
 * - API reachability (can we reach the backend?)
 * - Database queries (can we read/write data?)
 * - Authentication flow (can users authenticate?)
 * - Data ingestion (is new data arriving?)
 * - External dependencies (maps, notifications, etc.)
 * 
 * Principle: Surface failures proactively, not reactively
 */

import { create } from 'zustand';
import { usePlatformHealthStatus } from './platformHealth';
import { usePipelineObservability } from './pipelineObservability';

/**
 * Self-Test Definition
 */
export interface SelfTest {
  testId: string;
  testName: string;
  category: 'core' | 'feature' | 'dependency';
  
  // Test function
  execute: () => Promise<SelfTestResult>;
  
  // Scheduling
  intervalSeconds: number;
  lastRun: number | null;
  nextRun: number | null;
  
  // Settings
  enabled: boolean;
  timeoutMs: number;
}

/**
 * Self-Test Result
 */
export interface SelfTestResult {
  testId: string;
  timestamp: number;
  passed: boolean;
  durationMs: number;
  
  // Details
  message: string;
  errorDetails?: string;
  
  // Metrics
  metrics?: Record<string, number | string>;
}

/**
 * Heartbeat Configuration
 */
export interface HeartbeatConfig {
  componentId: string;
  intervalMs: number;
  timeoutMs: number;
  enabled: boolean;
}

/**
 * Self-Test Store
 */
interface SelfTestStore {
  tests: Map<string, SelfTest>;
  testHistory: SelfTestResult[];
  maxHistorySize: number;
  
  // Heartbeat tracking
  heartbeats: Map<string, HeartbeatConfig>;
  lastHeartbeats: Map<string, number>;
  
  // Methods
  registerTest: (test: Omit<SelfTest, 'lastRun' | 'nextRun'>) => void;
  runTest: (testId: string) => Promise<SelfTestResult>;
  runAllTests: () => Promise<SelfTestResult[]>;
  scheduleTest: (testId: string) => void;
  
  // Heartbeat methods
  registerHeartbeat: (config: HeartbeatConfig) => void;
  recordHeartbeat: (componentId: string) => void;
  checkHeartbeats: () => string[];  // Returns IDs of components with missed heartbeats
  
  // Queries
  getTestResult: (testId: string) => SelfTestResult | undefined;
  getFailedTests: () => SelfTestResult[];
  getTestHistory: (testId: string, limit?: number) => SelfTestResult[];
  
  // Settings
  enableTest: (testId: string, enabled: boolean) => void;
  clearHistory: () => void;
}

export const useSelfTest = create<SelfTestStore>((set, get) => ({
  tests: new Map(),
  testHistory: [],
  maxHistorySize: 100,
  heartbeats: new Map(),
  lastHeartbeats: new Map(),
  
  registerTest: (test) => {
    set(state => {
      const newTests = new Map(state.tests);
      const now = Date.now();
      
      newTests.set(test.testId, {
        ...test,
        lastRun: null,
        nextRun: now + test.intervalSeconds * 1000
      });
      
      return { tests: newTests };
    });
  },
  
  runTest: async (testId) => {
    const test = get().tests.get(testId);
    if (!test || !test.enabled) {
      throw new Error(`Test ${testId} not found or disabled`);
    }
    
    const startTime = Date.now();
    let result: SelfTestResult;
    
    try {
      // Execute with timeout
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Test timeout')), test.timeoutMs)
      );
      
      const testPromise = test.execute();
      const testResult = await Promise.race([testPromise, timeoutPromise]);
      
      result = testResult;
    } catch (error) {
      const endTime = Date.now();
      result = {
        testId,
        timestamp: endTime,
        passed: false,
        durationMs: endTime - startTime,
        message: 'Test failed',
        errorDetails: error instanceof Error ? error.message : String(error)
      };
    }
    
    // Update test tracking
    set(state => {
      const newTests = new Map(state.tests);
      const updatedTest = newTests.get(testId);
      
      if (updatedTest) {
        newTests.set(testId, {
          ...updatedTest,
          lastRun: result.timestamp,
          nextRun: result.timestamp + updatedTest.intervalSeconds * 1000
        });
      }
      
      // Add to history
      const newHistory = [...state.testHistory, result];
      if (newHistory.length > state.maxHistorySize) {
        newHistory.shift();
      }
      
      return {
        tests: newTests,
        testHistory: newHistory
      };
    });
    
    return result;
  },
  
  runAllTests: async () => {
    const tests = Array.from(get().tests.values()).filter(t => t.enabled);
    
    const results = await Promise.all(
      tests.map(test => get().runTest(test.testId))
    );
    
    return results;
  },
  
  scheduleTest: (testId) => {
    const test = get().tests.get(testId);
    if (!test || !test.enabled) return;
    
    const now = Date.now();
    if (test.nextRun && test.nextRun <= now) {
      // Run test asynchronously
      get().runTest(testId).catch(err => {
        console.error(`Self-test ${testId} failed:`, err);
      });
    }
  },
  
  registerHeartbeat: (config) => {
    set(state => {
      const newHeartbeats = new Map(state.heartbeats);
      newHeartbeats.set(config.componentId, config);
      return { heartbeats: newHeartbeats };
    });
  },
  
  recordHeartbeat: (componentId) => {
    set(state => {
      const newLastHeartbeats = new Map(state.lastHeartbeats);
      newLastHeartbeats.set(componentId, Date.now());
      return { lastHeartbeats: newLastHeartbeats };
    });
  },
  
  checkHeartbeats: () => {
    const now = Date.now();
    const missed: string[] = [];
    
    get().heartbeats.forEach((config, componentId) => {
      if (!config.enabled) return;
      
      const lastHeartbeat = get().lastHeartbeats.get(componentId);
      if (!lastHeartbeat) {
        missed.push(componentId);
        return;
      }
      
      const timeSinceLastMs = now - lastHeartbeat;
      if (timeSinceLastMs > config.intervalMs * 2) {  // Missed if > 2x interval
        missed.push(componentId);
      }
    });
    
    return missed;
  },
  
  getTestResult: (testId) => {
    return get().testHistory
      .filter(r => r.testId === testId)
      .sort((a, b) => b.timestamp - a.timestamp)[0];
  },
  
  getFailedTests: () => {
    const latestResults = new Map<string, SelfTestResult>();
    
    get().testHistory.forEach(result => {
      const existing = latestResults.get(result.testId);
      if (!existing || result.timestamp > existing.timestamp) {
        latestResults.set(result.testId, result);
      }
    });
    
    return Array.from(latestResults.values()).filter(r => !r.passed);
  },
  
  getTestHistory: (testId, limit = 10) => {
    return get().testHistory
      .filter(r => r.testId === testId)
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  },
  
  enableTest: (testId, enabled) => {
    set(state => {
      const newTests = new Map(state.tests);
      const test = newTests.get(testId);
      
      if (test) {
        newTests.set(testId, { ...test, enabled });
      }
      
      return { tests: newTests };
    });
  },
  
  clearHistory: () => {
    set({ testHistory: [] });
  }
}));

/**
 * Standard Self-Tests
 * Register these on app initialization
 */

// API Reachability Test
export const API_REACHABILITY_TEST: Omit<SelfTest, 'lastRun' | 'nextRun'> = {
  testId: 'api-reachability',
  testName: 'API Reachability',
  category: 'core',
  intervalSeconds: 30,
  enabled: true,
  timeoutMs: 5000,
  execute: async () => {
    const startTime = Date.now();
    
    try {
      const response = await fetch('/api/health', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });
      
      const endTime = Date.now();
      const durationMs = endTime - startTime;
      
      if (!response.ok) {
        return {
          testId: 'api-reachability',
          timestamp: endTime,
          passed: false,
          durationMs,
          message: `API returned ${response.status}`,
          metrics: { statusCode: response.status, latencyMs: durationMs }
        };
      }
      
      return {
        testId: 'api-reachability',
        timestamp: endTime,
        passed: true,
        durationMs,
        message: 'API reachable',
        metrics: { statusCode: 200, latencyMs: durationMs }
      };
    } catch (error) {
      const endTime = Date.now();
      return {
        testId: 'api-reachability',
        timestamp: endTime,
        passed: false,
        durationMs: endTime - startTime,
        message: 'API unreachable',
        errorDetails: error instanceof Error ? error.message : String(error)
      };
    }
  }
};

// Database Query Test
export const DATABASE_QUERY_TEST: Omit<SelfTest, 'lastRun' | 'nextRun'> = {
  testId: 'database-query',
  testName: 'Database Query',
  category: 'core',
  intervalSeconds: 60,
  enabled: true,
  timeoutMs: 10000,
  execute: async () => {
    const startTime = Date.now();
    
    try {
      // Simple query to verify database connectivity
      const response = await fetch('/api/devices?limit=1', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });
      
      const endTime = Date.now();
      const durationMs = endTime - startTime;
      
      if (!response.ok) {
        return {
          testId: 'database-query',
          timestamp: endTime,
          passed: false,
          durationMs,
          message: 'Database query failed',
          errorDetails: `HTTP ${response.status}`
        };
      }
      
      return {
        testId: 'database-query',
        timestamp: endTime,
        passed: true,
        durationMs,
        message: 'Database query successful',
        metrics: { queryTimeMs: durationMs }
      };
    } catch (error) {
      const endTime = Date.now();
      return {
        testId: 'database-query',
        timestamp: endTime,
        passed: false,
        durationMs: endTime - startTime,
        message: 'Database query failed',
        errorDetails: error instanceof Error ? error.message : String(error)
      };
    }
  }
};

// Authentication Flow Test
export const AUTH_FLOW_TEST: Omit<SelfTest, 'lastRun' | 'nextRun'> = {
  testId: 'auth-flow',
  testName: 'Authentication Flow',
  category: 'core',
  intervalSeconds: 120,
  enabled: true,
  timeoutMs: 5000,
  execute: async () => {
    const startTime = Date.now();
    
    try {
      // Verify auth endpoint is responsive
      const response = await fetch('/api/auth/verify', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });
      
      const endTime = Date.now();
      const durationMs = endTime - startTime;
      
      // 401 is actually expected if not authenticated - means auth service is working
      if (response.status === 401 || response.ok) {
        return {
          testId: 'auth-flow',
          timestamp: endTime,
          passed: true,
          durationMs,
          message: 'Authentication service responsive',
          metrics: { responseTimeMs: durationMs }
        };
      }
      
      return {
        testId: 'auth-flow',
        timestamp: endTime,
        passed: false,
        durationMs,
        message: 'Authentication service error',
        errorDetails: `HTTP ${response.status}`
      };
    } catch (error) {
      const endTime = Date.now();
      return {
        testId: 'auth-flow',
        timestamp: endTime,
        passed: false,
        durationMs: endTime - startTime,
        message: 'Authentication service unreachable',
        errorDetails: error instanceof Error ? error.message : String(error)
      };
    }
  }
};

// Data Ingestion Test
export const DATA_INGESTION_TEST: Omit<SelfTest, 'lastRun' | 'nextRun'> = {
  testId: 'data-ingestion',
  testName: 'Data Ingestion',
  category: 'core',
  intervalSeconds: 60,
  enabled: true,
  timeoutMs: 10000,
  execute: async () => {
    const startTime = Date.now();
    
    try {
      // Check if recent data exists
      const response = await fetch('/api/sensors/latest', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      });
      
      const endTime = Date.now();
      const durationMs = endTime - startTime;
      
      if (!response.ok) {
        return {
          testId: 'data-ingestion',
          timestamp: endTime,
          passed: false,
          durationMs,
          message: 'Cannot verify data ingestion',
          errorDetails: `HTTP ${response.status}`
        };
      }
      
      const data = await response.json();
      const latestTimestamp = data.timestamp;
      const dataAgeSeconds = (Date.now() - latestTimestamp) / 1000;
      
      // Data is fresh if < 5 minutes old
      if (dataAgeSeconds > 300) {
        return {
          testId: 'data-ingestion',
          timestamp: endTime,
          passed: false,
          durationMs,
          message: 'Data ingestion stalled',
          metrics: { dataAgeSeconds, latestDataTime: latestTimestamp }
        };
      }
      
      return {
        testId: 'data-ingestion',
        timestamp: endTime,
        passed: true,
        durationMs,
        message: 'Data ingestion active',
        metrics: { dataAgeSeconds, latestDataTime: latestTimestamp }
      };
    } catch (error) {
      const endTime = Date.now();
      return {
        testId: 'data-ingestion',
        timestamp: endTime,
        passed: false,
        durationMs: endTime - startTime,
        message: 'Data ingestion check failed',
        errorDetails: error instanceof Error ? error.message : String(error)
      };
    }
  }
};

/**
 * Initialize Self-Test System
 */
export function initializeSelfTestSystem() {
  const { registerTest, registerHeartbeat } = useSelfTest.getState();
  
  // Register standard tests
  const standardTests = [
    API_REACHABILITY_TEST,
    DATABASE_QUERY_TEST,
    AUTH_FLOW_TEST,
    DATA_INGESTION_TEST
  ];
  
  standardTests.forEach(test => registerTest(test));
  
  // Register heartbeats for core components
  const heartbeatConfigs: HeartbeatConfig[] = [
    { componentId: 'api-gateway', intervalMs: 30000, timeoutMs: 5000, enabled: true },
    { componentId: 'data-ingestion', intervalMs: 60000, timeoutMs: 10000, enabled: true },
    { componentId: 'database', intervalMs: 60000, timeoutMs: 10000, enabled: true },
    { componentId: 'auth-service', intervalMs: 120000, timeoutMs: 5000, enabled: true }
  ];
  
  heartbeatConfigs.forEach(config => registerHeartbeat(config));
  
  console.log('Self-test system initialized with', standardTests.length, 'tests');
}

/**
 * Auto-run Self-Tests
 * Call this periodically (e.g., every 10 seconds) to execute scheduled tests
 */
export function autoRunScheduledTests() {
  const { tests, scheduleTest } = useSelfTest.getState();
  
  Array.from(tests.keys()).forEach(testId => {
    scheduleTest(testId);
  });
}

/**
 * Hook: Self-Test Status
 */
export function useSelfTestStatus() {
  const failedTests = useSelfTest(state => state.getFailedTests());
  const tests = useSelfTest(state => state.tests);
  
  const enabledTests = Array.from(tests.values()).filter(t => t.enabled);
  
  return {
    failedTests,
    totalTests: enabledTests.length,
    failedCount: failedTests.length,
    hasFailures: failedTests.length > 0,
    allPassing: failedTests.length === 0 && enabledTests.length > 0
  };
}

/**
 * Hook: Heartbeat Status
 */
export function useHeartbeatStatus() {
  const checkHeartbeats = useSelfTest(state => state.checkHeartbeats);
  const missedHeartbeats = checkHeartbeats();
  
  return {
    missedHeartbeats,
    hasMissedHeartbeats: missedHeartbeats.length > 0,
    missedCount: missedHeartbeats.length
  };
}
