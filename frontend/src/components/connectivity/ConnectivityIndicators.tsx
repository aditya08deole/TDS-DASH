/**
 * Connectivity State Indicators
 * 
 * Clear, calm, professional communication of network status
 * Visible but not alarming
 * States: Online (healthy), Degraded (slow), Offline (no connectivity)
 * 
 * Design Principles:
 * - Never silently fail
 * - Always show what's live vs cached
 * - Clear timestamps on all data
 * - Calm language, no panic
 */

import React, { useEffect, useState } from 'react';
import { useNetworkHealth, NetworkState } from '../utils/networkHealth';
import { useActiveAdaptations } from '../utils/adaptiveDataStrategy';

interface ConnectivityIndicatorProps {
  variant?: 'compact' | 'detailed' | 'banner';
  showAdaptations?: boolean;
  className?: string;
}

export const ConnectivityIndicator: React.FC<ConnectivityIndicatorProps> = ({
  variant = 'compact',
  showAdaptations = true,
  className = ''
}) => {
  const { currentState, metrics, healthScore, lastStateChange } = useNetworkHealth();
  const adaptations = useActiveAdaptations();
  
  const [timeSinceChange, setTimeSinceChange] = useState('');
  
  useEffect(() => {
    const updateTime = () => {
      const seconds = Math.floor((Date.now() - lastStateChange) / 1000);
      
      if (seconds < 60) {
        setTimeSinceChange(`${seconds}s ago`);
      } else if (seconds < 3600) {
        const minutes = Math.floor(seconds / 60);
        setTimeSinceChange(`${minutes}m ago`);
      } else {
        const hours = Math.floor(seconds / 3600);
        setTimeSinceChange(`${hours}h ago`);
      }
    };
    
    updateTime();
    const interval = setInterval(updateTime, 1000);
    
    return () => clearInterval(interval);
  }, [lastStateChange]);
  
  const getStateConfig = () => {
    switch (currentState) {
      case 'online':
        return {
          label: 'Online',
          icon: '●',
          color: '#22c55e',
          bgColor: 'rgba(34, 197, 94, 0.1)',
          description: 'Connection healthy',
          detail: `All systems operational. Average latency: ${Math.round(metrics.averageLatencyMs)}ms`
        };
      
      case 'degraded':
        return {
          label: 'Degraded',
          icon: '◐',
          color: '#f59e0b',
          bgColor: 'rgba(245, 158, 11, 0.1)',
          description: 'Slow or intermittent connection',
          detail: `Operating in reduced-bandwidth mode. Latency: ${Math.round(metrics.averageLatencyMs)}ms. Some features limited.`
        };
      
      case 'offline':
        return {
          label: 'Offline',
          icon: '○',
          color: '#6b7280',
          bgColor: 'rgba(107, 114, 128, 0.1)',
          description: 'No live connection',
          detail: 'Displaying cached data only. Last successful connection: ' + timeSinceChange
        };
      
      default:
        return {
          label: 'Unknown',
          icon: '?',
          color: '#9ca3af',
          bgColor: 'rgba(156, 163, 175, 0.1)',
          description: 'Status unknown',
          detail: 'Connection status unavailable'
        };
    }
  };
  
  const config = getStateConfig();
  
  if (variant === 'compact') {
    return (
      <div
        className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${className}`}
        style={{
          backgroundColor: config.bgColor,
          border: `1px solid ${config.color}`,
          color: config.color
        }}
      >
        <span style={{ fontSize: '12px' }}>{config.icon}</span>
        <span style={{ fontSize: '13px', fontWeight: 600 }}>{config.label}</span>
        {currentState === 'degraded' && (
          <span style={{ fontSize: '11px', opacity: 0.7 }}>
            ({Math.round(metrics.averageLatencyMs)}ms)
          </span>
        )}
      </div>
    );
  }
  
  if (variant === 'banner') {
    if (currentState === 'online') {
      return null; // No banner when online
    }
    
    return (
      <div
        className={`w-full px-4 py-3 ${className}`}
        style={{
          backgroundColor: config.bgColor,
          borderLeft: `4px solid ${config.color}`,
          borderBottom: `1px solid ${config.color}`
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ fontSize: '20px', color: config.color }}>{config.icon}</span>
          
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
              <span style={{ fontSize: '14px', fontWeight: 700, color: config.color }}>
                {config.label}
              </span>
              <span style={{ fontSize: '12px', color: config.color, opacity: 0.7 }}>
                {config.description}
              </span>
            </div>
            
            <p style={{ fontSize: '13px', color: config.color, opacity: 0.8, margin: 0 }}>
              {config.detail}
            </p>
            
            {showAdaptations && adaptations.length > 0 && (
              <ul style={{ 
                fontSize: '12px', 
                color: config.color, 
                opacity: 0.7,
                marginTop: '8px',
                marginBottom: 0,
                paddingLeft: '20px'
              }}>
                {adaptations.map((adaptation, idx) => (
                  <li key={idx}>{adaptation}</li>
                ))}
              </ul>
            )}
          </div>
          
          {/* Health Score */}
          <div style={{ textAlign: 'center', minWidth: '60px' }}>
            <div style={{ 
              fontSize: '20px', 
              fontWeight: 700, 
              color: config.color,
              lineHeight: 1
            }}>
              {healthScore}
            </div>
            <div style={{ fontSize: '10px', color: config.color, opacity: 0.6, marginTop: '2px' }}>
              HEALTH
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  // Detailed variant
  return (
    <div
      className={`p-4 rounded-lg ${className}`}
      style={{
        backgroundColor: config.bgColor,
        border: `2px solid ${config.color}`
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
        <span style={{ fontSize: '24px', color: config.color }}>{config.icon}</span>
        <div style={{ flex: 1 }}>
          <h3 style={{ 
            fontSize: '16px', 
            fontWeight: 700, 
            color: config.color,
            margin: 0,
            marginBottom: '4px'
          }}>
            Connection: {config.label}
          </h3>
          <p style={{ fontSize: '13px', color: config.color, opacity: 0.8, margin: 0 }}>
            {config.description}
          </p>
        </div>
        
        <div style={{ 
          width: '60px', 
          height: '60px', 
          borderRadius: '50%',
          backgroundColor: config.color,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column'
        }}>
          <span style={{ fontSize: '18px', fontWeight: 700, color: '#ffffff', lineHeight: 1 }}>
            {healthScore}
          </span>
          <span style={{ fontSize: '9px', color: '#ffffff', opacity: 0.8 }}>
            SCORE
          </span>
        </div>
      </div>
      
      <div style={{ 
        fontSize: '12px', 
        color: config.color,
        backgroundColor: 'rgba(0,0,0,0.1)',
        padding: '8px',
        borderRadius: '6px',
        marginBottom: '12px'
      }}>
        {config.detail}
      </div>
      
      {/* Metrics */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(3, 1fr)', 
        gap: '8px',
        marginBottom: showAdaptations && adaptations.length > 0 ? '12px' : 0
      }}>
        <MetricItem
          label="Latency"
          value={`${Math.round(metrics.averageLatencyMs)}ms`}
          color={config.color}
        />
        <MetricItem
          label="Failures"
          value={metrics.consecutiveFailures.toString()}
          color={config.color}
        />
        <MetricItem
          label="Last Success"
          value={timeSinceChange}
          color={config.color}
        />
      </div>
      
      {showAdaptations && adaptations.length > 0 && (
        <div style={{ 
          borderTop: `1px solid ${config.color}`,
          paddingTop: '12px'
        }}>
          <h4 style={{ 
            fontSize: '12px', 
            fontWeight: 600, 
            color: config.color,
            marginBottom: '8px',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            Active Adaptations
          </h4>
          <ul style={{ 
            fontSize: '11px', 
            color: config.color,
            opacity: 0.8,
            margin: 0,
            paddingLeft: '16px'
          }}>
            {adaptations.map((adaptation, idx) => (
              <li key={idx} style={{ marginBottom: '4px' }}>{adaptation}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

interface MetricItemProps {
  label: string;
  value: string;
  color: string;
}

const MetricItem: React.FC<MetricItemProps> = ({ label, value, color }) => (
  <div style={{ textAlign: 'center' }}>
    <div style={{ fontSize: '14px', fontWeight: 700, color, lineHeight: 1 }}>
      {value}
    </div>
    <div style={{ fontSize: '10px', color, opacity: 0.6, marginTop: '2px' }}>
      {label}
    </div>
  </div>
);

/**
 * Data Freshness Badge
 * Shows whether data is live, cached, or stale
 */
interface DataFreshnessBadgeProps {
  isLive: boolean;
  lastUpdate: number;
  dataSource: string;
  className?: string;
}

export const DataFreshnessBadge: React.FC<DataFreshnessBadgeProps> = ({
  isLive,
  lastUpdate,
  dataSource,
  className = ''
}) => {
  const [ageText, setAgeText] = useState('');
  
  useEffect(() => {
    const updateAge = () => {
      const seconds = Math.floor((Date.now() - lastUpdate) / 1000);
      
      if (seconds < 60) {
        setAgeText('Just now');
      } else if (seconds < 3600) {
        const minutes = Math.floor(seconds / 60);
        setAgeText(`${minutes}m ago`);
      } else if (seconds < 86400) {
        const hours = Math.floor(seconds / 3600);
        setAgeText(`${hours}h ago`);
      } else {
        const days = Math.floor(seconds / 86400);
        setAgeText(`${days}d ago`);
      }
    };
    
    updateAge();
    const interval = setInterval(updateAge, 10000); // Update every 10s
    
    return () => clearInterval(interval);
  }, [lastUpdate]);
  
  const getConfig = () => {
    if (isLive) {
      return {
        label: 'LIVE',
        icon: '●',
        color: '#22c55e',
        bgColor: 'rgba(34, 197, 94, 0.15)'
      };
    }
    
    const ageSeconds = (Date.now() - lastUpdate) / 1000;
    
    if (ageSeconds < 300) { // < 5 minutes
      return {
        label: 'RECENT',
        icon: '◐',
        color: '#3b82f6',
        bgColor: 'rgba(59, 130, 246, 0.15)'
      };
    }
    
    if (ageSeconds < 3600) { // < 1 hour
      return {
        label: 'CACHED',
        icon: '◑',
        color: '#f59e0b',
        bgColor: 'rgba(245, 158, 11, 0.15)'
      };
    }
    
    return {
      label: 'STALE',
      icon: '○',
      color: '#ef4444',
      bgColor: 'rgba(239, 68, 68, 0.15)'
    };
  };
  
  const config = getConfig();
  
  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded ${className}`}
      style={{
        backgroundColor: config.bgColor,
        border: `1px solid ${config.color}`,
        fontSize: '11px',
        fontWeight: 600
      }}
      title={`${dataSource} • Last updated: ${new Date(lastUpdate).toLocaleString()}`}
    >
      <span style={{ color: config.color, fontSize: '8px' }}>{config.icon}</span>
      <span style={{ color: config.color }}>{config.label}</span>
      <span style={{ color: config.color, opacity: 0.7 }}>·</span>
      <span style={{ color: config.color, opacity: 0.7 }}>{ageText}</span>
    </div>
  );
};

/**
 * Network State History Panel
 * Shows recent transitions for debugging
 */
import { useNetworkStateHistory } from '../utils/networkHealth';

export const NetworkStateHistoryPanel: React.FC = () => {
  const history = useNetworkStateHistory();
  
  if (history.length === 0) {
    return null;
  }
  
  return (
    <div style={{ 
      backgroundColor: 'rgba(15, 23, 42, 0.8)',
      border: '1px solid rgba(148, 163, 184, 0.3)',
      borderRadius: '8px',
      padding: '12px'
    }}>
      <h4 style={{ 
        fontSize: '12px',
        fontWeight: 600,
        color: '#94a3b8',
        marginBottom: '8px',
        textTransform: 'uppercase',
        letterSpacing: '0.5px'
      }}>
        Network State History
      </h4>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {history.slice(-5).reverse().map((transition) => (
          <div
            key={transition.transitionId}
            style={{
              fontSize: '11px',
              color: '#cbd5e1',
              padding: '6px 8px',
              backgroundColor: 'rgba(30, 41, 59, 0.5)',
              borderRadius: '4px',
              borderLeft: `3px solid ${
                transition.toState === 'online' ? '#22c55e' :
                transition.toState === 'degraded' ? '#f59e0b' : '#6b7280'
              }`
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span style={{ fontWeight: 600 }}>
                {transition.fromState} → {transition.toState}
              </span>
              <span style={{ opacity: 0.6 }}>
                {new Date(transition.timestamp).toLocaleTimeString()}
              </span>
            </div>
            <div style={{ opacity: 0.7 }}>
              {transition.reason}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
