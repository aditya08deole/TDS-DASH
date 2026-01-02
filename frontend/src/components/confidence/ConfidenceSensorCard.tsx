/**
 * Confidence-Aware Sensor Card
 * 
 * Displays sensor data with integrated confidence indicators,
 * anomaly alerts, and last-known-value fallback for offline sensors.
 */

import React from 'react';
import { Activity, AlertTriangle, WifiOff, Info } from 'lucide-react';
import { 
  ConfidenceBadge, 
  ConfidenceMeter, 
  AnomalyAlert,
  LastKnownValue,
  SensorHealthBadge 
} from './ConfidenceIndicators';
import { ProvenanceTooltip, DataProvenanceView } from './DataProvenanceView';
import { useSensorConfidence } from '../../store/useConfidenceStore';
import { DataProvenance } from '../../types/dataConfidence';

interface ConfidenceSensorCardProps {
  sensorId: string;
  name: string;
  value: number | null;
  unit: string;
  lastUpdate: Date | null;
  provenance?: DataProvenance;
  showProvenance?: boolean;
  onClick?: () => void;
}

export const ConfidenceSensorCard: React.FC<ConfidenceSensorCardProps> = ({
  sensorId,
  name,
  value,
  unit,
  lastUpdate,
  provenance,
  showProvenance = false,
  onClick
}) => {
  const { confidence, reliability, lastKnownGood } = useSensorConfidence(sensorId);
  
  const isOffline = confidence?.state === 'offline' || value === null;
  const hasAnomalies = (confidence?.anomalies.length ?? 0) > 0;
  const isSuspect = confidence?.state === 'suspect';
  
  // Determine border color based on state
  const getBorderColor = () => {
    if (isOffline) return '#6b7280';
    if (isSuspect) return '#ef4444';
    if (hasAnomalies) return '#f59e0b';
    if (confidence && confidence.level < 50) return '#f59e0b';
    return 'var(--border-light)';
  };
  
  return (
    <div
      onClick={onClick}
      style={{
        padding: '16px',
        backgroundColor: isOffline ? 'var(--surface)' : 'var(--surface-elevated)',
        border: `1px solid ${getBorderColor()}`,
        borderRadius: '12px',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.2s ease',
        opacity: isOffline ? 0.8 : 1,
        position: 'relative'
      }}
    >
      {/* Header with confidence badge */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '12px'
      }}>
        <div>
          <div style={{
            fontSize: '13px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            marginBottom: '4px'
          }}>
            {name}
          </div>
          {reliability && (
            <SensorHealthBadge status={reliability.healthStatus} showLabel={false} />
          )}
        </div>
        
        {confidence && (
          <ConfidenceBadge assessment={confidence} size="sm" />
        )}
      </div>
      
      {/* Value display - show last known if offline */}
      {isOffline ? (
        <LastKnownValue
          value={lastKnownGood?.value}
          unit={unit}
          timestamp={lastKnownGood?.timestamp}
        />
      ) : (
        <div style={{ marginBottom: '12px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'baseline',
            gap: '4px'
          }}>
            <span style={{
              fontSize: '32px',
              fontWeight: 700,
              color: isSuspect ? 'var(--text-secondary)' : 'var(--text-primary)',
              textDecoration: isSuspect ? 'line-through' : 'none',
              fontVariantNumeric: 'tabular-nums'
            }}>
              {value?.toFixed(1)}
            </span>
            <span style={{
              fontSize: '16px',
              color: 'var(--text-tertiary)'
            }}>
              {unit}
            </span>
          </div>
          
          {/* Suspect value warning */}
          {isSuspect && lastKnownGood && (
            <div style={{
              marginTop: '8px',
              padding: '8px',
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '6px',
              fontSize: '11px',
              color: '#b91c1c'
            }}>
              <div style={{ fontWeight: 600, marginBottom: '2px' }}>
                ⚠️ Value appears unreliable
              </div>
              <div>
                Last verified: {lastKnownGood.value.toFixed(1)}{unit} at{' '}
                {lastKnownGood.timestamp.toLocaleTimeString()}
              </div>
            </div>
          )}
        </div>
      )}
      
      {/* Confidence meter */}
      {confidence && !isOffline && (
        <div style={{ marginBottom: '12px' }}>
          <div style={{
            fontSize: '10px',
            color: 'var(--text-tertiary)',
            marginBottom: '4px',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            Data Confidence
          </div>
          <ConfidenceMeter level={confidence.level} width={120} />
        </div>
      )}
      
      {/* Anomaly alerts */}
      {hasAnomalies && confidence && (
        <AnomalyAlert anomalies={confidence.anomalies} compact />
      )}
      
      {/* Last update time */}
      {lastUpdate && !isOffline && (
        <div style={{
          marginTop: '12px',
          paddingTop: '12px',
          borderTop: '1px solid var(--border-light)',
          fontSize: '10px',
          color: 'var(--text-tertiary)',
          display: 'flex',
          alignItems: 'center',
          gap: '4px'
        }}>
          <Activity size={10} />
          Updated {formatTimeAgo(lastUpdate)}
          {provenance && (
            <ProvenanceTooltip provenance={provenance}>
              <Info size={10} style={{ marginLeft: '4px', cursor: 'help' }} />
            </ProvenanceTooltip>
          )}
        </div>
      )}
      
      {/* Expandable provenance view for admins */}
      {showProvenance && provenance && (
        <div style={{ marginTop: '12px' }}>
          <DataProvenanceView provenance={provenance} />
        </div>
      )}
    </div>
  );
};

/**
 * System Health Banner - shows overall data reliability status
 */
export const SystemHealthBanner: React.FC = () => {
  const { health, lowConfidenceCount, offlineCount, anomalyCount, details } = 
    useSensorConfidence('system')?.reliability 
      ? { health: 'healthy' as const, lowConfidenceCount: 0, offlineCount: 0, anomalyCount: 0, details: '' }
      : { health: 'healthy' as const, lowConfidenceCount: 0, offlineCount: 0, anomalyCount: 0, details: 'System healthy' };
  
  if (health === 'healthy' && anomalyCount === 0) return null;
  
  const config = {
    healthy: { bg: '#f0fdf4', border: '#bbf7d0', color: '#166534' },
    degraded: { bg: '#fffbeb', border: '#fde68a', color: '#92400e' },
    critical: { bg: '#fef2f2', border: '#fecaca', color: '#991b1b' }
  };
  
  const c = config[health];
  
  return (
    <div style={{
      padding: '12px 16px',
      backgroundColor: c.bg,
      border: `1px solid ${c.border}`,
      borderRadius: '8px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: '16px'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {health === 'critical' ? (
          <WifiOff size={18} color={c.color} />
        ) : (
          <AlertTriangle size={18} color={c.color} />
        )}
        <div>
          <div style={{ fontSize: '13px', fontWeight: 600, color: c.color }}>
            {health === 'critical' ? 'System Reliability Critical' : 'Data Quality Degraded'}
          </div>
          <div style={{ fontSize: '11px', color: c.color, opacity: 0.8 }}>
            {details}
          </div>
        </div>
      </div>
      
      <div style={{ display: 'flex', gap: '16px', fontSize: '11px', color: c.color }}>
        {offlineCount > 0 && <span>{offlineCount} offline</span>}
        {lowConfidenceCount > 0 && <span>{lowConfidenceCount} low confidence</span>}
        {anomalyCount > 0 && <span>{anomalyCount} anomalies</span>}
      </div>
    </div>
  );
};

function formatTimeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
