/**
 * Stakeholder Dashboard
 * 
 * Unified dashboard component that adapts content based on current stakeholder role
 * Single component with role-aware rendering eliminates code duplication
 */

import React, { useEffect, useMemo } from 'react';
import { useStakeholderStore, useCurrentRole, useRoleDefinition } from '../../utils/stakeholderRoles';
import { useFilteredIncidents, useAggregatedIncidents, useSystemHealth } from '../../utils/dataAggregation';
import { describeSystemHealth, getSectionTitle, formatTimeAgo, formatAvailability } from '../../utils/languageAdaptation';
import { BaseIncident, BaseDevice, BaseMetric } from '../../utils/dataAggregation';

interface StakeholderDashboardProps {
  incidents: BaseIncident[];
  devices: BaseDevice[];
  metrics: BaseMetric[];
}

export const StakeholderDashboard: React.FC<StakeholderDashboardProps> = ({
  incidents,
  devices,
  metrics
}) => {
  const role = useCurrentRole();
  const roleDef = useRoleDefinition();
  const systemHealth = useSystemHealth(incidents, devices);
  const healthDescription = describeSystemHealth(systemHealth, role);
  
  // Get filtered/aggregated data based on role
  const filteredIncidents = useFilteredIncidents(incidents);
  const aggregatedIncidents = useAggregatedIncidents(incidents);
  
  // Set up auto-refresh based on role
  useEffect(() => {
    const refreshInterval = roleDef.presentation.dataRefreshSeconds * 1000;
    console.log(`[Dashboard] Auto-refresh every ${roleDef.presentation.dataRefreshSeconds}s for ${role}`);
    
    // In production, this would trigger data refresh
    // For now, just logging
    const timer = setInterval(() => {
      console.log(`[Dashboard] Refresh triggered for ${role}`);
    }, refreshInterval);
    
    return () => clearInterval(timer);
  }, [role, roleDef.presentation.dataRefreshSeconds]);
  
  return (
    <div className={`stakeholder-dashboard ${role}-view`}>
      {/* Header with role indicator */}
      <DashboardHeader role={role} />
      
      {/* System Health Summary */}
      <SystemHealthCard 
        health={systemHealth}
        description={healthDescription}
        role={role}
      />
      
      {/* Main Content - Role Adaptive */}
      <div className="dashboard-content">
        {/* Incidents Section */}
        {roleDef.capabilities.viewDetailedIncidents && (
          <IncidentsSection
            incidents={filteredIncidents}
            aggregated={aggregatedIncidents}
            role={role}
            useAggregation={roleDef.dataFilters.aggregateIncidents}
          />
        )}
        
        {/* Devices Section */}
        {roleDef.capabilities.viewSystemHealth && (
          <DevicesSection
            devices={devices}
            role={role}
            showDetails={roleDef.dataFilters.showDeviceDetails}
          />
        )}
        
        {/* Metrics Section */}
        {(roleDef.dataFilters.showRawMetrics || roleDef.dataFilters.showDerivedMetrics) && (
          <MetricsSection
            metrics={metrics}
            role={role}
            showRaw={roleDef.dataFilters.showRawMetrics}
          />
        )}
      </div>
      
      {/* Footer with last update */}
      <DashboardFooter 
        lastUpdate={systemHealth.lastUpdate}
        confidence={systemHealth.confidence}
        role={role}
      />
    </div>
  );
};

/**
 * Dashboard Header with role indicator
 */
const DashboardHeader: React.FC<{ role: string }> = ({ role }) => {
  const roleDef = useRoleDefinition();
  
  return (
    <div className="dashboard-header">
      <h1>{getSectionTitle('status', roleDef.presentation.languageTone)}</h1>
      <div className="role-badge" data-role={role}>
        {role === 'operator' && '🎛️ Operator View'}
        {role === 'administrator' && '⚙️ Administrator View'}
        {role === 'decision_maker' && '📊 Decision Maker View'}
        {role === 'public' && '🌐 Public View'}
      </div>
    </div>
  );
};

/**
 * System Health Card
 */
const SystemHealthCard: React.FC<{
  health: ReturnType<typeof useSystemHealth>;
  description: ReturnType<typeof describeSystemHealth>;
  role: string;
}> = ({ health, description, role }) => {
  const roleDef = useRoleDefinition();
  
  return (
    <div className={`health-card status-${health.overall}`}>
      <div className="health-summary">
        <h2>{description.summary}</h2>
        {description.details.map((detail, idx) => (
          <p key={idx} className="health-detail">{detail}</p>
        ))}
      </div>
      
      {/* Show detailed metrics for technical roles */}
      {roleDef.capabilities.seeTechnicalDetails && (
        <div className="health-metrics">
          <div className="metric">
            <span className="label">Active Incidents:</span>
            <span className="value">{health.incidents.active}</span>
          </div>
          <div className="metric">
            <span className="label">Critical Incidents:</span>
            <span className="value critical">{health.incidents.critical}</span>
          </div>
          <div className="metric">
            <span className="label">System Availability:</span>
            <span className="value">{formatAvailability(health.devices.availabilityPercent, roleDef.presentation.languageTone)}</span>
          </div>
          {roleDef.capabilities.viewConfidenceScores && (
            <div className="metric">
              <span className="label">Data Confidence:</span>
              <span className="value">{health.confidence}%</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/**
 * Incidents Section - shows individual or aggregated
 */
const IncidentsSection: React.FC<{
  incidents: BaseIncident[];
  aggregated: ReturnType<typeof useAggregatedIncidents>;
  role: string;
  useAggregation: boolean;
}> = ({ incidents, aggregated, role, useAggregation }) => {
  const roleDef = useRoleDefinition();
  const sectionTitle = getSectionTitle('incidents', roleDef.presentation.languageTone);
  
  if (useAggregation && aggregated) {
    // Show aggregated view
    return (
      <section className="incidents-section aggregated">
        <h3>{sectionTitle}</h3>
        <div className="incident-summary">
          <div className="summary-stat">
            <span className="stat-value">{aggregated.totalActive}</span>
            <span className="stat-label">Active Issues</span>
          </div>
          <div className="summary-breakdown">
            <div className="severity-count critical">
              <span className="count">{aggregated.bySeverity.critical}</span>
              <span className="label">Critical</span>
            </div>
            <div className="severity-count major">
              <span className="count">{aggregated.bySeverity.major}</span>
              <span className="label">Major</span>
            </div>
            <div className="severity-count minor">
              <span className="count">{aggregated.bySeverity.minor}</span>
              <span className="label">Minor</span>
            </div>
          </div>
          <div className="trend-indicator" data-trend={aggregated.trend}>
            {aggregated.trend === 'increasing' && '📈 Increasing'}
            {aggregated.trend === 'stable' && '➡️ Stable'}
            {aggregated.trend === 'decreasing' && '📉 Decreasing'}
          </div>
        </div>
      </section>
    );
  }
  
  // Show individual incidents
  return (
    <section className="incidents-section detailed">
      <h3>{sectionTitle}</h3>
      {incidents.length === 0 ? (
        <p className="no-incidents">No active incidents</p>
      ) : (
        <div className="incident-list">
          {incidents.map((incident) => (
            <IncidentCard 
              key={incident.id}
              incident={incident}
              role={role}
            />
          ))}
        </div>
      )}
    </section>
  );
};

/**
 * Individual Incident Card
 */
const IncidentCard: React.FC<{
  incident: BaseIncident;
  role: string;
}> = ({ incident, role }) => {
  const roleDef = useRoleDefinition();
  
  return (
    <div className={`incident-card severity-${incident.severity} status-${incident.status}`}>
      <div className="incident-header">
        <span className="severity-badge">{incident.severity.toUpperCase()}</span>
        <span className="time">{formatTimeAgo(incident.detectedAt, roleDef.presentation.languageTone)}</span>
      </div>
      
      <div className="incident-body">
        <p className="description">{incident.description}</p>
        
        {roleDef.capabilities.viewDeviceIdentifiers && incident.affectedDevices && (
          <p className="affected-devices">
            Affected devices: {incident.affectedDevices.join(', ')}
          </p>
        )}
        
        {incident.location && (
          <p className="location">
            Location: {incident.location.name}
            {roleDef.dataFilters.showPreciseLocations && incident.location.coordinates && (
              <span className="coordinates">
                {' '}({incident.location.coordinates.lat.toFixed(4)}, {incident.location.coordinates.lon.toFixed(4)})
              </span>
            )}
          </p>
        )}
        
        {roleDef.capabilities.viewConfidenceScores && incident.confidenceScore !== undefined && (
          <p className="confidence">Confidence: {incident.confidenceScore}%</p>
        )}
        
        {roleDef.capabilities.viewOperatorNotes && incident.operatorNotes && incident.operatorNotes.length > 0 && (
          <div className="operator-notes">
            <strong>Operator Notes:</strong>
            <ul>
              {incident.operatorNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      
      {roleDef.capabilities.acknowledgeIncidents && incident.status === 'active' && (
        <div className="incident-actions">
          <button className="acknowledge-btn">Acknowledge</button>
        </div>
      )}
    </div>
  );
};

/**
 * Devices Section
 */
const DevicesSection: React.FC<{
  devices: BaseDevice[];
  role: string;
  showDetails: boolean;
}> = ({ devices, role, showDetails }) => {
  const roleDef = useRoleDefinition();
  const sectionTitle = getSectionTitle('devices', roleDef.presentation.languageTone);
  
  const deviceCounts = useMemo(() => ({
    total: devices.length,
    online: devices.filter(d => d.status === 'online').length,
    offline: devices.filter(d => d.status === 'offline').length,
    degraded: devices.filter(d => d.status === 'degraded').length,
    maintenance: devices.filter(d => d.status === 'maintenance').length
  }), [devices]);
  
  const availability = deviceCounts.total > 0 
    ? (deviceCounts.online / deviceCounts.total) * 100 
    : 0;
  
  return (
    <section className="devices-section">
      <h3>{sectionTitle}</h3>
      
      <div className="device-summary">
        <div className="availability-indicator">
          <span className="availability-value">
            {formatAvailability(availability, roleDef.presentation.languageTone)}
          </span>
          <span className="availability-label">Available</span>
        </div>
        
        <div className="device-counts">
          <div className="count-item online">
            <span className="count">{deviceCounts.online}</span>
            <span className="label">Online</span>
          </div>
          {roleDef.dataFilters.showOfflineDevices && (
            <div className="count-item offline">
              <span className="count">{deviceCounts.offline}</span>
              <span className="label">Offline</span>
            </div>
          )}
          <div className="count-item degraded">
            <span className="count">{deviceCounts.degraded}</span>
            <span className="label">Degraded</span>
          </div>
          {roleDef.dataFilters.showMaintenanceMode && (
            <div className="count-item maintenance">
              <span className="count">{deviceCounts.maintenance}</span>
              <span className="label">Maintenance</span>
            </div>
          )}
        </div>
      </div>
      
      {showDetails && (
        <div className="device-list">
          {devices.slice(0, 10).map((device) => (
            <DeviceCard key={device.id} device={device} role={role} />
          ))}
        </div>
      )}
    </section>
  );
};

/**
 * Individual Device Card
 */
const DeviceCard: React.FC<{
  device: BaseDevice;
  role: string;
}> = ({ device, role }) => {
  const roleDef = useRoleDefinition();
  
  return (
    <div className={`device-card status-${device.status}`}>
      <div className="device-header">
        {roleDef.capabilities.viewDeviceIdentifiers && (
          <span className="device-id">{device.id}</span>
        )}
        <span className="device-name">{device.name}</span>
        <span className={`status-badge status-${device.status}`}>
          {device.status}
        </span>
      </div>
      
      {device.location && (
        <p className="device-location">Location: {device.location.name}</p>
      )}
      
      <p className="last-seen">
        Last seen: {formatTimeAgo(device.lastSeen, roleDef.presentation.languageTone)}
      </p>
    </div>
  );
};

/**
 * Metrics Section
 */
const MetricsSection: React.FC<{
  metrics: BaseMetric[];
  role: string;
  showRaw: boolean;
}> = ({ metrics, role, showRaw }) => {
  const roleDef = useRoleDefinition();
  const sectionTitle = getSectionTitle('metrics', roleDef.presentation.languageTone);
  
  // Group metrics by category
  const metricsByCategory = useMemo(() => {
    const grouped: Record<string, BaseMetric[]> = {};
    metrics.forEach(metric => {
      if (!grouped[metric.category]) {
        grouped[metric.category] = [];
      }
      grouped[metric.category].push(metric);
    });
    return grouped;
  }, [metrics]);
  
  return (
    <section className="metrics-section">
      <h3>{sectionTitle}</h3>
      
      <div className="metrics-grid">
        {Object.entries(metricsByCategory).map(([category, categoryMetrics]) => (
          <div key={category} className="metric-category">
            <h4>{category}</h4>
            <div className="metric-items">
              {categoryMetrics.slice(0, 5).map((metric) => (
                <MetricCard 
                  key={metric.id}
                  metric={metric}
                  role={role}
                  showRaw={showRaw}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

/**
 * Individual Metric Card
 */
const MetricCard: React.FC<{
  metric: BaseMetric;
  role: string;
  showRaw: boolean;
}> = ({ metric, role, showRaw }) => {
  const roleDef = useRoleDefinition();
  
  return (
    <div className="metric-card">
      <span className="metric-name">{metric.name}</span>
      <span className="metric-value">
        {showRaw ? metric.value.toFixed(2) : Math.round(metric.value)} {metric.unit}
      </span>
      {roleDef.capabilities.viewConfidenceScores && metric.confidenceScore !== undefined && (
        <span className="metric-confidence">±{100 - metric.confidenceScore}%</span>
      )}
    </div>
  );
};

/**
 * Dashboard Footer with metadata
 */
const DashboardFooter: React.FC<{
  lastUpdate: number;
  confidence: number;
  role: string;
}> = ({ lastUpdate, confidence, role }) => {
  const roleDef = useRoleDefinition();
  
  return (
    <div className="dashboard-footer">
      <span className="last-update">
        Updated {formatTimeAgo(lastUpdate, roleDef.presentation.languageTone)}
      </span>
      {roleDef.capabilities.viewConfidenceScores && (
        <span className="data-confidence">
          Data confidence: {confidence}%
        </span>
      )}
      <span className="refresh-rate">
        Refreshes every {roleDef.presentation.dataRefreshSeconds}s
      </span>
    </div>
  );
};

export default StakeholderDashboard;
