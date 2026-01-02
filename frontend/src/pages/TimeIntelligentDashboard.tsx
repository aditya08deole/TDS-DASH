import React from 'react';
import { useTimeContext } from '../store/useTimeContext';
import { EventTimeline } from '../components/time/EventTimeline';
import { DataFreshnessIndicator } from '../components/time/TimeIndicators';
import { useSensorStore } from '../store/useSensorStore';
import { Clock, AlertCircle, Activity } from 'lucide-react';
import { formatAbsoluteTime, assessDataFreshness } from '../utils/timeIntelligence';

/**
 * Time-Intelligent Dashboard
 * 
 * Demonstrates global time awareness with:
 * - Live/Historical mode switching
 * - Data freshness indicators
 * - Event correlation timeline
 * - Multi-clock display (device/server/user)
 */
export const TimeIntelligentDashboard: React.FC = () => {
  const { currentMode, deviceTime, serverTime, userLocalTime, isPaused } = useTimeContext();
  const { sensors } = useSensorStore();
  
  const getModeLabel = () => {
    switch (currentMode) {
      case 'live': return 'Live Monitoring';
      case 'recent-15m': return 'Last 15 Minutes';
      case 'recent-1h': return 'Last Hour';
      case 'operational-24h': return 'Operational (24h)';
      case 'investigative': return 'Investigation Mode';
      default: return 'Unknown Mode';
    }
  };

  const getModeIcon = () => {
    if (currentMode === 'live' && !isPaused) {
      return <div className="live-pulse" />;
    }
    return <Clock size={20} />;
  };

  return (
    <div style={{
      padding: '24px',
      maxWidth: '1400px',
      margin: '0 auto'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '32px'
      }}>
        <div>
          <h1 style={{
            fontSize: '28px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            marginBottom: '8px'
          }}>
            Time-Intelligent Dashboard
          </h1>
          <div style={{
            fontSize: '14px',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            {getModeIcon()}
            {getModeLabel()}
          </div>
        </div>
      </div>

      {/* Multi-Clock Display */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '16px',
        marginBottom: '24px'
      }}>
        {/* Device Time */}
        <div style={{
          padding: '20px',
          background: 'var(--surface-elevated)',
          border: '1px solid var(--border-light)',
          borderRadius: '12px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '12px'
          }}>
            <Activity size={18} color="var(--accent-blue)" />
            <span style={{
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Device Time
            </span>
          </div>
          <div style={{
            fontSize: '24px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            fontVariantNumeric: 'tabular-nums'
          }}>
            {deviceTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
          <div style={{
            fontSize: '12px',
            color: 'var(--text-tertiary)',
            marginTop: '4px'
          }}>
            {deviceTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </div>
        </div>

        {/* Server Time */}
        <div style={{
          padding: '20px',
          background: 'var(--surface-elevated)',
          border: '1px solid var(--border-light)',
          borderRadius: '12px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '12px'
          }}>
            <Clock size={18} color="var(--accent-purple)" />
            <span style={{
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Server Time
            </span>
          </div>
          <div style={{
            fontSize: '24px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            fontVariantNumeric: 'tabular-nums'
          }}>
            {serverTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
          <div style={{
            fontSize: '12px',
            color: 'var(--text-tertiary)',
            marginTop: '4px'
          }}>
            {serverTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </div>
        </div>

        {/* User Local Time */}
        <div style={{
          padding: '20px',
          background: 'var(--surface-elevated)',
          border: '1px solid var(--border-light)',
          borderRadius: '12px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '12px'
          }}>
            <Clock size={18} color="var(--accent-green)" />
            <span style={{
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Your Local Time
            </span>
          </div>
          <div style={{
            fontSize: '24px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            fontVariantNumeric: 'tabular-nums'
          }}>
            {userLocalTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
          <div style={{
            fontSize: '12px',
            color: 'var(--text-tertiary)',
            marginTop: '4px'
          }}>
            {userLocalTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </div>
        </div>
      </div>

      {/* Data Freshness Overview */}
      <div style={{
        padding: '20px',
        background: 'var(--surface-elevated)',
        border: '1px solid var(--border-light)',
        borderRadius: '12px',
        marginBottom: '24px'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '16px'
        }}>
          <AlertCircle size={18} color="var(--text-secondary)" />
          <span style={{
            fontSize: '14px',
            fontWeight: 600,
            color: 'var(--text-primary)'
          }}>
            Data Freshness Status
          </span>
        </div>
        
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
          gap: '12px'
        }}>
          {sensors.slice(0, 6).map(sensor => {
            const freshness = assessDataFreshness(sensor.lastUpdate);
            return (
              <div key={sensor.id} style={{
                padding: '12px',
                background: 'var(--surface)',
                border: '1px solid var(--border-light)',
                borderRadius: '8px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{
                    fontSize: '13px',
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    marginBottom: '4px'
                  }}>
                    {sensor.name}
                  </div>
                  <div style={{
                    fontSize: '11px',
                    color: 'var(--text-tertiary)'
                  }}>
                    {formatAbsoluteTime(sensor.lastUpdate, true)}
                  </div>
                </div>
                <DataFreshnessIndicator timestamp={sensor.lastUpdate} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Event Timeline */}
      <div style={{
        padding: '20px',
        background: 'var(--surface-elevated)',
        border: '1px solid var(--border-light)',
        borderRadius: '12px'
      }}>
        <h2 style={{
          fontSize: '16px',
          fontWeight: 600,
          color: 'var(--text-primary)',
          marginBottom: '16px'
        }}>
          Event Correlation Timeline
        </h2>
        <EventTimeline />
      </div>

      <style>{`
        .live-pulse {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: var(--status-critical);
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }

        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
      `}</style>
    </div>
  );
};
