import React, { useState, useEffect } from 'react';
import { Clock, Play, Pause, Calendar, RefreshCw, AlertCircle } from 'lucide-react';
import { useTimeContext } from '../../store/useTimeContext';
import { formatTimestamp, getTimeZoneOffset, assessDataFreshness } from '../../utils/timeIntelligence';

/**
 * Global Time Context Control
 * First-class time awareness for operational monitoring
 */

const GlobalTimeControl: React.FC = () => {
  const {
    context,
    setMode,
    pauseLiveMode,
    resumeLiveMode,
    updateLastRefresh,
    isLive
  } = useTimeContext();
  
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showModeSelector, setShowModeSelector] = useState(false);
  
  // Update clock every second
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
      if (isLive()) {
        updateLastRefresh();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [isLive, updateLastRefresh]);
  
  const freshness = assessDataFreshness(context.lastUpdate);
  const live = isLive();
  
  const modes = [
    { id: 'live' as const, label: 'Live', description: 'Real-time monitoring' },
    { id: 'recent-15m' as const, label: '15 Minutes', description: 'Last 15 minutes' },
    { id: 'recent-1h' as const, label: '1 Hour', description: 'Last hour' },
    { id: 'operational-24h' as const, label: '24 Hours', description: 'Daily operations' },
    { id: 'investigative' as const, label: 'Custom Range', description: 'Historical analysis' }
  ];
  
  const currentMode = modes.find(m => m.id === context.mode);
  
  return (
    <div style={{
      position: 'fixed',
      top: context.mode !== 'normal' ? '80px' : '20px', // Below emergency banner if active
      right: '20px',
      zIndex: 9998,
      display: 'flex',
      flexDirection: 'column',
      gap: '8px',
      alignItems: 'flex-end'
    }}>
      {/* Time Display Card */}
      <div style={{
        backgroundColor: 'var(--bg-secondary)',
        border: `2px solid ${live ? '#10b981' : '#6b7280'}`,
        borderRadius: '12px',
        padding: '12px 16px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
        minWidth: '280px'
      }}>
        {/* Current Time */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '8px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Clock size={18} color={live ? '#10b981' : '#6b7280'} />
            <span style={{
              fontSize: '16px',
              fontWeight: 700,
              fontFamily: 'monospace',
              color: 'var(--text-primary)'
            }}>
              {formatTimestamp(currentTime, 'time')}
            </span>
          </div>
          <span style={{
            fontSize: '11px',
            color: 'var(--text-tertiary)',
            fontWeight: 600
          }}>
            {getTimeZoneOffset()}
          </span>
        </div>
        
        {/* Mode and Status */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '12px',
          paddingTop: '8px',
          borderTop: '1px solid var(--border-default)'
        }}>
          <button
            onClick={() => setShowModeSelector(!showModeSelector)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 10px',
              backgroundColor: 'var(--bg-tertiary)',
              border: '1px solid var(--border-default)',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--text-primary)',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-primary)'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)'}
          >
            <Calendar size={14} />
            {currentMode?.label}
          </button>
          
          {live ? (
            <button
              onClick={pauseLiveMode}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 10px',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                border: '1px solid #10b981',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '11px',
                fontWeight: 700,
                color: '#10b981',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}
            >
              <Pause size={12} />
              Live
            </button>
          ) : (
            <button
              onClick={resumeLiveMode}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 10px',
                backgroundColor: 'rgba(107, 114, 128, 0.1)',
                border: '1px solid #6b7280',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '11px',
                fontWeight: 700,
                color: '#6b7280',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}
            >
              <Play size={12} />
              Paused
            </button>
          )}
        </div>
        
        {/* Data Freshness Indicator */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px',
          backgroundColor: freshness.isStale ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
          borderRadius: '6px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {freshness.isStale ? (
              <AlertCircle size={14} color={freshness.color} />
            ) : (
              <RefreshCw size={14} color={freshness.color} />
            )}
            <span style={{
              fontSize: '11px',
              fontWeight: 600,
              color: freshness.color
            }}>
              {freshness.label}
            </span>
          </div>
          <span style={{
            fontSize: '10px',
            color: 'var(--text-tertiary)',
            fontWeight: 600
          }}>
            Updated {freshness.minutesAgo < 1 ? 'now' : `${freshness.minutesAgo}m ago`}
          </span>
        </div>
      </div>
      
      {/* Mode Selector Dropdown */}
      {showModeSelector && (
        <div style={{
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-default)',
          borderRadius: '10px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.2)',
          overflow: 'hidden',
          minWidth: '280px'
        }}>
          {modes.map((mode, idx) => (
            <button
              key={mode.id}
              onClick={() => {
                setMode(mode.id);
                setShowModeSelector(false);
              }}
              style={{
                width: '100%',
                padding: '12px 16px',
                backgroundColor: context.mode === mode.id ? 'var(--primary-color)' : 'transparent',
                border: 'none',
                borderBottom: idx < modes.length - 1 ? '1px solid var(--border-default)' : 'none',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'background-color 0.2s'
              }}
              onMouseEnter={(e) => {
                if (context.mode !== mode.id) {
                  e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                }
              }}
              onMouseLeave={(e) => {
                if (context.mode !== mode.id) {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }
              }}
            >
              <div style={{
                fontSize: '13px',
                fontWeight: 700,
                color: context.mode === mode.id ? 'white' : 'var(--text-primary)',
                marginBottom: '2px'
              }}>
                {mode.label}
              </div>
              <div style={{
                fontSize: '11px',
                color: context.mode === mode.id ? 'rgba(255, 255, 255, 0.8)' : 'var(--text-secondary)'
              }}>
                {mode.description}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default GlobalTimeControl;
