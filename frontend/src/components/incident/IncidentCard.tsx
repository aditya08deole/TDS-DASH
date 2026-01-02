import React from 'react';
import { 
  AlertTriangle, AlertOctagon, Activity, Clock, TrendingUp, TrendingDown, 
  Minus, MapPin, CheckCircle, ChevronRight, AlertCircle 
} from 'lucide-react';
import { Incident } from '../../types/incident';
import { DurationBadge, TrendIndicator, DataFreshnessIndicator } from '../time/TimeIndicators';
import { formatTimestamp } from '../../utils/timeIntelligence';

interface IncidentCardProps {
  incident: Incident;
  onFocus?: () => void;
  onAcknowledge?: () => void;
  compact?: boolean;
}

/**
 * Incident Card Component
 * Human-readable incident description with action guidance
 * Replaces raw charts as primary incident interface
 */

const IncidentCard: React.FC<IncidentCardProps> = ({ 
  incident, 
  onFocus, 
  onAcknowledge,
  compact = false 
}) => {
  
  const getSeverityStyle = () => {
    switch (incident.severity) {
      case 'emergency':
        return {
          bg: 'rgba(127, 29, 29, 0.15)',
          border: '#991b1b',
          text: '#dc2626',
          icon: AlertOctagon,
          label: 'EMERGENCY'
        };
      case 'critical':
        return {
          bg: 'rgba(154, 52, 18, 0.15)',
          border: '#c2410c',
          text: '#ea580c',
          icon: AlertTriangle,
          label: 'CRITICAL'
        };
      case 'warning':
        return {
          bg: 'rgba(245, 158, 11, 0.15)',
          border: '#f59e0b',
          text: '#f59e0b',
          icon: Activity,
          label: 'WARNING'
        };
      case 'informational':
        return {
          bg: 'rgba(30, 58, 95, 0.15)',
          border: '#2563eb',
          text: '#3b82f6',
          icon: AlertCircle,
          label: 'NOTICE'
        };
    }
  };
  
  const getTrendIcon = () => {
    switch (incident.trend) {
      case 'worsening':
        return <TrendingUp size={16} color="#dc2626" />;
      case 'improving':
        return <TrendingDown size={16} color="#16a34a" />;
      default:
        return <Minus size={16} color="#6b7280" />;
    }
  };
  
  const getTrendLabel = () => {
    switch (incident.trend) {
      case 'worsening':
        return 'Worsening';
      case 'improving':
        return 'Improving';
      default:
        return 'Stable';
    }
  };
  
  const style = getSeverityStyle();
  const Icon = style.icon;
  
  const getLifecycleColor = () => {
    switch (incident.lifecycle) {
      case 'detected': return '#3b82f6';
      case 'ongoing': return '#f59e0b';
      case 'escalated': return '#dc2626';
      case 'acknowledged': return '#8b5cf6';
      case 'resolved': return '#10b981';
      default: return '#6b7280';
    }
  };
  
  const elapsedTime = incident.elapsedMinutes;
  const hours = Math.floor(elapsedTime / 60);
  const minutes = elapsedTime % 60;
  const timeStr = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  
  return (
    <div style={{
      backgroundColor: 'var(--bg-secondary)',
      border: `2px solid ${style.border}`,
      borderRadius: '12px',
      padding: compact ? '16px' : '20px',
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
      transition: 'transform 0.2s, box-shadow 0.2s',
      cursor: onFocus ? 'pointer' : 'default'
    }}
    onClick={onFocus}
    onMouseEnter={(e) => {
      if (onFocus) {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
      }
    }}
    onMouseLeave={(e) => {
      if (onFocus) {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.1)';
      }
    }}
    >
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        marginBottom: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', flex: 1 }}>
          <Icon size={24} color={style.text} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div style={{ flex: 1 }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '4px',
              flexWrap: 'wrap'
            }}>
              <span style={{
                fontSize: '11px',
                fontWeight: 700,
                color: style.text,
                backgroundColor: style.bg,
                padding: '3px 8px',
                borderRadius: '4px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                {style.label}
              </span>
              <span style={{
                fontSize: '11px',
                fontWeight: 700,
                color: getLifecycleColor(),
                backgroundColor: getLifecycleColor() + '20',
                padding: '3px 8px',
                borderRadius: '4px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                {incident.lifecycle}
              </span>
              {incident.escalationLevel > 0 && (
                <span style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#dc2626',
                  backgroundColor: 'rgba(220, 38, 38, 0.15)',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Escalated L{incident.escalationLevel}
                </span>
              )}
              <span style={{
                fontSize: '12px',
                color: 'var(--text-tertiary)',
                fontWeight: 600
              }}>
                Priority {incident.priority}
              </span>
            </div>
            <h3 style={{
              fontSize: compact ? '16px' : '18px',
              fontWeight: 700,
              color: 'var(--text-primary)',
              marginBottom: '6px',
              lineHeight: '1.3'
            }}>
              {incident.title}
            </h3>
            <p style={{
              fontSize: '14px',
              color: 'var(--text-secondary)',
              fontWeight: 500,
              lineHeight: '1.5',
              marginBottom: compact ? '8px' : '12px'
            }}>
              {incident.description}
            </p>
          </div>
        </div>
        
        {incident.acknowledged && (
          <CheckCircle size={20} color="#16a34a" style={{ flexShrink: 0 }} />
        )}
      </div>
      
      {/* Metrics Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: compact ? 'repeat(2, 1fr)' : 'repeat(5, 1fr)',
        gap: '12px',
        marginBottom: '16px',
        padding: '12px',
        backgroundColor: 'var(--bg-tertiary)',
        borderRadius: '8px'
      }}>
        {/* Alerts Consolidated */}
        {!compact && (
          <div>
            <div style={{
              fontSize: '11px',
              color: 'var(--text-tertiary)',
              fontWeight: 600,
              marginBottom: '4px',
              textTransform: 'uppercase',
              letterSpacing: '0.3px'
            }}>
              Alerts
            </div>
            <div style={{
              fontSize: '18px',
              fontWeight: 800,
              color: 'var(--text-primary)'
            }}>
              {incident.alertCount}
            </div>
          </div>
        )}
        
        {/* Location */}
        <div>
          <div style={{
            fontSize: '11px',
            color: 'var(--text-tertiary)',
            fontWeight: 600,
            marginBottom: '4px',
            textTransform: 'uppercase',
            letterSpacing: '0.3px'
          }}>
            Location
          </div>
          <div style={{
            fontSize: '14px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            <MapPin size={14} color="var(--text-secondary)" />
            {incident.locationName}
          </div>
        </div>
        
        {/* Device */}
        <div>
          <div style={{
            fontSize: '11px',
            color: 'var(--text-tertiary)',
            fontWeight: 600,
            marginBottom: '4px',
            textTransform: 'uppercase',
            letterSpacing: '0.3px'
          }}>
            Device
          </div>
          <div style={{
            fontSize: '14px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            fontFamily: 'monospace'
          }}>
            {incident.deviceName}
          </div>
        </div>
        
        {/* Duration */}
        <div>
          <div style={{
            fontSize: '11px',
            color: 'var(--text-tertiary)',
            fontWeight: 600,
            marginBottom: '4px',
            textTransform: 'uppercase',
            letterSpacing: '0.3px'
          }}>
            Duration
          </div>
          <DurationBadge startTime={incident.startTime} showLabel={false} />
        </div>
        
        {/* Trend */}
        <div>
          <div style={{
            fontSize: '11px',
            color: 'var(--text-tertiary)',
            fontWeight: 600,
            marginBottom: '4px',
            textTransform: 'uppercase',
            letterSpacing: '0.3px'
          }}>
            Trend
          </div>
          <TrendIndicator trend={incident.trend} />
        </div>
      </div>
      
      {/* Current Value (if applicable) */}
      {incident.currentValue !== undefined && incident.thresholdValue !== undefined && (
        <div style={{
          padding: '12px',
          backgroundColor: style.bg,
          border: `1px solid ${style.border}`,
          borderRadius: '8px',
          marginBottom: '16px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div>
              <div style={{
                fontSize: '12px',
                color: 'var(--text-secondary)',
                fontWeight: 600,
                marginBottom: '4px'
              }}>
                Current {incident.parameter} Reading
              </div>
              <div style={{
                fontSize: '24px',
                fontWeight: 800,
                color: style.text
              }}>
                {incident.currentValue.toFixed(1)} {incident.unit}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{
                fontSize: '12px',
                color: 'var(--text-secondary)',
                fontWeight: 600,
                marginBottom: '4px'
              }}>
                Threshold
              </div>
              <div style={{
                fontSize: '18px',
                fontWeight: 700,
                color: 'var(--text-secondary)'
              }}>
                {incident.thresholdValue.toFixed(1)} {incident.unit}
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Action Guidance */}
      {!compact && incident.suggestedActions.length > 0 && (
        <div style={{
          padding: '14px',
          backgroundColor: 'var(--bg-tertiary)',
          borderRadius: '8px',
          marginBottom: '12px'
        }}>
          <div style={{
            fontSize: '13px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            marginBottom: '10px',
            textTransform: 'uppercase',
            letterSpacing: '0.3px'
          }}>
            Suggested Actions
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {incident.suggestedActions.map((action, idx) => (
              <div key={idx} style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px'
              }}>
                <ChevronRight size={16} color="var(--primary-color)" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span style={{
                  fontSize: '14px',
                  color: 'var(--text-secondary)',
                  fontWeight: 500,
                  lineHeight: '1.5'
                }}>
                  {action}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Confidence Indicator */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: '12px',
        borderTop: '1px solid var(--border-default)'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <span style={{
            fontSize: '12px',
            color: 'var(--text-tertiary)',
            fontWeight: 600
          }}>
            Data Confidence:
          </span>
          <div style={{
            width: '120px',
            height: '6px',
            backgroundColor: 'var(--bg-tertiary)',
            borderRadius: '3px',
            overflow: 'hidden'
          }}>
            <div style={{
              width: `${incident.confidence}%`,
              height: '100%',
              backgroundColor: incident.confidence > 80 ? '#16a34a' : incident.confidence > 50 ? '#f59e0b' : '#dc2626',
              transition: 'width 0.3s'
            }} />
          </div>
          <span style={{
            fontSize: '12px',
            fontWeight: 700,
            color: 'var(--text-primary)'
          }}>
            {incident.confidence}%
          </span>
        </div>
        
        {!incident.acknowledged && onAcknowledge && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onAcknowledge();
            }}
            style={{
              padding: '8px 16px',
              backgroundColor: 'var(--primary-color)',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'opacity 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
            onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
          >
            Acknowledge
          </button>
        )}
      </div>
    </div>
  );
};

export default IncidentCard;
