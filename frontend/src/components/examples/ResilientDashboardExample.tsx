/**
 * Example Dashboard Integration
 * 
 * Shows how to integrate all low-bandwidth/offline-resilient components
 * into a typical dashboard view
 */

import React, { useEffect, useState } from 'react';
import { startNetworkHealthMonitoring, useNetworkHealth } from '../utils/networkHealth';
import { startCacheCleanup, useCachedData } from '../utils/intelligentCache';
import { useComponentEnabled } from '../utils/adaptiveDataStrategy';
import { useActionConstraint } from '../utils/degradedModeConstraints';
import apiClient from '../utils/networkAwareAPI';

// Components
import { 
  ConnectivityIndicator, 
  NetworkStatusNavbarItem 
} from './connectivity/ConnectivityIndicators';
import { 
  DataSectionHeader,
  FreshnessBadge,
  ConfidenceIndicator,
  StaleDataWarning,
  useDataFreshness
} from './connectivity/DataFreshnessIndicators';
import { 
  LowBandwidthModePanel,
  RecoveryStatus 
} from './connectivity/LowBandwidthModePanel';

// Types
interface Incident {
  id: string;
  severity: 'critical' | 'major' | 'minor' | 'warning';
  location: string;
  description: string;
  detectedAt: number;
  status: 'active' | 'acknowledged' | 'resolved';
}

export const ResilientDashboard: React.FC = () => {
  // Initialize monitoring (only once)
  useEffect(() => {
    startNetworkHealthMonitoring();
    startCacheCleanup();
  }, []);
  
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0f172a' }}>
      {/* Navbar with network status */}
      <Navbar />
      
      {/* Banner notification (auto-shows when degraded/offline) */}
      <LowBandwidthModePanel variant="banner" />
      
      {/* Recovery notification (shows when reconnecting) */}
      <RecoveryStatus />
      
      {/* Main content */}
      <div style={{ padding: '20px', maxWidth: '1400px', margin: '0 auto' }}>
        <IncidentsPanel />
        <DevicesPanel />
        <MetricsPanel />
      </div>
    </div>
  );
};

/**
 * Navbar with network status indicator
 */
const Navbar: React.FC = () => {
  return (
    <nav style={{ 
      display: 'flex', 
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '12px 20px',
      backgroundColor: 'rgba(15, 23, 42, 0.9)',
      borderBottom: '1px solid rgba(148, 163, 184, 0.3)'
    }}>
      <h1 style={{ fontSize: '20px', fontWeight: 700, color: '#ffffff' }}>
        IoT Monitoring Dashboard
      </h1>
      
      <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
        <NetworkStatusNavbarItem />
      </div>
    </nav>
  );
};

/**
 * Incidents Panel - Critical data with full resilience
 */
const IncidentsPanel: React.FC = () => {
  // Fetch with cache fallback
  const { 
    data: incidents, 
    isLoading, 
    fromCache, 
    cacheItem, 
    refetch 
  } = useCachedData<Incident[]>(
    'incidents-list',
    () => apiClient.get('/api/incidents', {
      cacheKey: 'incidents-list',
      cacheCategory: 'incidents',
      useCacheFallback: true,
      priority: 'critical'
    }),
    {
      source: 'API',
      category: 'incidents',
      refetchInterval: 10,
      enabled: true
    }
  );
  
  // Get data freshness metadata
  const freshnessMetadata = useDataFreshness('incidents-list', !fromCache);
  
  // Check if acknowledge action is allowed
  const { currentState } = useNetworkHealth();
  
  return (
    <div style={{ marginBottom: '24px' }}>
      {/* Section header with freshness indicator */}
      {freshnessMetadata && (
        <DataSectionHeader
          title="Active Incidents"
          metadata={freshnessMetadata}
          itemCount={incidents?.length || 0}
          isRefreshing={isLoading}
          onRefresh={refetch}
        />
      )}
      
      {/* Stale data warning if needed */}
      {cacheItem && cacheItem.isStale && (
        <StaleDataWarning
          dataType="Incident"
          lastUpdate={cacheItem.timestamp}
          onRefresh={refetch}
          canRefresh={currentState !== 'offline'}
          style={{ marginBottom: '12px' }}
        />
      )}
      
      {/* Incidents list */}
      <div style={{ 
        backgroundColor: 'rgba(30, 41, 59, 0.5)',
        borderRadius: '0 0 8px 8px',
        padding: '16px'
      }}>
        {incidents?.map(incident => (
          <IncidentCard 
            key={incident.id} 
            incident={incident}
            fromCache={fromCache || false}
            cacheTimestamp={cacheItem?.timestamp}
          />
        ))}
        
        {!incidents || incidents.length === 0 && (
          <div style={{ 
            textAlign: 'center', 
            padding: '40px',
            color: '#94a3b8',
            fontSize: '14px'
          }}>
            No active incidents
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Individual Incident Card with action constraints
 */
interface IncidentCardProps {
  incident: Incident;
  fromCache: boolean;
  cacheTimestamp?: number;
}

const IncidentCard: React.FC<IncidentCardProps> = ({ 
  incident, 
  fromCache, 
  cacheTimestamp 
}) => {
  // Check action constraints
  const acknowledgeConstraint = useActionConstraint('acknowledge_incident');
  const resolveConstraint = useActionConstraint('resolve_incident');
  const addNoteConstraint = useActionConstraint('add_operator_note');
  
  const [showConfirmation, setShowConfirmation] = useState(false);
  
  const severityColors = {
    critical: '#dc2626',
    major: '#ea580c',
    minor: '#f59e0b',
    warning: '#eab308'
  };
  
  const handleAcknowledge = () => {
    if (acknowledgeConstraint.requiresConfirmation) {
      setShowConfirmation(true);
    } else if (acknowledgeConstraint.isAllowed) {
      // Perform acknowledge
      console.log('Acknowledging incident:', incident.id);
    }
  };
  
  return (
    <div style={{ 
      backgroundColor: 'rgba(15, 23, 42, 0.8)',
      border: `2px solid ${severityColors[incident.severity]}`,
      borderRadius: '8px',
      padding: '16px',
      marginBottom: '12px'
    }}>
      {/* Header with freshness badge */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <h3 style={{ 
              fontSize: '16px', 
              fontWeight: 700, 
              color: '#ffffff',
              margin: 0
            }}>
              {incident.location}
            </h3>
            
            <span style={{ 
              backgroundColor: severityColors[incident.severity],
              color: '#ffffff',
              padding: '4px 8px',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 600,
              textTransform: 'uppercase'
            }}>
              {incident.severity}
            </span>
          </div>
          
          <p style={{ 
            fontSize: '14px', 
            color: '#cbd5e1',
            margin: '8px 0 0 0'
          }}>
            {incident.description}
          </p>
        </div>
        
        {fromCache && cacheTimestamp && (
          <FreshnessBadge
            metadata={{
              timestamp: cacheTimestamp,
              source: 'Cache',
              category: 'incidents',
              confidence: 85,
              freshnessLevel: 'cached',
              isFromCache: true,
              networkStateAtFetch: 'degraded'
            }}
            variant="compact"
            showConfidence={true}
          />
        )}
      </div>
      
      {/* Actions */}
      <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
        <ActionButton
          label="Acknowledge"
          onClick={handleAcknowledge}
          disabled={!acknowledgeConstraint.isAllowed}
          disabledReason={acknowledgeConstraint.disabledReason}
          requiresConfirmation={acknowledgeConstraint.requiresConfirmation}
        />
        
        <ActionButton
          label="Resolve"
          onClick={() => console.log('Resolve')}
          disabled={!resolveConstraint.isAllowed}
          disabledReason={resolveConstraint.disabledReason}
        />
        
        <ActionButton
          label="Add Note"
          onClick={() => console.log('Add note')}
          disabled={!addNoteConstraint.isAllowed}
          disabledReason={addNoteConstraint.disabledReason}
          requiresConfirmation={addNoteConstraint.requiresConfirmation}
          style={{ marginLeft: 'auto' }}
        />
      </div>
      
      {/* Confirmation dialog for degraded mode */}
      {showConfirmation && acknowledgeConstraint.action && (
        <div style={{ 
          marginTop: '12px',
          padding: '12px',
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          border: '1px solid #f59e0b',
          borderRadius: '6px'
        }}>
          <p style={{ fontSize: '12px', color: '#f59e0b', margin: '0 0 8px 0' }}>
            {acknowledgeConstraint.action.degradedWarningMessage}
          </p>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => {
                setShowConfirmation(false);
                console.log('Confirmed acknowledge');
              }}
              style={{
                padding: '6px 12px',
                backgroundColor: '#f59e0b',
                color: '#ffffff',
                border: 'none',
                borderRadius: '4px',
                fontSize: '12px',
                cursor: 'pointer'
              }}
            >
              Proceed Anyway
            </button>
            <button
              onClick={() => setShowConfirmation(false)}
              style={{
                padding: '6px 12px',
                backgroundColor: 'transparent',
                color: '#f59e0b',
                border: '1px solid #f59e0b',
                borderRadius: '4px',
                fontSize: '12px',
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Reusable action button with constraint awareness
 */
interface ActionButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  disabledReason?: string | null;
  requiresConfirmation?: boolean;
  style?: React.CSSProperties;
}

const ActionButton: React.FC<ActionButtonProps> = ({
  label,
  onClick,
  disabled = false,
  disabledReason = null,
  requiresConfirmation = false,
  style = {}
}) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={disabledReason || undefined}
      style={{
        padding: '8px 16px',
        backgroundColor: disabled ? 'rgba(148, 163, 184, 0.2)' : '#3b82f6',
        color: disabled ? '#64748b' : '#ffffff',
        border: 'none',
        borderRadius: '6px',
        fontSize: '13px',
        fontWeight: 600,
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'all 0.2s',
        ...style
      }}
      onMouseEnter={(e) => {
        if (!disabled) {
          e.currentTarget.style.backgroundColor = '#2563eb';
        }
      }}
      onMouseLeave={(e) => {
        if (!disabled) {
          e.currentTarget.style.backgroundColor = '#3b82f6';
        }
      }}
    >
      {label}
      {requiresConfirmation && !disabled && ' ⚠'}
    </button>
  );
};

/**
 * Devices Panel - High priority data
 */
const DevicesPanel: React.FC = () => {
  const isEnabled = useComponentEnabled('devices');
  
  if (!isEnabled) {
    return (
      <div style={{ 
        padding: '20px',
        backgroundColor: 'rgba(30, 41, 59, 0.5)',
        borderRadius: '8px',
        marginBottom: '24px',
        textAlign: 'center',
        color: '#94a3b8'
      }}>
        <p style={{ margin: 0 }}>
          Device monitoring temporarily disabled to conserve bandwidth.
        </p>
        <p style={{ margin: '8px 0 0 0', fontSize: '13px', opacity: 0.8 }}>
          View cached device list or wait for improved connectivity.
        </p>
      </div>
    );
  }
  
  // Fetch devices with cache-first strategy
  const { data: devices, fromCache, cacheItem } = useCachedData(
    'devices-list',
    () => apiClient.get('/api/devices', {
      cacheKey: 'devices-list',
      cacheCategory: 'devices',
      cacheFirst: true,
      priority: 'high'
    }),
    {
      source: 'API',
      category: 'devices',
      refetchInterval: 30
    }
  );
  
  const freshnessMetadata = useDataFreshness('devices-list', !fromCache);
  
  return (
    <div style={{ marginBottom: '24px' }}>
      {freshnessMetadata && (
        <DataSectionHeader
          title="Device Status"
          metadata={freshnessMetadata}
          itemCount={devices?.length || 0}
        />
      )}
      
      {/* Device grid would go here */}
      <div style={{ 
        backgroundColor: 'rgba(30, 41, 59, 0.5)',
        borderRadius: '0 0 8px 8px',
        padding: '16px',
        color: '#cbd5e1'
      }}>
        {devices?.length || 0} devices monitored
        
        {fromCache && cacheItem && (
          <div style={{ marginTop: '8px' }}>
            <ConfidenceIndicator 
              confidence={cacheItem.confidence}
              showLabel={true}
              size="small"
            />
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Metrics Panel - Medium priority, disabled in degraded
 */
const MetricsPanel: React.FC = () => {
  const isEnabled = useComponentEnabled('metrics');
  
  if (!isEnabled) {
    return (
      <div style={{ 
        padding: '20px',
        backgroundColor: 'rgba(30, 41, 59, 0.5)',
        borderRadius: '8px',
        border: '1px solid rgba(148, 163, 184, 0.3)',
        textAlign: 'center',
        color: '#94a3b8'
      }}>
        <p style={{ margin: 0, fontSize: '14px' }}>
          📊 Historical metrics temporarily unavailable
        </p>
        <p style={{ margin: '8px 0 0 0', fontSize: '12px', opacity: 0.7 }}>
          Disabled to prioritize critical incident and device data during degraded connectivity.
        </p>
      </div>
    );
  }
  
  return (
    <div style={{ 
      padding: '20px',
      backgroundColor: 'rgba(30, 41, 59, 0.5)',
      borderRadius: '8px'
    }}>
      <h3 style={{ fontSize: '16px', color: '#ffffff', marginBottom: '16px' }}>
        Performance Metrics
      </h3>
      {/* Metrics charts would go here */}
    </div>
  );
};

export default ResilientDashboard;
