/**
 * Platform Health State Management
 * 
 * Explicit, always-visible system health to answer: "Is the monitoring system working correctly RIGHT NOW?"
 * 
 * Core Principle: System health is NEVER inferred. It is explicitly measured, monitored, and displayed.
 * In safety-critical environments, a system that admits impairment is more trustworthy than one that appears silent.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Platform Health States
 * Clear, unambiguous states that operators can act upon
 */
export type PlatformHealthState = 
  | 'healthy'     // All systems operational, full confidence in displayed data
  | 'degraded'    // Some features impaired but core monitoring functional
  | 'impaired'    // Significant issues affecting data reliability
  | 'outage';     // Platform unable to monitor effectively

/**
 * Platform Component
 * Individual services/subsystems that comprise the monitoring platform
 */
export interface PlatformComponent {
  id: string;
  name: string;
  category: 'core' | 'feature' | 'optional';
  status: 'operational' | 'degraded' | 'failed' | 'unknown';
  statusMessage: string;
  lastHealthy: number | null;
  lastChecked: number;
  metrics?: {
    latencyMs?: number;
    errorRate?: number;
    successRate?: number;
    throughput?: number;
  };
  dependencies?: string[];  // IDs of components this depends on
}

/**
 * Health Check Result
 */
export interface HealthCheckResult {
  componentId: string;
  timestamp: number;
  healthy: boolean;
  latencyMs: number;
  errorMessage?: string;
  details?: Record<string, any>;
}

/**
 * Platform Health Store
 */
interface PlatformHealthStore {
  overallHealth: PlatformHealthState;
  components: Map<string, PlatformComponent>;
  recentChecks: HealthCheckResult[];
  lastFullyHealthy: number | null;
  
  // Degradation tracking
  ongoingIssues: Array<{
    componentId: string;
    startedAt: number;
    severity: 'minor' | 'major' | 'critical';
    description: string;
  }>;
  
  // Methods
  updateComponentHealth: (result: HealthCheckResult) => void;
  registerComponent: (component: Omit<PlatformComponent, 'lastChecked' | 'lastHealthy'>) => void;
  calculateOverallHealth: () => PlatformHealthState;
  getHealthSummary: () => string;
  getCriticalIssues: () => string[];
  isComponentHealthy: (componentId: string) => boolean;
}

export const usePlatformHealth = create<PlatformHealthStore>()(
  persist(
    (set, get) => ({
      overallHealth: 'healthy',
      components: new Map(),
      recentChecks: [],
      lastFullyHealthy: Date.now(),
      ongoingIssues: [],
      
      registerComponent: (component) => {
        set(state => {
          const newComponents = new Map(state.components);
          newComponents.set(component.id, {
            ...component,
            lastChecked: Date.now(),
            lastHealthy: Date.now()
          });
          return { components: newComponents };
        });
      },
      
      updateComponentHealth: (result) => {
        const now = Date.now();
        
        set(state => {
          const newComponents = new Map(state.components);
          const component = newComponents.get(result.componentId);
          
          if (!component) return state;
          
          // Update component status
          const newStatus = result.healthy ? 'operational' : 'failed';
          const updatedComponent: PlatformComponent = {
            ...component,
            status: newStatus,
            statusMessage: result.errorMessage || 'Operational',
            lastChecked: now,
            lastHealthy: result.healthy ? now : component.lastHealthy,
            metrics: {
              ...component.metrics,
              latencyMs: result.latencyMs
            }
          };
          
          newComponents.set(result.componentId, updatedComponent);
          
          // Track issues
          let newIssues = [...state.ongoingIssues];
          
          if (!result.healthy) {
            // Add or update issue
            const existingIssue = newIssues.find(i => i.componentId === result.componentId);
            if (!existingIssue) {
              newIssues.push({
                componentId: result.componentId,
                startedAt: now,
                severity: component.category === 'core' ? 'critical' : component.category === 'feature' ? 'major' : 'minor',
                description: result.errorMessage || 'Component unavailable'
              });
            }
          } else {
            // Remove resolved issues
            newIssues = newIssues.filter(i => i.componentId !== result.componentId);
          }
          
          // Add to recent checks (keep last 100)
          const newRecentChecks = [result, ...state.recentChecks].slice(0, 100);
          
          return {
            components: newComponents,
            recentChecks: newRecentChecks,
            ongoingIssues: newIssues
          };
        });
        
        // Recalculate overall health
        const newHealth = get().calculateOverallHealth();
        set({ overallHealth: newHealth });
        
        // Update lastFullyHealthy timestamp
        if (newHealth === 'healthy') {
          set({ lastFullyHealthy: now });
        }
      },
      
      calculateOverallHealth: () => {
        const components = Array.from(get().components.values());
        
        // Count failures by category
        const coreFailures = components.filter(c => c.category === 'core' && c.status === 'failed').length;
        const featureFailures = components.filter(c => c.category === 'feature' && c.status === 'failed').length;
        const degradedCore = components.filter(c => c.category === 'core' && c.status === 'degraded').length;
        const degradedFeatures = components.filter(c => c.category === 'feature' && c.status === 'degraded').length;
        
        // Determine overall state
        if (coreFailures > 0) {
          return 'outage';  // Any core failure = outage
        }
        
        if (degradedCore > 0 || featureFailures >= 2) {
          return 'impaired';  // Core degraded or multiple feature failures
        }
        
        if (featureFailures === 1 || degradedFeatures >= 2) {
          return 'degraded';  // Single feature failure or multiple degraded
        }
        
        return 'healthy';
      },
      
      getHealthSummary: () => {
        const { overallHealth, ongoingIssues, components } = get();
        
        if (overallHealth === 'healthy') {
          return 'All monitoring systems operational';
        }
        
        const criticalCount = ongoingIssues.filter(i => i.severity === 'critical').length;
        const majorCount = ongoingIssues.filter(i => i.severity === 'major').length;
        const minorCount = ongoingIssues.filter(i => i.severity === 'minor').length;
        
        const parts: string[] = [];
        if (criticalCount > 0) parts.push(`${criticalCount} critical`);
        if (majorCount > 0) parts.push(`${majorCount} major`);
        if (minorCount > 0) parts.push(`${minorCount} minor`);
        
        return `Platform ${overallHealth}: ${parts.join(', ')} issue${parts.length > 1 ? 's' : ''}`;
      },
      
      getCriticalIssues: () => {
        const { ongoingIssues, components } = get();
        
        return ongoingIssues
          .filter(i => i.severity === 'critical' || i.severity === 'major')
          .map(issue => {
            const component = components.get(issue.componentId);
            return component ? `${component.name}: ${issue.description}` : issue.description;
          });
      },
      
      isComponentHealthy: (componentId) => {
        const component = get().components.get(componentId);
        return component?.status === 'operational';
      }
    }),
    {
      name: 'platform-health',
      version: 1,
      partialize: (state) => ({
        overallHealth: state.overallHealth,
        lastFullyHealthy: state.lastFullyHealthy,
        ongoingIssues: state.ongoingIssues
      })
    }
  )
);

/**
 * Standard Platform Components
 * Register these on app initialization
 */
export const STANDARD_COMPONENTS: Array<Omit<PlatformComponent, 'lastChecked' | 'lastHealthy'>> = [
  // Core components (failures = outage)
  {
    id: 'api-gateway',
    name: 'API Gateway',
    category: 'core',
    status: 'unknown',
    statusMessage: 'Checking...',
    lastHealthy: null
  },
  {
    id: 'data-ingestion',
    name: 'Data Ingestion Service',
    category: 'core',
    status: 'unknown',
    statusMessage: 'Checking...',
    lastHealthy: null,
    dependencies: ['api-gateway']
  },
  {
    id: 'database',
    name: 'Database',
    category: 'core',
    status: 'unknown',
    statusMessage: 'Checking...',
    lastHealthy: null
  },
  {
    id: 'auth-service',
    name: 'Authentication Service',
    category: 'core',
    status: 'unknown',
    statusMessage: 'Checking...',
    lastHealthy: null,
    dependencies: ['api-gateway']
  },
  
  // Feature components (failures = degraded/impaired)
  {
    id: 'map-service',
    name: 'Map Service',
    category: 'feature',
    status: 'unknown',
    statusMessage: 'Checking...',
    lastHealthy: null
  },
  {
    id: 'notification-service',
    name: 'Notification Service',
    category: 'feature',
    status: 'unknown',
    statusMessage: 'Checking...',
    lastHealthy: null,
    dependencies: ['api-gateway']
  },
  {
    id: 'analytics-engine',
    name: 'Analytics Engine',
    category: 'feature',
    status: 'unknown',
    statusMessage: 'Checking...',
    lastHealthy: null,
    dependencies: ['database']
  },
  {
    id: 'historical-queries',
    name: 'Historical Data Service',
    category: 'feature',
    status: 'unknown',
    statusMessage: 'Checking...',
    lastHealthy: null,
    dependencies: ['database']
  },
  
  // Optional components (failures = no impact on health state)
  {
    id: 'report-generator',
    name: 'Report Generator',
    category: 'optional',
    status: 'unknown',
    statusMessage: 'Checking...',
    lastHealthy: null
  },
  {
    id: 'external-integrations',
    name: 'External Integrations',
    category: 'optional',
    status: 'unknown',
    statusMessage: 'Checking...',
    lastHealthy: null
  }
];

/**
 * Initialize platform health monitoring
 */
export function initializePlatformHealth() {
  const { registerComponent } = usePlatformHealth.getState();
  
  STANDARD_COMPONENTS.forEach(component => {
    registerComponent(component);
  });
  
  console.log('Platform health monitoring initialized');
}

/**
 * Health State Display Properties
 * Visual representation for each health state
 */
export const HEALTH_STATE_DISPLAY = {
  healthy: {
    label: 'Healthy',
    color: '#22c55e',
    icon: '✓',
    description: 'All monitoring systems operational',
    confidenceImpact: 'none' as const,
    operatorGuidance: 'Proceed with normal operations'
  },
  degraded: {
    label: 'Degraded',
    color: '#f59e0b',
    icon: '⚠',
    description: 'Some features unavailable but core monitoring functional',
    confidenceImpact: 'minor' as const,
    operatorGuidance: 'Review what is unavailable in System Health panel'
  },
  impaired: {
    label: 'Impaired',
    color: '#f97316',
    icon: '⚠',
    description: 'Significant issues affecting data reliability',
    confidenceImpact: 'major' as const,
    operatorGuidance: 'Verify critical decisions through alternate means'
  },
  outage: {
    label: 'Outage',
    color: '#ef4444',
    icon: '✕',
    description: 'Core monitoring systems unavailable',
    confidenceImpact: 'severe' as const,
    operatorGuidance: 'Platform cannot be trusted for decision-making'
  }
} as const;

/**
 * Hook: Platform Health Status
 */
export function usePlatformHealthStatus() {
  const { overallHealth, getHealthSummary, getCriticalIssues } = usePlatformHealth();
  
  const display = HEALTH_STATE_DISPLAY[overallHealth];
  
  return {
    state: overallHealth,
    summary: getHealthSummary(),
    criticalIssues: getCriticalIssues(),
    display,
    isHealthy: overallHealth === 'healthy',
    isTrustworthy: overallHealth === 'healthy' || overallHealth === 'degraded'
  };
}

/**
 * Hook: Component Health Status
 */
export function useComponentHealth(componentId: string) {
  const { components, isComponentHealthy } = usePlatformHealth();
  const component = components.get(componentId);
  
  return {
    component,
    isHealthy: isComponentHealthy(componentId),
    isAvailable: component?.status === 'operational' || component?.status === 'degraded'
  };
}
