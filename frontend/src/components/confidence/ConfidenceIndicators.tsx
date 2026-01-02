/**
 * Data Confidence Indicators
 * 
 * Visual components that communicate data trustworthiness.
 * Restrained, professional cues that do not overwhelm the interface.
 */

import React from 'react';
import { 
  CheckCircle, Clock, WifiOff, AlertTriangle, HelpCircle, XCircle,
  Shield, ShieldAlert, ShieldOff, Activity, TrendingDown
} from 'lucide-react';
import { 
  DataConfidenceAssessment, 
  DataConfidenceState,
  SensorHealthStatus,
  DetectedAnomaly 
} from '../../types/dataConfidence';

/**
 * Main confidence badge - shows current data trust state
 */
export const ConfidenceBadge: React.FC<{
  assessment: DataConfidenceAssessment;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}> = ({ assessment, size = 'md', showLabel = true }) => {
  const Icon = getConfidenceIcon(assessment.icon);
  
  const sizes = {
    sm: { icon: 12, padding: '2px 6px', font: '10px' },
    md: { icon: 14, padding: '4px 8px', font: '11px' },
    lg: { icon: 16, padding: '6px 12px', font: '12px' }
  };
  
  const s = sizes[size];
  
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: s.padding,
        backgroundColor: `${assessment.color}15`,
        border: `1px solid ${assessment.color}40`,
        borderRadius: '4px',
        transition: 'all 0.2s ease'
      }}
      title={assessment.description}
    >
      <Icon size={s.icon} color={assessment.color} />
      {showLabel && (
        <span style={{
          fontSize: s.font,
          fontWeight: 600,
          color: assessment.color,
          whiteSpace: 'nowrap'
        }}>
          {assessment.label}
        </span>
      )}
    </div>
  );
};

/**
 * Confidence level meter - visual representation of trust percentage
 */
export const ConfidenceMeter: React.FC<{
  level: number;
  showPercentage?: boolean;
  width?: number;
}> = ({ level, showPercentage = true, width = 80 }) => {
  const getColor = () => {
    if (level >= 80) return '#10b981';
    if (level >= 50) return '#f59e0b';
    if (level >= 25) return '#ef4444';
    return '#6b7280';
  };
  
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <div style={{
        width: `${width}px`,
        height: '6px',
        backgroundColor: 'var(--border-light)',
        borderRadius: '3px',
        overflow: 'hidden'
      }}>
        <div style={{
          width: `${level}%`,
          height: '100%',
          backgroundColor: getColor(),
          borderRadius: '3px',
          transition: 'width 0.3s ease, background-color 0.3s ease'
        }} />
      </div>
      {showPercentage && (
        <span style={{
          fontSize: '11px',
          fontWeight: 600,
          color: getColor(),
          minWidth: '32px'
        }}>
          {level}%
        </span>
      )}
    </div>
  );
};

/**
 * Sensor health indicator with shield icon
 */
export const SensorHealthBadge: React.FC<{
  status: SensorHealthStatus;
  showLabel?: boolean;
}> = ({ status, showLabel = true }) => {
  const config = {
    healthy: { icon: Shield, color: '#10b981', label: 'Healthy' },
    degraded: { icon: ShieldAlert, color: '#f59e0b', label: 'Degraded' },
    unreliable: { icon: ShieldAlert, color: '#ef4444', label: 'Unreliable' },
    faulty: { icon: ShieldOff, color: '#6b7280', label: 'Faulty' }
  };
  
  const { icon: Icon, color, label } = config[status];
  
  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '4px',
      padding: '3px 8px',
      backgroundColor: `${color}15`,
      border: `1px solid ${color}40`,
      borderRadius: '4px'
    }}>
      <Icon size={14} color={color} />
      {showLabel && (
        <span style={{ fontSize: '11px', fontWeight: 600, color }}>
          {label}
        </span>
      )}
    </div>
  );
};

/**
 * Anomaly alert component - shows detected issues
 */
export const AnomalyAlert: React.FC<{
  anomalies: DetectedAnomaly[];
  compact?: boolean;
}> = ({ anomalies, compact = false }) => {
  if (anomalies.length === 0) return null;
  
  const highSeverity = anomalies.filter(a => a.severity === 'high' || a.severity === 'critical');
  const hasHighSeverity = highSeverity.length > 0;
  
  if (compact) {
    return (
      <div style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '2px 6px',
        backgroundColor: hasHighSeverity ? '#fef2f2' : '#fffbeb',
        border: `1px solid ${hasHighSeverity ? '#fecaca' : '#fde68a'}`,
        borderRadius: '4px'
      }}>
        <AlertTriangle size={12} color={hasHighSeverity ? '#dc2626' : '#d97706'} />
        <span style={{
          fontSize: '10px',
          fontWeight: 600,
          color: hasHighSeverity ? '#dc2626' : '#d97706'
        }}>
          {anomalies.length} issue{anomalies.length > 1 ? 's' : ''}
        </span>
      </div>
    );
  }
  
  return (
    <div style={{
      padding: '12px',
      backgroundColor: hasHighSeverity ? '#fef2f2' : '#fffbeb',
      border: `1px solid ${hasHighSeverity ? '#fecaca' : '#fde68a'}`,
      borderRadius: '8px'
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        marginBottom: '8px'
      }}>
        <AlertTriangle size={16} color={hasHighSeverity ? '#dc2626' : '#d97706'} />
        <span style={{
          fontSize: '12px',
          fontWeight: 700,
          color: hasHighSeverity ? '#dc2626' : '#d97706'
        }}>
          Data Quality Issues Detected
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {anomalies.map((anomaly, i) => (
          <div key={i} style={{
            fontSize: '11px',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '6px'
          }}>
            <span style={{
              padding: '1px 4px',
              backgroundColor: getSeverityColor(anomaly.severity),
              color: 'white',
              borderRadius: '2px',
              fontSize: '9px',
              fontWeight: 700,
              textTransform: 'uppercase'
            }}>
              {anomaly.severity}
            </span>
            <span>{anomaly.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Last known value display - shows historical value when offline
 */
export const LastKnownValue: React.FC<{
  value: number | undefined;
  unit?: string;
  timestamp: Date | undefined;
  label?: string;
}> = ({ value, unit = '', timestamp, label = 'Last Known' }) => {
  if (value === undefined) {
    return (
      <div style={{
        padding: '16px',
        backgroundColor: 'var(--surface-elevated)',
        border: '1px dashed var(--border-light)',
        borderRadius: '8px',
        textAlign: 'center'
      }}>
        <XCircle size={24} color="var(--text-tertiary)" style={{ marginBottom: '8px' }} />
        <div style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>
          No data available
        </div>
      </div>
    );
  }
  
  const ageMinutes = timestamp ? Math.floor((Date.now() - timestamp.getTime()) / 60000) : 0;
  const isStale = ageMinutes > 60;
  
  return (
    <div style={{
      padding: '12px 16px',
      backgroundColor: 'var(--surface-elevated)',
      border: `1px solid ${isStale ? '#f59e0b' : 'var(--border-light)'}`,
      borderRadius: '8px',
      position: 'relative'
    }}>
      {/* Historical data indicator */}
      <div style={{
        position: 'absolute',
        top: '-8px',
        left: '12px',
        padding: '2px 8px',
        backgroundColor: '#6b7280',
        color: 'white',
        fontSize: '9px',
        fontWeight: 700,
        borderRadius: '4px',
        textTransform: 'uppercase'
      }}>
        {label}
      </div>
      
      <div style={{
        display: 'flex',
        alignItems: 'baseline',
        gap: '4px',
        marginTop: '4px'
      }}>
        <span style={{
          fontSize: '24px',
          fontWeight: 700,
          color: 'var(--text-secondary)',
          opacity: 0.7
        }}>
          {value.toFixed(1)}
        </span>
        <span style={{
          fontSize: '14px',
          color: 'var(--text-tertiary)'
        }}>
          {unit}
        </span>
      </div>
      
      {timestamp && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
          marginTop: '4px'
        }}>
          <Clock size={11} color="var(--text-tertiary)" />
          <span style={{
            fontSize: '10px',
            color: isStale ? '#f59e0b' : 'var(--text-tertiary)'
          }}>
            {formatTimestampAge(timestamp)}
          </span>
        </div>
      )}
    </div>
  );
};

/**
 * Frozen chart indicator - overlay for charts with missing data
 */
export const FrozenChartOverlay: React.FC<{
  lastDataTime: Date;
  reason?: string;
}> = ({ lastDataTime, reason = 'Data stream interrupted' }) => {
  return (
    <div style={{
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(107, 114, 128, 0.1)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      backdropFilter: 'blur(1px)',
      borderRadius: '8px',
      zIndex: 10
    }}>
      <div style={{
        padding: '16px 24px',
        backgroundColor: 'var(--surface-elevated)',
        border: '1px solid var(--border-light)',
        borderRadius: '8px',
        textAlign: 'center',
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          marginBottom: '8px'
        }}>
          <Activity size={18} color="#6b7280" />
          <span style={{
            fontSize: '13px',
            fontWeight: 700,
            color: 'var(--text-primary)'
          }}>
            Chart Frozen
          </span>
        </div>
        <div style={{
          fontSize: '11px',
          color: 'var(--text-secondary)',
          marginBottom: '4px'
        }}>
          {reason}
        </div>
        <div style={{
          fontSize: '10px',
          color: 'var(--text-tertiary)'
        }}>
          Last data: {formatTimestampAge(lastDataTime)}
        </div>
      </div>
    </div>
  );
};

/**
 * Inline confidence indicator - minimal version for tables/lists
 */
export const InlineConfidenceIndicator: React.FC<{
  state: DataConfidenceState;
  level: number;
}> = ({ state, level }) => {
  const color = level >= 80 ? '#10b981' : level >= 50 ? '#f59e0b' : '#ef4444';
  const Icon = getConfidenceIcon(
    state === 'live-verified' ? 'check-verified' :
    state === 'offline' ? 'x-circle' :
    state === 'suspect' ? 'alert-triangle' : 'clock'
  );
  
  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '3px'
    }} title={`${state} (${level}%)`}>
      <Icon size={10} color={color} />
      <span style={{
        fontSize: '9px',
        fontWeight: 600,
        color
      }}>
        {level}%
      </span>
    </div>
  );
};

// Helper functions
function getConfidenceIcon(iconName: string) {
  const icons: Record<string, React.FC<{ size?: number; color?: string }>> = {
    'check-verified': CheckCircle,
    'clock': Clock,
    'wifi-off': WifiOff,
    'alert-triangle': AlertTriangle,
    'help-circle': HelpCircle,
    'x-circle': XCircle
  };
  return icons[iconName] || HelpCircle;
}

function getSeverityColor(severity: string): string {
  switch (severity) {
    case 'critical': return '#7f1d1d';
    case 'high': return '#dc2626';
    case 'medium': return '#d97706';
    case 'low': return '#6b7280';
    default: return '#6b7280';
  }
}

function formatTimestampAge(timestamp: Date): string {
  const minutes = Math.floor((Date.now() - timestamp.getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
