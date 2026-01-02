import React, { useState, useEffect } from 'react';
import { Clock, Filter, AlertTriangle, CheckCircle, TrendingUp } from 'lucide-react';
import { Alert } from '../../types/incident';

interface AlertHistoryProps {
  alerts: Alert[];
  maxDisplay?: number;
}

/**
 * Alert History Component
 * Shows consolidated alert timeline with suppression indicators
 */

const AlertHistory: React.FC<AlertHistoryProps> = ({ alerts, maxDisplay = 20 }) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'suppressed'>('all');
  const [displayCount, setDisplayCount] = useState(maxDisplay);
  
  const filteredAlerts = alerts.filter(alert => {
    if (filter === 'active') return !alert.suppressed;
    if (filter === 'suppressed') return alert.suppressed;
    return true;
  });
  
  const displayedAlerts = filteredAlerts.slice(0, displayCount);
  
  const getSeverityColor = (severity: Alert['severity']) => {
    switch (severity) {
      case 'emergency':
        return '#dc2626';
      case 'critical':
        return '#ea580c';
      case 'warning':
        return '#f59e0b';
      case 'informational':
        return '#3b82f6';
      default:
        return '#6b7280';
    }
  };
  
  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - date.getTime()) / 60000);
    
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)}h ago`;
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };
  
  return (
    <div style={{
      backgroundColor: 'var(--bg-secondary)',
      border: '1px solid var(--border-default)',
      borderRadius: '10px',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid var(--border-default)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Clock size={20} color="var(--text-primary)" />
          <h3 style={{
            fontSize: '16px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            margin: 0
          }}>
            Alert Timeline
          </h3>
          <span style={{
            fontSize: '13px',
            color: 'var(--text-secondary)',
            fontWeight: 600,
            padding: '4px 8px',
            backgroundColor: 'var(--bg-tertiary)',
            borderRadius: '4px'
          }}>
            {filteredAlerts.length} alert{filteredAlerts.length !== 1 ? 's' : ''}
          </span>
        </div>
        
        {/* Filter Buttons */}
        <div style={{ display: 'flex', gap: '8px' }}>
          {(['all', 'active', 'suppressed'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                padding: '6px 12px',
                backgroundColor: filter === f ? 'var(--primary-color)' : 'transparent',
                color: filter === f ? 'white' : 'var(--text-secondary)',
                border: `1px solid ${filter === f ? 'var(--primary-color)' : 'var(--border-default)'}`,
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s',
                textTransform: 'capitalize'
              }}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      
      {/* Alert List */}
      <div style={{
        maxHeight: '500px',
        overflowY: 'auto'
      }}>
        {displayedAlerts.length === 0 ? (
          <div style={{
            padding: '40px 20px',
            textAlign: 'center',
            color: 'var(--text-secondary)'
          }}>
            <TrendingUp size={32} color="var(--text-tertiary)" style={{ margin: '0 auto 12px' }} />
            <div style={{ fontSize: '14px', fontWeight: 600 }}>
              No {filter !== 'all' ? filter : ''} alerts to display
            </div>
          </div>
        ) : (
          displayedAlerts.map((alert, idx) => (
            <div
              key={alert.id}
              style={{
                padding: '14px 20px',
                borderBottom: idx < displayedAlerts.length - 1 ? '1px solid var(--border-default)' : 'none',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                opacity: alert.suppressed ? 0.6 : 1,
                backgroundColor: idx % 2 === 0 ? 'transparent' : 'var(--bg-tertiary)'
              }}
            >
              {/* Severity Indicator */}
              <div style={{
                width: '4px',
                height: '100%',
                backgroundColor: getSeverityColor(alert.severity),
                borderRadius: '2px',
                flexShrink: 0
              }} />
              
              {/* Alert Content */}
              <div style={{ flex: 1 }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '6px'
                }}>
                  <span style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    color: getSeverityColor(alert.severity),
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    {alert.severity}
                  </span>
                  {alert.suppressed && (
                    <span style={{
                      fontSize: '10px',
                      fontWeight: 700,
                      color: 'var(--text-tertiary)',
                      backgroundColor: 'var(--bg-tertiary)',
                      padding: '2px 6px',
                      borderRadius: '3px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.3px'
                    }}>
                      Suppressed
                    </span>
                  )}
                </div>
                
                <div style={{
                  fontSize: '13px',
                  color: 'var(--text-primary)',
                  fontWeight: 500,
                  marginBottom: '4px',
                  lineHeight: '1.4'
                }}>
                  {alert.message}
                </div>
                
                <div style={{
                  fontSize: '12px',
                  color: 'var(--text-tertiary)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px'
                }}>
                  <span>{formatTimestamp(alert.timestamp)}</span>
                  {alert.parameter && (
                    <span>
                      {alert.parameter}: {alert.value?.toFixed(1)}
                    </span>
                  )}
                  <span style={{ fontFamily: 'monospace' }}>
                    {alert.deviceId}
                  </span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      
      {/* Load More */}
      {filteredAlerts.length > displayCount && (
        <div style={{
          padding: '12px 20px',
          borderTop: '1px solid var(--border-default)',
          textAlign: 'center'
        }}>
          <button
            onClick={() => setDisplayCount(prev => prev + maxDisplay)}
            style={{
              padding: '8px 16px',
              backgroundColor: 'transparent',
              color: 'var(--primary-color)',
              border: '1px solid var(--primary-color)',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--primary-color)';
              e.currentTarget.style.color = 'white';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
              e.currentTarget.style.color = 'var(--primary-color)';
            }}
          >
            Load More ({filteredAlerts.length - displayCount} remaining)
          </button>
        </div>
      )}
    </div>
  );
};

export default AlertHistory;
