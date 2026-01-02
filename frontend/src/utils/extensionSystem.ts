/**
 * Plugin/Extension Architecture
 * 
 * Allows the platform to grow with new capabilities without core changes:
 * - Custom visualizations
 * - New metric types
 * - New device types
 * - Third-party integrations
 * - Custom analytics
 * - Report generators
 */

import { create } from 'zustand';
import { Extension, ExtensionType } from '../types/domain';

/**
 * Extension Registry
 */
interface ExtensionStore {
  extensions: Map<string, LoadedExtension>;
  loading: Set<string>;
  errors: Map<string, string>;
  
  // Actions
  registerExtension: (extension: Extension) => Promise<void>;
  unregisterExtension: (code: string) => void;
  getExtension: (code: string) => LoadedExtension | undefined;
  getExtensionsByType: (type: ExtensionType) => LoadedExtension[];
  reloadExtension: (code: string) => Promise<void>;
}

export interface LoadedExtension extends Extension {
  module: any; // The loaded JavaScript module
  instance?: any; // Instantiated extension
  loadedAt: Date;
  status: 'loaded' | 'error' | 'disabled';
}

export const useExtensionStore = create<ExtensionStore>((set, get) => ({
  extensions: new Map(),
  loading: new Set(),
  errors: new Map(),
  
  registerExtension: async (extension) => {
    const { code } = extension;
    
    // Check if already loaded
    if (get().extensions.has(code)) {
      console.warn(`Extension ${code} already registered`);
      return;
    }
    
    // Mark as loading
    set(state => ({
      loading: new Set(state.loading).add(code)
    }));
    
    try {
      // Load the extension module
      const module = await loadExtensionModule(extension.entryPoint);
      
      // Validate module structure
      validateExtensionModule(module, extension.type);
      
      // Initialize if needed
      let instance;
      if (module.initialize) {
        instance = await module.initialize(extension.defaultConfig || {});
      }
      
      // Register
      const loadedExtension: LoadedExtension = {
        ...extension,
        module,
        instance,
        loadedAt: new Date(),
        status: 'loaded'
      };
      
      set(state => {
        const newExtensions = new Map(state.extensions);
        newExtensions.set(code, loadedExtension);
        
        const newLoading = new Set(state.loading);
        newLoading.delete(code);
        
        return {
          extensions: newExtensions,
          loading: newLoading
        };
      });
      
      console.log(`Extension ${code} loaded successfully`);
    } catch (error) {
      console.error(`Failed to load extension ${code}:`, error);
      
      set(state => {
        const newErrors = new Map(state.errors);
        newErrors.set(code, (error as Error).message);
        
        const newLoading = new Set(state.loading);
        newLoading.delete(code);
        
        return {
          errors: newErrors,
          loading: newLoading
        };
      });
    }
  },
  
  unregisterExtension: (code) => {
    const extension = get().extensions.get(code);
    if (!extension) return;
    
    // Call cleanup if available
    if (extension.module.cleanup) {
      try {
        extension.module.cleanup();
      } catch (error) {
        console.error(`Error cleaning up extension ${code}:`, error);
      }
    }
    
    set(state => {
      const newExtensions = new Map(state.extensions);
      newExtensions.delete(code);
      return { extensions: newExtensions };
    });
  },
  
  getExtension: (code) => {
    return get().extensions.get(code);
  },
  
  getExtensionsByType: (type) => {
    return Array.from(get().extensions.values())
      .filter(ext => ext.type === type && ext.enabled);
  },
  
  reloadExtension: async (code) => {
    const extension = get().extensions.get(code);
    if (!extension) return;
    
    get().unregisterExtension(code);
    await get().registerExtension(extension);
  }
}));

/**
 * Load extension module dynamically
 */
async function loadExtensionModule(entryPoint: string): Promise<any> {
  // In production, this would load from URL or module registry
  // For now, support ES modules
  
  if (entryPoint.startsWith('http://') || entryPoint.startsWith('https://')) {
    // Remote module
    const response = await fetch(entryPoint);
    const code = await response.text();
    
    // Create module from code (unsafe, would use sandboxing in production)
    const module = new Function('exports', code);
    const exports = {};
    module(exports);
    return exports;
  } else {
    // Local module
    return await import(/* @vite-ignore */ entryPoint);
  }
}

/**
 * Validate extension module structure
 */
function validateExtensionModule(module: any, type: ExtensionType): void {
  // Each extension type has required exports
  const requirements: Record<ExtensionType, string[]> = {
    'visualization': ['component', 'config'],
    'metric-type': ['definition', 'validator'],
    'device-type': ['definition', 'communicator'],
    'integration': ['connect', 'sync'],
    'alert-handler': ['process', 'notify'],
    'analytics': ['compute', 'visualize'],
    'report': ['generate', 'format'],
    'theme': ['tokens', 'styles']
  };
  
  const required = requirements[type];
  for (const key of required) {
    if (!(key in module)) {
      throw new Error(`Extension missing required export: ${key}`);
    }
  }
}

/**
 * Extension Points - Where extensions can hook into the platform
 */

/**
 * Visualization Extension Point
 */
export interface VisualizationExtension {
  component: React.ComponentType<any>;
  config: {
    name: string;
    description: string;
    supportedMetrics: string[];
    configSchema: Record<string, any>;
  };
}

/**
 * Use custom visualization
 */
export function useCustomVisualization(metricTypeCode: string) {
  const extensions = useExtensionStore(state => 
    state.getExtensionsByType('visualization')
  );
  
  return extensions.find(ext => 
    ext.module.config.supportedMetrics.includes(metricTypeCode)
  );
}

/**
 * Metric Type Extension Point
 */
export interface MetricTypeExtension {
  definition: {
    code: string;
    name: string;
    unit: string;
    dataType: 'numeric' | 'boolean' | 'categorical' | 'text';
  };
  validator: (value: any) => boolean;
  formatter?: (value: any) => string;
  parser?: (raw: string) => any;
}

/**
 * Device Type Extension Point
 */
export interface DeviceTypeExtension {
  definition: {
    code: string;
    name: string;
    supportedMetrics: string[];
  };
  communicator: {
    connect: (config: any) => Promise<void>;
    disconnect: () => Promise<void>;
    read: (metric: string) => Promise<any>;
    write?: (metric: string, value: any) => Promise<void>;
  };
}

/**
 * Integration Extension Point
 */
export interface IntegrationExtension {
  connect: (credentials: any) => Promise<void>;
  sync: (direction: 'import' | 'export', entities: string[]) => Promise<void>;
  healthCheck: () => Promise<boolean>;
}

/**
 * Alert Handler Extension Point
 */
export interface AlertHandlerExtension {
  process: (alert: any) => Promise<void>;
  notify: (alert: any, channels: string[]) => Promise<void>;
}

/**
 * Analytics Extension Point
 */
export interface AnalyticsExtension {
  compute: (data: any[], params: any) => Promise<any>;
  visualize: React.ComponentType<{ data: any; config: any }>;
}

/**
 * Report Extension Point
 */
export interface ReportExtension {
  generate: (data: any, template: string) => Promise<any>;
  format: (report: any, format: 'pdf' | 'xlsx' | 'html') => Promise<Blob>;
}

/**
 * Theme Extension Point
 */
export interface ThemeExtension {
  tokens: Record<string, string>;
  styles: string; // CSS
  apply: () => void;
  remove: () => void;
}

/**
 * Extension Development Kit (EDK)
 * 
 * Provides utilities for extension developers.
 */
export const EDK = {
  /**
   * Get platform API for extensions to use
   */
  getPlatformAPI: () => ({
    // Data access
    getData: async (entityType: string, filters: any) => {
      // Would call actual data API
      console.log('Extension requesting data:', entityType, filters);
      return [];
    },
    
    // Create entities
    createEntity: async (entityType: string, data: any) => {
      console.log('Extension creating entity:', entityType, data);
    },
    
    // Notifications
    notify: (message: string, severity: 'info' | 'warning' | 'error') => {
      console.log(`Extension notification (${severity}):`, message);
    },
    
    // Logging
    log: (level: 'debug' | 'info' | 'warn' | 'error', message: string) => {
      console[level](`[Extension]`, message);
    },
    
    // Storage (scoped to extension)
    storage: {
      get: async (key: string) => {
        return localStorage.getItem(`ext:${key}`);
      },
      set: async (key: string, value: string) => {
        localStorage.setItem(`ext:${key}`, value);
      },
      delete: async (key: string) => {
        localStorage.removeItem(`ext:${key}`);
      }
    }
  }),
  
  /**
   * Helper to create extension manifest
   */
  createManifest: (manifest: Partial<Extension>): Extension => {
    return {
      id: '',
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: 'extension-developer',
      version: 1,
      tenantId: 'default',
      organizationId: 'default',
      name: manifest.name || 'Unnamed Extension',
      code: manifest.code || 'unnamed',
      version: manifest.version || '1.0.0',
      type: manifest.type || 'visualization',
      entryPoint: manifest.entryPoint || '',
      dependencies: manifest.dependencies || [],
      author: manifest.author || 'Unknown',
      description: manifest.description || '',
      minPlatformVersion: manifest.minPlatformVersion || '1.0.0',
      enabled: manifest.enabled ?? true
    };
  }
};

/**
 * Example: Water Quality Analytics Extension
 * 
 * Shows how a domain-specific analytics extension would work.
 */
export const waterQualityAnalyticsExample = {
  type: 'analytics' as ExtensionType,
  
  // Compute water quality index
  compute: async (data: any[], params: any) => {
    // Custom algorithm for water quality scoring
    const wqi = data.reduce((score, reading) => {
      // Simplified WQI calculation
      const phScore = calculatePhScore(reading.ph);
      const turbidityScore = calculateTurbidityScore(reading.turbidity);
      const chlorineScore = calculateChlorineScore(reading.chlorine);
      
      return score + (phScore + turbidityScore + chlorineScore) / 3;
    }, 0) / data.length;
    
    return {
      overallScore: wqi,
      rating: wqi > 90 ? 'Excellent' : wqi > 70 ? 'Good' : wqi > 50 ? 'Fair' : 'Poor',
      breakdown: {
        ph: calculatePhScore(data[data.length - 1]?.ph),
        turbidity: calculateTurbidityScore(data[data.length - 1]?.turbidity),
        chlorine: calculateChlorineScore(data[data.length - 1]?.chlorine)
      }
    };
  },
  
  // Visualization component
  visualize: ({ data, config }: any) => {
    // Would render custom WQI visualization
    return null;
  }
};

function calculatePhScore(ph: number): number {
  if (ph >= 6.5 && ph <= 8.5) return 100;
  if (ph >= 6.0 && ph < 6.5) return 80;
  if (ph > 8.5 && ph <= 9.0) return 80;
  if (ph >= 5.5 && ph < 6.0) return 60;
  if (ph > 9.0 && ph <= 9.5) return 60;
  return 40;
}

function calculateTurbidityScore(turbidity: number): number {
  if (turbidity <= 1) return 100;
  if (turbidity <= 5) return 80;
  if (turbidity <= 10) return 60;
  return 40;
}

function calculateChlorineScore(chlorine: number): number {
  if (chlorine >= 0.2 && chlorine <= 1.0) return 100;
  if (chlorine >= 0.1 && chlorine < 0.2) return 80;
  if (chlorine > 1.0 && chlorine <= 2.0) return 80;
  if (chlorine >= 0.05 && chlorine < 0.1) return 60;
  return 40;
}
