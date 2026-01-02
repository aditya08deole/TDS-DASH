/**
 * Data Aggregation and Filtering Layer
 * 
 * Single authoritative data source with role-based aggregation
 * Ensures consistency across all stakeholder views
 * Differences arise from framing, aggregation, and filtering—not separate pipelines
 * 
 * Design Principles:
 * - One data source, multiple perspectives
 * - Progressive disclosure based on role
 * - Public-safe defaults
 * - Consistent narrative across views
 */

import { StakeholderRole, ROLE_DEFINITIONS, useStakeholderStore } from './stakeholderRoles';

// Base data types (authoritative source)
export interface BaseIncident {
  id: string;
  severity: 'minor' | 'major' | 'critical';
  location: {
    id: string;
    name: string;
    coordinates?: { lat: number; lon: number };
    region: string;
  };
  description: string;
  detectedAt: number;
  status: 'active' | 'acknowledged' | 'resolved';
  affectedDevices: string[];
  operatorNotes?: string[];
  confidenceScore: number;
  publicAffecting: boolean;
  estimatedResolutionTime?: number;
}

export interface BaseDevice {
  id: string;
  name: string;
  type: string;
  location: {
    id: string;
    name: string;
    coordinates?: { lat: number; lon: number };
    region: string;
  };
  status: 'online' | 'offline' | 'degraded' | 'maintenance';
  lastSeen: number;
  metrics: {
    [key: string]: number;
  };
  maintenanceMode: boolean;
}

export interface BaseMetric {
  id: string;
  category: string;
  name: string;
  value: number;
  unit: string;
  timestamp: number;
  deviceId?: string;
  locationId?: string;
  confidenceScore: number;
}

// Aggregated types for different views
export interface AggregatedIncidentSummary {
  totalActive: number;
  bySeverity: {
    critical: number;
    major: number;
    minor: number;
  };
  byRegion: Record<string, number>;
  trend: 'increasing' | 'stable' | 'decreasing';
  publicAffecting: number;
  averageResolutionTimeHours?: number;
}

export interface AggregatedDeviceSummary {
  total: number;
  online: number;
  offline: number;
  degraded: number;
  maintenance: number;
  availabilityPercent: number;
  byRegion: Record<string, {
    total: number;
    online: number;
    availabilityPercent: number;
  }>;
}

export interface AggregatedMetricSummary {
  category: string;
  average: number;
  min: number;
  max: number;
  trend: 'up' | 'down' | 'stable';
  withinNormalRange: boolean;
  unit: string;
}

/**
 * Filter incidents based on stakeholder role
 */
export function filterIncidentsForRole(
  incidents: BaseIncident[],
  role: StakeholderRole
): BaseIncident[] {
  const roleDef = ROLE_DEFINITIONS[role];
  const filters = roleDef.dataFilters;
  
  return incidents.filter(incident => {
    // Severity filtering
    if (filters.minIncidentSeverity) {
      const severityOrder = { minor: 1, major: 2, critical: 3 };
      const minLevel = severityOrder[filters.minIncidentSeverity];
      const incidentLevel = severityOrder[incident.severity];
      
      if (incidentLevel < minLevel) {
        return false;
      }
    }
    
    // Status filtering
    if (!filters.showResolvedIncidents && incident.status === 'resolved') {
      return false;
    }
    
    // Public role: only public-affecting incidents
    if (role === 'public' && !incident.publicAffecting) {
      return false;
    }
    
    return true;
  });
}

/**
 * Aggregate incidents for summary views
 */
export function aggregateIncidents(
  incidents: BaseIncident[],
  role: StakeholderRole
): AggregatedIncidentSummary {
  const filtered = filterIncidentsForRole(incidents, role);
  const active = filtered.filter(i => i.status === 'active');
  
  const bySeverity = {
    critical: active.filter(i => i.severity === 'critical').length,
    major: active.filter(i => i.severity === 'major').length,
    minor: active.filter(i => i.severity === 'minor').length
  };
  
  const byRegion: Record<string, number> = {};
  active.forEach(incident => {
    const region = incident.location.region;
    byRegion[region] = (byRegion[region] || 0) + 1;
  });
  
  // Calculate trend (simple: based on detection time)
  const recentIncidents = active.filter(i => Date.now() - i.detectedAt < 3600000); // Last hour
  const olderIncidents = active.filter(i => Date.now() - i.detectedAt >= 3600000);
  
  let trend: 'increasing' | 'stable' | 'decreasing' = 'stable';
  if (recentIncidents.length > olderIncidents.length * 0.5) {
    trend = 'increasing';
  } else if (recentIncidents.length < olderIncidents.length * 0.3) {
    trend = 'decreasing';
  }
  
  const publicAffecting = active.filter(i => i.publicAffecting).length;
  
  // Calculate average resolution time for resolved incidents
  const resolved = filtered.filter(i => i.status === 'resolved' && i.estimatedResolutionTime);
  const avgResolutionTime = resolved.length > 0
    ? resolved.reduce((sum, i) => sum + (i.estimatedResolutionTime || 0), 0) / resolved.length
    : undefined;
  
  return {
    totalActive: active.length,
    bySeverity,
    byRegion,
    trend,
    publicAffecting,
    averageResolutionTimeHours: avgResolutionTime ? avgResolutionTime / 3600000 : undefined
  };
}

/**
 * Filter devices based on stakeholder role
 */
export function filterDevicesForRole(
  devices: BaseDevice[],
  role: StakeholderRole
): BaseDevice[] {
  const roleDef = ROLE_DEFINITIONS[role];
  const filters = roleDef.dataFilters;
  
  return devices.filter(device => {
    // Offline device filtering
    if (!filters.showOfflineDevices && device.status === 'offline') {
      return false;
    }
    
    // Maintenance mode filtering
    if (!filters.showMaintenanceMode && device.maintenanceMode) {
      return false;
    }
    
    return true;
  });
}

/**
 * Aggregate devices for summary views
 */
export function aggregateDevices(
  devices: BaseDevice[],
  role: StakeholderRole
): AggregatedDeviceSummary {
  const filtered = filterDevicesForRole(devices, role);
  
  const online = filtered.filter(d => d.status === 'online').length;
  const offline = filtered.filter(d => d.status === 'offline').length;
  const degraded = filtered.filter(d => d.status === 'degraded').length;
  const maintenance = filtered.filter(d => d.maintenanceMode).length;
  
  const availabilityPercent = filtered.length > 0
    ? (online / filtered.length) * 100
    : 0;
  
  // Aggregate by region
  const byRegion: Record<string, { total: number; online: number; availabilityPercent: number }> = {};
  
  filtered.forEach(device => {
    const region = device.location.region;
    
    if (!byRegion[region]) {
      byRegion[region] = { total: 0, online: 0, availabilityPercent: 0 };
    }
    
    byRegion[region].total++;
    if (device.status === 'online') {
      byRegion[region].online++;
    }
  });
  
  // Calculate regional availability
  Object.keys(byRegion).forEach(region => {
    const data = byRegion[region];
    data.availabilityPercent = (data.online / data.total) * 100;
  });
  
  return {
    total: filtered.length,
    online,
    offline,
    degraded,
    maintenance,
    availabilityPercent: Math.round(availabilityPercent * 10) / 10,
    byRegion
  };
}

/**
 * Aggregate metrics for summary views
 */
export function aggregateMetrics(
  metrics: BaseMetric[],
  category: string,
  role: StakeholderRole
): AggregatedMetricSummary {
  const categoryMetrics = metrics.filter(m => m.category === category);
  
  if (categoryMetrics.length === 0) {
    return {
      category,
      average: 0,
      min: 0,
      max: 0,
      trend: 'stable',
      withinNormalRange: true,
      unit: ''
    };
  }
  
  const values = categoryMetrics.map(m => m.value);
  const average = values.reduce((a, b) => a + b, 0) / values.length;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const unit = categoryMetrics[0].unit;
  
  // Calculate trend (last 30 minutes vs previous 30 minutes)
  const now = Date.now();
  const recent = categoryMetrics.filter(m => now - m.timestamp < 1800000);
  const older = categoryMetrics.filter(m => now - m.timestamp >= 1800000 && now - m.timestamp < 3600000);
  
  let trend: 'up' | 'down' | 'stable' = 'stable';
  if (recent.length > 0 && older.length > 0) {
    const recentAvg = recent.reduce((sum, m) => sum + m.value, 0) / recent.length;
    const olderAvg = older.reduce((sum, m) => sum + m.value, 0) / older.length;
    
    if (recentAvg > olderAvg * 1.1) {
      trend = 'up';
    } else if (recentAvg < olderAvg * 0.9) {
      trend = 'down';
    }
  }
  
  // Placeholder for "normal range" logic (would be category-specific in production)
  const withinNormalRange = average >= min * 0.8 && average <= max * 1.2;
  
  return {
    category,
    average: Math.round(average * 100) / 100,
    min: Math.round(min * 100) / 100,
    max: Math.round(max * 100) / 100,
    trend,
    withinNormalRange,
    unit
  };
}

/**
 * Remove sensitive data for public view
 */
export function sanitizeForPublic<T extends { id?: string; confidenceScore?: number }>(
  item: T
): Partial<T> {
  const sanitized = { ...item };
  
  // Remove internal identifiers
  if ('id' in sanitized && typeof sanitized.id === 'string') {
    delete sanitized.id;
  }
  
  // Remove confidence scores
  if ('confidenceScore' in sanitized) {
    delete sanitized.confidenceScore;
  }
  
  // Remove precise coordinates (keep region)
  if ('location' in sanitized && sanitized.location && typeof sanitized.location === 'object') {
    const location = sanitized.location as any;
    if ('coordinates' in location) {
      delete location.coordinates;
    }
    if ('id' in location) {
      delete location.id;
    }
  }
  
  // Remove operator notes
  if ('operatorNotes' in sanitized) {
    delete sanitized.operatorNotes;
  }
  
  // Remove affected device IDs
  if ('affectedDevices' in sanitized) {
    delete sanitized.affectedDevices;
  }
  
  return sanitized;
}

/**
 * Transform incident for specific role
 */
export function transformIncidentForRole(
  incident: BaseIncident,
  role: StakeholderRole
): Partial<BaseIncident> {
  const roleDef = ROLE_DEFINITIONS[role];
  
  // Start with full incident
  let transformed: Partial<BaseIncident> = { ...incident };
  
  // Apply role-specific transformations
  if (!roleDef.capabilities.viewDeviceIdentifiers) {
    delete transformed.affectedDevices;
  }
  
  if (!roleDef.capabilities.viewOperatorNotes) {
    delete transformed.operatorNotes;
  }
  
  if (!roleDef.capabilities.viewConfidenceScores) {
    delete transformed.confidenceScore;
  }
  
  if (!roleDef.dataFilters.showPreciseLocations && transformed.location) {
    transformed.location = {
      ...transformed.location,
      coordinates: undefined,
      id: ''
    };
  }
  
  // Public role: additional sanitization
  if (role === 'public') {
    transformed = sanitizeForPublic(transformed);
  }
  
  return transformed;
}

/**
 * Get system health status for role
 */
export interface SystemHealthStatus {
  overall: 'healthy' | 'degraded' | 'impaired' | 'critical';
  incidents: {
    active: number;
    critical: number;
  };
  devices: {
    total: number;
    availabilityPercent: number;
  };
  confidence: number;
  lastUpdate: number;
}

export function getSystemHealthForRole(
  incidents: BaseIncident[],
  devices: BaseDevice[],
  role: StakeholderRole
): SystemHealthStatus {
  const incidentSummary = aggregateIncidents(incidents, role);
  const deviceSummary = aggregateDevices(devices, role);
  
  // Determine overall status
  let overall: SystemHealthStatus['overall'] = 'healthy';
  
  if (incidentSummary.bySeverity.critical > 0 || deviceSummary.availabilityPercent < 80) {
    overall = 'critical';
  } else if (incidentSummary.bySeverity.major > 0 || deviceSummary.availabilityPercent < 95) {
    overall = 'degraded';
  } else if (incidentSummary.totalActive > 0 || deviceSummary.availabilityPercent < 99) {
    overall = 'impaired';
  }
  
  // Confidence based on data freshness (simplified)
  const confidence = 95; // Would calculate from actual data timestamps
  
  return {
    overall,
    incidents: {
      active: incidentSummary.totalActive,
      critical: incidentSummary.bySeverity.critical
    },
    devices: {
      total: deviceSummary.total,
      availabilityPercent: deviceSummary.availabilityPercent
    },
    confidence: role === 'public' ? 100 : confidence, // Public always sees 100%
    lastUpdate: Date.now()
  };
}

/**
 * Custom hooks for role-based data
 */
export function useFilteredIncidents(incidents: BaseIncident[]) {
  const role = useStakeholderStore(state => state.currentRole);
  return filterIncidentsForRole(incidents, role);
}

export function useAggregatedIncidents(incidents: BaseIncident[]) {
  const role = useStakeholderStore(state => state.currentRole);
  const roleDef = ROLE_DEFINITIONS[role];
  
  if (roleDef.dataFilters.aggregateIncidents) {
    return aggregateIncidents(incidents, role);
  }
  
  return null; // Return individual incidents for operator/admin
}

export function useSystemHealth(incidents: BaseIncident[], devices: BaseDevice[]) {
  const role = useStakeholderStore(state => state.currentRole);
  return getSystemHealthForRole(incidents, devices, role);
}
