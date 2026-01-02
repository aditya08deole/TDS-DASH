/**
 * Configuration Management System
 * 
 * Discoverable, reversible, documented configuration.
 * Prevents tribal knowledge and supports operator turnover.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Configuration Item
 */
export interface ConfigItem {
  key: string;
  category: string;
  
  // Value
  value: any;
  defaultValue: any;
  dataType: 'string' | 'number' | 'boolean' | 'json' | 'enum';
  
  // Metadata
  displayName: string;
  description: string;
  helpText?: string;
  documentationUrl?: string;
  
  // Validation
  required: boolean;
  validator?: (value: any) => boolean;
  validationMessage?: string;
  
  // Constraints
  min?: number;
  max?: number;
  enumValues?: Array<{ value: any; label: string; description?: string }>;
  
  // Visibility
  visible: boolean;
  readOnly: boolean;
  advanced: boolean; // Hide in simple mode
  
  // Change tracking
  isModified: boolean;
  modifiedAt?: Date;
  modifiedBy?: string;
  
  // Dependencies
  dependsOn?: string[]; // Other config keys
  affects?: string[]; // What this config impacts
  
  // Regulatory/audit
  requiresApproval: boolean;
  requiresRestart: boolean;
  auditLog: ConfigChangeRecord[];
}

export interface ConfigChangeRecord {
  timestamp: Date;
  changedBy: string;
  previousValue: any;
  newValue: any;
  reason?: string;
  approvedBy?: string;
}

/**
 * Configuration Categories
 */
export const ConfigCategories = {
  SYSTEM: 'System',
  DATA: 'Data & Storage',
  ALERTS: 'Alerts & Notifications',
  SECURITY: 'Security & Access',
  DISPLAY: 'Display & UI',
  PERFORMANCE: 'Performance',
  INTEGRATIONS: 'Integrations',
  ADVANCED: 'Advanced'
} as const;

/**
 * Configuration Store
 */
interface ConfigStore {
  items: Map<string, ConfigItem>;
  isLoading: boolean;
  
  // Actions
  loadConfig: () => Promise<void>;
  getConfig: <T = any>(key: string) => T | undefined;
  setConfig: (key: string, value: any, changedBy: string, reason?: string) => Promise<void>;
  resetConfig: (key: string) => void;
  resetAll: () => void;
  
  // Batch operations
  exportConfig: () => Record<string, any>;
  importConfig: (config: Record<string, any>, importedBy: string) => Promise<void>;
  
  // Query
  getByCategory: (category: string) => ConfigItem[];
  getModified: () => ConfigItem[];
  getRequiringRestart: () => ConfigItem[];
  
  // Validation
  validateAll: () => Map<string, string>; // key -> error message
}

export const useConfigStore = create<ConfigStore>()(
  persist(
    (set, get) => ({
      items: new Map(),
      isLoading: false,
      
      loadConfig: async () => {
        set({ isLoading: true });
        
        try {
          // Would load from API
          // For now, initialize with defaults
          const defaultConfig = getDefaultConfiguration();
          set({ items: defaultConfig, isLoading: false });
        } catch (error) {
          console.error('Failed to load configuration:', error);
          set({ isLoading: false });
        }
      },
      
      getConfig: (key) => {
        return get().items.get(key)?.value;
      },
      
      setConfig: async (key, value, changedBy, reason) => {
        const item = get().items.get(key);
        if (!item) {
          throw new Error(`Configuration key not found: ${key}`);
        }
        
        if (item.readOnly) {
          throw new Error(`Configuration is read-only: ${key}`);
        }
        
        // Validate
        if (item.validator && !item.validator(value)) {
          throw new Error(item.validationMessage || 'Validation failed');
        }
        
        // Create change record
        const changeRecord: ConfigChangeRecord = {
          timestamp: new Date(),
          changedBy,
          previousValue: item.value,
          newValue: value,
          reason
        };
        
        // Update item
        const updatedItem: ConfigItem = {
          ...item,
          value,
          isModified: value !== item.defaultValue,
          modifiedAt: new Date(),
          modifiedBy: changedBy,
          auditLog: [...item.auditLog, changeRecord]
        };
        
        set(state => {
          const newItems = new Map(state.items);
          newItems.set(key, updatedItem);
          return { items: newItems };
        });
        
        // Would save to API
        console.log(`Config changed: ${key} = ${value}`);
      },
      
      resetConfig: (key) => {
        const item = get().items.get(key);
        if (!item) return;
        
        set(state => {
          const newItems = new Map(state.items);
          newItems.set(key, {
            ...item,
            value: item.defaultValue,
            isModified: false,
            modifiedAt: undefined,
            modifiedBy: undefined
          });
          return { items: newItems };
        });
      },
      
      resetAll: () => {
        set(state => {
          const newItems = new Map(state.items);
          newItems.forEach((item, key) => {
            newItems.set(key, {
              ...item,
              value: item.defaultValue,
              isModified: false,
              modifiedAt: undefined,
              modifiedBy: undefined
            });
          });
          return { items: newItems };
        });
      },
      
      exportConfig: () => {
        const config: Record<string, any> = {};
        get().items.forEach((item, key) => {
          config[key] = item.value;
        });
        return config;
      },
      
      importConfig: async (config, importedBy) => {
        const items = get().items;
        
        for (const [key, value] of Object.entries(config)) {
          const item = items.get(key);
          if (!item) continue;
          
          try {
            await get().setConfig(key, value, importedBy, 'Imported from file');
          } catch (error) {
            console.error(`Failed to import ${key}:`, error);
          }
        }
      },
      
      getByCategory: (category) => {
        return Array.from(get().items.values())
          .filter(item => item.category === category);
      },
      
      getModified: () => {
        return Array.from(get().items.values())
          .filter(item => item.isModified);
      },
      
      getRequiringRestart: () => {
        return Array.from(get().items.values())
          .filter(item => item.isModified && item.requiresRestart);
      },
      
      validateAll: () => {
        const errors = new Map<string, string>();
        
        get().items.forEach((item, key) => {
          if (item.required && !item.value) {
            errors.set(key, `${item.displayName} is required`);
          }
          
          if (item.validator && !item.validator(item.value)) {
            errors.set(key, item.validationMessage || 'Validation failed');
          }
        });
        
        return errors;
      }
    }),
    {
      name: 'platform-config',
      version: 1,
      partialize: (state) => ({
        items: Array.from(state.items.entries())
      }),
      merge: (persistedState: any, currentState) => {
        const items = new Map(persistedState.items || []);
        return {
          ...currentState,
          items
        };
      }
    }
  )
);

/**
 * Default Configuration
 */
function getDefaultConfiguration(): Map<string, ConfigItem> {
  const items: ConfigItem[] = [
    // System
    {
      key: 'system.name',
      category: ConfigCategories.SYSTEM,
      value: 'IoT Monitoring Platform',
      defaultValue: 'IoT Monitoring Platform',
      dataType: 'string',
      displayName: 'System Name',
      description: 'Display name for the monitoring platform',
      required: true,
      visible: true,
      readOnly: false,
      advanced: false,
      isModified: false,
      requiresApproval: false,
      requiresRestart: false,
      auditLog: []
    },
    {
      key: 'system.timezone',
      category: ConfigCategories.SYSTEM,
      value: 'America/New_York',
      defaultValue: 'America/New_York',
      dataType: 'string',
      displayName: 'Default Timezone',
      description: 'Default timezone for timestamps and scheduling',
      helpText: 'Use IANA timezone names (e.g., America/New_York)',
      required: true,
      visible: true,
      readOnly: false,
      advanced: false,
      isModified: false,
      requiresApproval: false,
      requiresRestart: true,
      auditLog: []
    },
    
    // Data
    {
      key: 'data.retention.days',
      category: ConfigCategories.DATA,
      value: 365,
      defaultValue: 365,
      dataType: 'number',
      displayName: 'Data Retention (Days)',
      description: 'Number of days to retain historical data',
      helpText: 'Longer retention requires more storage. Minimum: 30 days.',
      required: true,
      visible: true,
      readOnly: false,
      advanced: false,
      min: 30,
      max: 3650,
      isModified: false,
      requiresApproval: true,
      requiresRestart: false,
      auditLog: [],
      validator: (value) => value >= 30 && value <= 3650,
      validationMessage: 'Must be between 30 and 3650 days'
    },
    {
      key: 'data.refresh.interval',
      category: ConfigCategories.DATA,
      value: 30,
      defaultValue: 30,
      dataType: 'number',
      displayName: 'Default Refresh Interval (Seconds)',
      description: 'How often to refresh real-time data',
      helpText: 'Lower values increase server load',
      required: true,
      visible: true,
      readOnly: false,
      advanced: false,
      min: 5,
      max: 300,
      isModified: false,
      requiresApproval: false,
      requiresRestart: false,
      auditLog: []
    },
    
    // Alerts
    {
      key: 'alerts.enabled',
      category: ConfigCategories.ALERTS,
      value: true,
      defaultValue: true,
      dataType: 'boolean',
      displayName: 'Enable Alerts',
      description: 'Master switch for alert system',
      required: true,
      visible: true,
      readOnly: false,
      advanced: false,
      isModified: false,
      requiresApproval: false,
      requiresRestart: false,
      auditLog: []
    },
    {
      key: 'alerts.incident.autoActivateMode',
      category: ConfigCategories.ALERTS,
      value: 'emergency',
      defaultValue: 'emergency',
      dataType: 'enum',
      displayName: 'Auto-Activate Incident Mode',
      description: 'Severity level that triggers incident mode',
      helpText: 'Incident mode simplifies UI during emergencies',
      required: true,
      visible: true,
      readOnly: false,
      advanced: false,
      enumValues: [
        { value: 'never', label: 'Never', description: 'Require manual activation' },
        { value: 'emergency', label: 'Emergency Only', description: 'Highest severity only' },
        { value: 'critical', label: 'Critical or Higher', description: 'Critical and emergency' }
      ],
      isModified: false,
      requiresApproval: false,
      requiresRestart: false,
      auditLog: []
    },
    
    // Security
    {
      key: 'security.session.timeout',
      category: ConfigCategories.SECURITY,
      value: 480,
      defaultValue: 480,
      dataType: 'number',
      displayName: 'Session Timeout (Minutes)',
      description: 'Automatically log out after inactivity',
      helpText: 'Recommended: 480 minutes (8 hours)',
      required: true,
      visible: true,
      readOnly: false,
      advanced: false,
      min: 15,
      max: 1440,
      isModified: false,
      requiresApproval: true,
      requiresRestart: false,
      auditLog: []
    },
    {
      key: 'security.mfa.required',
      category: ConfigCategories.SECURITY,
      value: false,
      defaultValue: false,
      dataType: 'boolean',
      displayName: 'Require Multi-Factor Authentication',
      description: 'Enforce MFA for all users',
      required: true,
      visible: true,
      readOnly: false,
      advanced: false,
      isModified: false,
      requiresApproval: true,
      requiresRestart: false,
      auditLog: []
    },
    
    // Display
    {
      key: 'display.theme',
      category: ConfigCategories.DISPLAY,
      value: 'dark',
      defaultValue: 'dark',
      dataType: 'enum',
      displayName: 'Theme',
      description: 'UI color scheme',
      required: true,
      visible: true,
      readOnly: false,
      advanced: false,
      enumValues: [
        { value: 'light', label: 'Light', description: 'Light background' },
        { value: 'dark', label: 'Dark', description: 'Dark background (recommended for 24/7 operation)' },
        { value: 'auto', label: 'Auto', description: 'Follow system preference' }
      ],
      isModified: false,
      requiresApproval: false,
      requiresRestart: false,
      auditLog: []
    },
    {
      key: 'display.map.clustering',
      category: ConfigCategories.DISPLAY,
      value: true,
      defaultValue: true,
      dataType: 'boolean',
      displayName: 'Enable Map Clustering',
      description: 'Group nearby markers on map',
      helpText: 'Improves performance with many devices',
      required: true,
      visible: true,
      readOnly: false,
      advanced: false,
      isModified: false,
      requiresApproval: false,
      requiresRestart: false,
      auditLog: []
    },
    
    // Performance
    {
      key: 'performance.virtualList.enabled',
      category: ConfigCategories.PERFORMANCE,
      value: true,
      defaultValue: true,
      dataType: 'boolean',
      displayName: 'Enable Virtual Lists',
      description: 'Use virtualization for long lists',
      helpText: 'Significantly improves performance with many items',
      required: true,
      visible: true,
      readOnly: false,
      advanced: true,
      isModified: false,
      requiresApproval: false,
      requiresRestart: false,
      auditLog: []
    },
    {
      key: 'performance.cache.ttl',
      category: ConfigCategories.PERFORMANCE,
      value: 60,
      defaultValue: 60,
      dataType: 'number',
      displayName: 'Cache TTL (Seconds)',
      description: 'How long to cache data locally',
      required: true,
      visible: true,
      readOnly: false,
      advanced: true,
      min: 10,
      max: 600,
      isModified: false,
      requiresApproval: false,
      requiresRestart: false,
      auditLog: []
    }
  ];
  
  return new Map(items.map(item => [item.key, item]));
}

/**
 * Configuration Panel Hook
 */
export function useConfigPanel(category?: string) {
  const items = useConfigStore(state => 
    category 
      ? state.getByCategory(category)
      : Array.from(state.items.values())
  );
  
  const modified = useConfigStore(state => state.getModified());
  const requiresRestart = useConfigStore(state => state.getRequiringRestart());
  const { setConfig, resetConfig } = useConfigStore();
  
  return {
    items,
    modified,
    requiresRestart,
    hasModifications: modified.length > 0,
    needsRestart: requiresRestart.length > 0,
    updateConfig: setConfig,
    resetConfig
  };
}

/**
 * Configuration value hook (typed)
 */
export function useConfigValue<T = any>(key: string, defaultValue?: T): T {
  const value = useConfigStore(state => state.getConfig<T>(key));
  return value ?? defaultValue as T;
}
