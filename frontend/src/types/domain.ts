/**
 * Domain-Agnostic Entity Architecture
 * 
 * Designed for long-term scalability across multiple domains:
 * - Water quality (current)
 * - Gas distribution (future)
 * - Electricity grid (future)
 * - Air quality (future)
 * - Environmental monitoring (future)
 * 
 * Core principle: Device types are configurable entities, not hard-coded assumptions.
 */

/**
 * Base entity that all domain objects extend
 */
export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  version: number;
  
  // Multi-tenant support
  tenantId: string;
  organizationId: string;
}

/**
 * Domain: Represents an operational domain (water, gas, electricity, etc.)
 */
export interface Domain extends BaseEntity {
  name: string;
  code: string; // 'water', 'gas', 'electricity', 'air-quality'
  displayName: string;
  description: string;
  icon: string;
  color: string;
  
  // Regulatory framework
  regulatoryBodies: string[];
  complianceStandards: string[];
  
  // Units of measurement
  defaultUnits: Record<string, string>;
  
  // Active/inactive
  enabled: boolean;
  
  // Configuration
  config: DomainConfiguration;
}

export interface DomainConfiguration {
  // Data retention
  dataRetentionDays: number;
  
  // Real-time settings
  defaultRefreshInterval: number;
  maxRefreshInterval: number;
  
  // Alert settings
  enableAlerts: boolean;
  defaultSeverityLevels: string[];
  
  // Visualization
  defaultChartTypes: string[];
  defaultMapStyle: string;
}

/**
 * Metric Type: Defines what can be measured (pH, pressure, voltage, etc.)
 */
export interface MetricType extends BaseEntity {
  domainId: string;
  name: string;
  code: string; // 'ph', 'pressure', 'voltage', 'pm25'
  displayName: string;
  description: string;
  
  // Measurement details
  unit: string;
  unitSymbol: string;
  dataType: 'numeric' | 'boolean' | 'categorical' | 'text';
  precision: number;
  
  // Physical limits
  physicalMin?: number;
  physicalMax?: number;
  
  // Normal operating range
  normalMin?: number;
  normalMax?: number;
  
  // Visualization
  chartType: 'line' | 'bar' | 'gauge' | 'status';
  colorScale?: ColorScale;
  
  // Metadata
  category: string;
  tags: string[];
  
  // Regulatory
  regulated: boolean;
  regulatoryStandard?: string;
}

export interface ColorScale {
  type: 'linear' | 'threshold' | 'categorical';
  ranges: ColorScaleRange[];
}

export interface ColorScaleRange {
  min?: number;
  max?: number;
  value?: string;
  color: string;
  label: string;
  severity?: 'normal' | 'warning' | 'critical' | 'emergency';
}

/**
 * Device Type: Template for a category of devices (pH sensor, pressure monitor, etc.)
 */
export interface DeviceType extends BaseEntity {
  domainId: string;
  name: string;
  code: string;
  manufacturer?: string;
  model?: string;
  
  // Capabilities
  supportedMetrics: string[]; // MetricType codes
  communicationProtocol: string[];
  
  // Physical characteristics
  installationType: 'fixed' | 'mobile' | 'portable';
  powerSource: 'mains' | 'battery' | 'solar' | 'hybrid';
  
  // Maintenance
  maintenanceInterval: number; // days
  expectedLifespan: number; // days
  calibrationRequired: boolean;
  calibrationInterval?: number; // days
  
  // Configuration schema
  configSchema: Record<string, any>; // JSON Schema
  
  // UI rendering
  icon: string;
  defaultVisualization: string;
}

/**
 * Location: Physical location hierarchy (region > city > facility > zone > point)
 */
export interface Location extends BaseEntity {
  name: string;
  code: string;
  type: LocationType;
  
  // Hierarchy
  parentLocationId?: string;
  pathToRoot: string[]; // IDs from root to this location
  level: number;
  
  // Geographic
  coordinates?: [number, number]; // [lon, lat]
  address?: Address;
  timezone: string;
  
  // Operational
  operationalStatus: 'active' | 'maintenance' | 'inactive' | 'decommissioned';
  criticality: 'low' | 'medium' | 'high' | 'critical';
  
  // Population served (for impact calculations)
  populationServed?: number;
  
  // Metadata
  description?: string;
  tags: string[];
  
  // Multi-domain support
  domains: string[]; // Domain codes this location supports
}

export type LocationType = 
  | 'region'           // State, province
  | 'city'             // City, municipality
  | 'facility'         // Treatment plant, substation
  | 'building'         // Control room, office
  | 'zone'             // Sector, district
  | 'site'             // Specific installation point
  | 'point';           // Exact measurement point

export interface Address {
  street?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country: string;
}

/**
 * Device: Actual deployed device instance
 */
export interface Device extends BaseEntity {
  name: string;
  deviceTypeId: string;
  locationId: string;
  
  // Identification
  serialNumber?: string;
  hardwareVersion?: string;
  firmwareVersion?: string;
  
  // Status
  status: DeviceStatus;
  lastSeen?: Date;
  lastMaintenance?: Date;
  nextMaintenance?: Date;
  
  // Configuration
  config: Record<string, any>;
  
  // Metrics this device reports
  activeMetrics: string[]; // MetricType codes
  
  // Communication
  communicationProtocol: string;
  connectionString?: string;
  
  // Metadata
  description?: string;
  tags: string[];
  notes?: string;
}

export type DeviceStatus = 
  | 'online'
  | 'offline'
  | 'degraded'
  | 'maintenance'
  | 'error'
  | 'decommissioned';

/**
 * Metric Value: Actual measurement reading
 */
export interface MetricValue {
  deviceId: string;
  metricTypeId: string;
  timestamp: Date;
  
  // Value (type depends on metricType.dataType)
  value: number | boolean | string;
  
  // Quality
  quality: DataQuality;
  confidence: number; // 0-100
  
  // Processing
  isProcessed: boolean;
  processingSteps?: string[];
  
  // Context
  context?: Record<string, any>;
}

export type DataQuality = 
  | 'good'
  | 'uncertain'
  | 'estimated'
  | 'bad'
  | 'missing';

/**
 * Threshold: Configurable alert threshold
 */
export interface Threshold extends BaseEntity {
  name: string;
  metricTypeId: string;
  
  // Scope
  scope: ThresholdScope;
  scopeEntityIds: string[]; // Device IDs, Location IDs, or empty for global
  
  // Condition
  condition: ThresholdCondition;
  
  // Alert
  severity: 'low' | 'medium' | 'high' | 'critical' | 'emergency';
  alertMessage: string;
  
  // Timing
  evaluationInterval: number; // seconds
  minDuration?: number; // seconds - must persist this long
  cooldownPeriod?: number; // seconds - don't re-alert
  
  // Schedule
  activeSchedule?: Schedule;
  
  // Actions
  notificationChannels: string[];
  escalationPolicy?: string;
  
  // State
  enabled: boolean;
}

export type ThresholdScope = 
  | 'global'      // All devices of this metric type
  | 'location'    // All devices in location(s)
  | 'device';     // Specific device(s)

export interface ThresholdCondition {
  operator: 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'neq' | 'between' | 'outside';
  value: number | number[];
  
  // Advanced
  aggregation?: 'avg' | 'min' | 'max' | 'sum' | 'count';
  aggregationWindow?: number; // seconds
}

export interface Schedule {
  timezone: string;
  rules: ScheduleRule[];
}

export interface ScheduleRule {
  daysOfWeek: number[]; // 0-6, Sunday = 0
  startTime: string; // HH:MM
  endTime: string; // HH:MM
}

/**
 * User Role: Multi-tenant aware role system
 */
export interface UserRole extends BaseEntity {
  name: string;
  code: string;
  
  // Hierarchy
  level: number; // 1 = lowest, 10 = highest
  inheritsFrom?: string[]; // Role IDs
  
  // Permissions
  permissions: Permission[];
  
  // Scope
  scopeType: 'global' | 'organization' | 'location' | 'domain';
  scopeEntityIds?: string[];
  
  // Metadata
  description: string;
  isSystemRole: boolean; // Cannot be deleted
}

export interface Permission {
  resource: string; // 'devices', 'locations', 'alerts', 'config'
  actions: PermissionAction[];
  conditions?: PermissionCondition[];
}

export type PermissionAction = 
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'acknowledge'
  | 'override'
  | 'export'
  | 'configure';

export interface PermissionCondition {
  field: string;
  operator: 'eq' | 'neq' | 'in' | 'nin';
  value: any;
}

/**
 * Organization: Multi-tenant entity
 */
export interface Organization extends BaseEntity {
  name: string;
  code: string;
  
  // Hierarchy (for multi-organization support)
  parentOrganizationId?: string;
  
  // Branding
  branding: OrganizationBranding;
  
  // Subscription/limits
  subscription: Subscription;
  
  // Domains this org operates in
  enabledDomains: string[]; // Domain codes
  
  // Contact
  primaryContact?: ContactInfo;
  
  // Status
  status: 'active' | 'suspended' | 'trial' | 'inactive';
}

export interface OrganizationBranding {
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  customCSS?: string;
}

export interface Subscription {
  plan: string;
  maxDevices: number;
  maxLocations: number;
  maxUsers: number;
  dataRetentionDays: number;
  features: string[];
  expiresAt?: Date;
}

export interface ContactInfo {
  name: string;
  email: string;
  phone?: string;
}

/**
 * Extension: Plugin architecture for future capabilities
 */
export interface Extension extends BaseEntity {
  name: string;
  code: string;
  version: string;
  
  // Type
  type: ExtensionType;
  
  // Entry point
  entryPoint: string; // URL or module path
  
  // Dependencies
  dependencies: ExtensionDependency[];
  
  // Metadata
  author: string;
  description: string;
  documentation?: string;
  
  // Compatibility
  minPlatformVersion: string;
  maxPlatformVersion?: string;
  
  // Configuration
  configSchema?: Record<string, any>;
  defaultConfig?: Record<string, any>;
  
  // Status
  enabled: boolean;
  verifiedBy?: string; // Platform verification
}

export type ExtensionType = 
  | 'visualization'    // Custom chart types
  | 'metric-type'      // New metric definitions
  | 'device-type'      // New device types
  | 'integration'      // External system integration
  | 'alert-handler'    // Custom alert processing
  | 'analytics'        // Advanced analytics
  | 'report'           // Custom reports
  | 'theme';           // UI themes

export interface ExtensionDependency {
  extensionCode: string;
  minVersion: string;
  maxVersion?: string;
}
