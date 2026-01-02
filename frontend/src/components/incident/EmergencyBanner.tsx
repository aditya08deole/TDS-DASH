import React, { useEffect, useState } from 'react';
import { AlertTriangle, AlertOctagon, Clock, MapPin, Activity } from 'lucide-react';
import { useIncidentStore } from '../../store/useIncidentStore';
import { IncidentSeverity } from '../../types/incident';
import { formatElapsedTime } from '../../utils/timeIntelligence';

/**
 * Emergency Incident Banner
 * Dominant strip at top of interface - activates during critical conditions
 * No scrolling or interaction required to see critical information
 */

const EmergencyBanner: React.FC = () => {
  const { systemState, focusIncident } = useIncidentStore();
  const [pulse, setPulse] = useState(false);
  
  const { mode, severity, summary, activeIncidents } = systemState;
  
  // Pulse animation for emergency states
  useEffect(() => {
    if (severity === 'emergency' || severity === 'critical') {
      const interval = setInterval(() => setPulse(p => !p), 2000);
      return () => clearInterval(interval);
    }
    setPulse(false);
  }, [severity]);
  
  // Don't render if no incidents
  if (mode === 'normal') return null;
  
  const mostSevere = summary.mostSevere;
  if (!mostSevere) return null;
  
  const getSeverityConfig = (sev: IncidentSeverity) => {
    switch (sev) {
      case 'emergency':
        return {
          bg: '#7f1d1d',
          border: '#991b1b',
          text: '#fecaca',
          icon: AlertOctagon,
          label: 'EMERGENCY',
          pulse: true
        };
      case 'critical':
        return {
          bg: '#9a3412',
          border: '#c2410c',
          text: '#fed7aa',
          icon: AlertTriangle,
          label: 'CRITICAL',
          pulse: true
        };
      case 'warning':
        return {
          bg: '#713f12',
          border: '#92400e',
          text: '#fde68a',
          icon: Activity,
          label: 'WARNING',
          pulse: false
        };
      case 'informational':
        return {
          bg: '#1e3a5f',
          border: '#2563eb',
          text: '#bfdbfe',
          icon: Activity,
          label: 'NOTICE',
          pulse: false
        };
      default:
        return {
          bg: '#1e3a5f',
          border: '#2563eb',
          text: '#bfdbfe',
          icon: Activity,
          label: 'NOTICE',
          pulse: false
        };
    }
  };
  
  const config = getSeverityConfig(severity);
  const Icon = config.icon;
  
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 9999,
      backgroundColor: config.bg,
      borderBottom: `2px solid ${config.border}`,
      boxShadow: config.pulse && pulse 
        ? `0 0 20px ${config.border}, 0 4px 12px rgba(0, 0, 0, 0.4)`
        : '0 4px 12px rgba(0, 0, 0, 0.4)',
      transition: 'box-shadow 1s ease-in-out'
    }}>
      <div style={{
        maxWidth: '1920px',
        margin: '0 auto',
        padding: '16px 24px',
        display: 'flex',
        alignItems: 'center',
        gap: '24px'
      }}>
        {/* Severity Indicator */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          paddingRight: '24px',
          borderRight: `1px solid ${config.border}`
        }}>
          <Icon 
            size={32} 
            color={config.text}
            style={{
              animation: config.pulse ? 'pulse 2s ease-in-out infinite' : 'none'
            }}
          />
          <div>
            <div style={{
              fontSize: '18px',
              fontWeight: 700,
              color: config.text,
              letterSpacing: '0.5px',
              textTransform: 'uppercase'
            }}>
              {config.label}
            </div>
            <div style={{
              fontSize: '13px',
              color: config.text,
              opacity: 0.9,
              fontWeight: 600,
              marginTop: '2px'
            }}>
              {summary.totalIncidents} Active Incident{summary.totalIncidents !== 1 ? 's' : ''}
            </div>
          </div>
        </div>
        
        {/* Primary Incident Info */}
        <div style={{ flex: 1 }}>
          <div style={{
            fontSize: '16px',
            fontWeight: 700,
            color: config.text,
            marginBottom: '4px',
            lineHeight: '1.3'
          }}>
            {mostSevere.title}
          </div>
          <div style={{
            fontSize: '14px',
            color: config.text,
            opacity: 0.95,
            fontWeight: 500,
            lineHeight: '1.4'
          }}>
            {mostSevere.description}
          </div>
        </div>
        
        {/* Location Info */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 16px',
          backgroundColor: 'rgba(0, 0, 0, 0.2)',
          borderRadius: '6px',
          minWidth: '200px'
        }}>
          <MapPin size={18} color={config.text} />
          <div>
            <div style={{
              fontSize: '12px',
              color: config.text,
              opacity: 0.8,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.3px'
            }}>
              Location
            </div>
            <div style={{
              fontSize: '15px',
              fontWeight: 700,
              color: config.text,
              marginTop: '2px'
            }}>
              {mostSevere.locationName}
            </div>
          </div>
        </div>
        
        {/* Time Elapsed */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 16px',
          backgroundColor: 'rgba(0, 0, 0, 0.2)',
          borderRadius: '6px',
          minWidth: '140px'
        }}>
          <Clock size={18} color={config.text} />
          <div>
            <div style={{
              fontSize: '12px',
              color: config.text,
              opacity: 0.8,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.3px'
            }}>
              Duration
            </div>
            <div style={{
              fontSize: '15px',
              fontWeight: 700,
              color: config.text,
              marginTop: '2px'
            }}>
              {formatElapsedTime(mostSevere.startTime).replace('ongoing for ', '')}
            </div>
          </div>
        </div>
        
        {/* Affected Count */}
        {summary.affectedLocations > 1 && (
          <div style={{
            padding: '10px 16px',
            backgroundColor: 'rgba(0, 0, 0, 0.2)',
            borderRadius: '6px',
            textAlign: 'center',
            minWidth: '120px'
          }}>
            <div style={{
              fontSize: '24px',
              fontWeight: 800,
              color: config.text,
              lineHeight: 1
            }}>
              {summary.affectedLocations}
            </div>
            <div style={{
              fontSize: '12px',
              color: config.text,
              opacity: 0.9,
              fontWeight: 600,
              marginTop: '4px',
              textTransform: 'uppercase',
              letterSpacing: '0.3px'
            }}>
              Locations
            </div>
          </div>
        )}
        
        {/* View Details Button */}
        <button
          onClick={() => focusIncident(mostSevere.id)}
          style={{
            padding: '12px 20px',
            backgroundColor: 'rgba(255, 255, 255, 0.15)',
            border: `1px solid ${config.text}`,
            borderRadius: '6px',
            color: config.text,
            fontSize: '14px',
            fontWeight: 700,
            cursor: 'pointer',
            transition: 'all 0.2s',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            whiteSpace: 'nowrap'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.25)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.15)';
          }}
        >
          View Details
        </button>
      </div>
      
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }
      `}</style>
    </div>
  );
};

export default EmergencyBanner;
