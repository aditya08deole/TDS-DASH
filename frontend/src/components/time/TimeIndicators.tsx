import React from 'react';
import { Clock, TrendingUp, TrendingDown, Minus, AlertTriangle } from 'lucide-react';
import { assessDataFreshness, formatRelativeTime } from '../../utils/timeIntelligence';

interface DataFreshnessIndicatorProps {
  timestamp: Date | string;
  inline?: boolean;
  showIcon?: boolean;
}

/**
 * Data Freshness Indicator
 * Shows age and staleness of data points
 */

export const DataFreshnessIndicator: React.FC<DataFreshnessIndicatorProps> = ({
  timestamp,
  inline = false,
  showIcon = true
}) => {
  const freshness = assessDataFreshness(timestamp);
  
  if (inline) {
    return (
      <span style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        fontSize: '11px',
        fontWeight: 600,
        color: freshness.color
      }}>
        {showIcon && <Clock size={12} />}
        {formatRelativeTime(timestamp)}
      </span>
    );
  }
  
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
      padding: '4px 8px',
      backgroundColor: freshness.isStale ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
      border: `1px solid ${freshness.color}`,
      borderRadius: '4px'
    }}>
      {showIcon && <Clock size={12} color={freshness.color} />}
      <span style={{
        fontSize: '11px',
        fontWeight: 600,
        color: freshness.color
      }}>
        {freshness.label}
      </span>
    </div>
  );
};

interface TrendIndicatorProps {
  trend: 'improving' | 'worsening' | 'stable';
  label?: string;
}

/**
 * Trend Direction Indicator
 * Shows whether condition is improving, worsening, or stable
 */

export const TrendIndicator: React.FC<TrendIndicatorProps> = ({ trend, label }) => {
  const config = {
    improving: {
      icon: TrendingDown,
      color: '#10b981',
      label: 'Improving'
    },
    worsening: {
      icon: TrendingUp,
      color: '#dc2626',
      label: 'Worsening'
    },
    stable: {
      icon: Minus,
      color: '#6b7280',
      label: 'Stable'
    }
  };
  
  const { icon: Icon, color, label: defaultLabel } = config[trend];
  
  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '4px',
      padding: '4px 8px',
      backgroundColor: `${color}20`,
      border: `1px solid ${color}`,
      borderRadius: '4px'
    }}>
      <Icon size={14} color={color} />
      <span style={{
        fontSize: '11px',
        fontWeight: 700,
        color,
        textTransform: 'uppercase',
        letterSpacing: '0.3px'
      }}>
        {label || defaultLabel}
      </span>
    </div>
  );
};

interface DurationBadgeProps {
  startTime: Date | string;
  showLabel?: boolean;
}

/**
 * Duration Badge
 * Shows how long an incident or condition has been active
 */

export const DurationBadge: React.FC<DurationBadgeProps> = ({ startTime, showLabel = true }) => {
  const start = typeof startTime === 'string' ? new Date(startTime) : startTime;
  const now = new Date();
  const diffMs = now.getTime() - start.getTime();
  const minutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(minutes / 60);
  
  let color = '#3b82f6';
  if (minutes > 120) color = '#dc2626';
  else if (minutes > 60) color = '#f59e0b';
  
  const formatDuration = () => {
    if (minutes < 60) return `${minutes}m`;
    const remainingMins = minutes % 60;
    return remainingMins > 0 ? `${hours}h ${remainingMins}m` : `${hours}h`;
  };
  
  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      padding: '4px 8px',
      backgroundColor: `${color}20`,
      border: `1px solid ${color}`,
      borderRadius: '4px'
    }}>
      <Clock size={12} color={color} />
      <span style={{
        fontSize: '11px',
        fontWeight: 700,
        color
      }}>
        {showLabel && 'Active '}{formatDuration()}
      </span>
    </div>
  );
};

interface StaleDataWarningProps {
  lastUpdate: Date | string;
  expectedIntervalMinutes: number;
}

/**
 * Stale Data Warning
 * Prominent warning when data stops updating
 */

export const StaleDataWarning: React.FC<StaleDataWarningProps> = ({
  lastUpdate,
  expectedIntervalMinutes
}) => {
  const freshness = assessDataFreshness(lastUpdate, {
    recent: expectedIntervalMinutes,
    stale: expectedIntervalMinutes * 2,
    critical: expectedIntervalMinutes * 4
  });
  
  if (!freshness.isStale) return null;
  
  return (
    <div style={{
      padding: '12px 16px',
      backgroundColor: 'rgba(245, 158, 11, 0.1)',
      border: `2px solid ${freshness.color}`,
      borderRadius: '8px',
      display: 'flex',
      alignItems: 'flex-start',
      gap: '10px'
    }}>
      <AlertTriangle size={18} color={freshness.color} style={{ flexShrink: 0, marginTop: '2px' }} />
      <div>
        <div style={{
          fontSize: '13px',
          fontWeight: 700,
          color: freshness.color,
          marginBottom: '4px'
        }}>
          Data Update Delayed
        </div>
        <div style={{
          fontSize: '12px',
          color: 'var(--text-secondary)',
          lineHeight: '1.5'
        }}>
          Last received {formatRelativeTime(lastUpdate)}. Expected update interval: {expectedIntervalMinutes} minute{expectedIntervalMinutes !== 1 ? 's' : ''}.
        </div>
      </div>
    </div>
  );
};

/**
 * Data Freshness Indicator - Shows staleness status
 */
export const DataFreshnessIndicator: React.FC<{ 
  timestamp: Date | string | number;
  thresholds?: { fresh: number; recent: number; stale: number; critical: number };
}> = ({ timestamp, thresholds }) => {
  const freshness = assessDataFreshness(timestamp, thresholds);
  
  const getColor = () => {
    switch (freshness.staleness) {
      case 'fresh': return '#10b981';
      case 'recent': return '#3b82f6';
      case 'stale': return '#f59e0b';
      case 'critical': return '#dc2626';
      default: return '#6b7280';
    }
  };
  
  return (
    <div style={{
      display: 'inline-flex',
      alignItems: 'center',
      padding: '4px 8px',
      backgroundColor: `${getColor()}20`,
      border: `1px solid ${getColor()}`,
      borderRadius: '4px'
    }}>
      <span style={{
        fontSize: '11px',
        fontWeight: 700,
        color: getColor()
      }}>
        {freshness.label}
      </span>
    </div>
  );
};
