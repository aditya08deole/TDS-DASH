/**
 * Confidence-Aware Incident Card
 * 
 * Extends incident display with data confidence indicators,
 * sensor fault warnings, and low-confidence labels.
 */

import React from 'react';
import { 
  AlertTriangle, AlertOctagon, Activity, Clock, MapPin, 
  CheckCircle, ChevronRight, AlertCircle, ShieldAlert,
  HelpCircle, WifiOff
} from 'lucide-react';
import { Incident, IncidentSeverity, IncidentDataConfidence } from '../../types/incident';
import { ConfidenceBadge, ConfidenceMeter, AnomalyAlert } from '../confidence/ConfidenceIndicators';
import { DurationBadge, TrendIndicator } from '../time/TimeIndicators';

interface ConfidenceIncidentCardProps {
  incident: Incident;
  onClick?: () => void;
  expanded?: boolean;
}

export const ConfidenceIncidentCard: React.FC<ConfidenceIncidentCardProps> = ({
  incident,
  onClick,
  expanded = false
}) => {
  const severityConfig = getSeverityConfig(incident.severity);
  const Icon = severityConfig.icon;
  const dataConfidence = incident.dataConfidence;
  
  const isLowConfidence = dataConfidence && dataConfidence.confidenceLevel < 50;
  const isPossibleSensorFault = dataConfidence?.isPossibleSensorFault;
  
  return (
    <div
      onClick={onClick}
      style={{
        padding: '16px',
        backgroundColor: 'var(--surface-elevated)',
        border: `1px solid ${severityConfig.borderColor}`,
        borderLeft: `4px solid ${severityConfig.color}`,
        borderRadius: '8px',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.2s ease',
        position: 'relative'
      }}
    >
      {/* Low confidence warning banner */}
      {isLowConfidence && (
        <div style={{
          position: 'absolute',
          top: '-1px',
          left: '-1px',
          right: '-1px',
          padding: '6px 12px',
          backgroundColor: '#fffbeb',
          borderTopLeftRadius: '8px',
          borderTopRightRadius: '8px',
          borderBottom: '1px solid #fde68a',
          display: 'flex',
          alignItems: 'center',
          gap: '6px'
        }}>
          <ShieldAlert size={12} color="#d97706" />
          <span style={{ fontSize: '11px', fontWeight: 600, color: '#92400e' }}>
            {dataConfidence?.confidenceLabel || 'Low confidence data'}
          </span>
        </div>
      )}
      
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginTop: isLowConfidence ? '24px' : 0,
        marginBottom: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            backgroundColor: `${severityConfig.color}20`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <Icon size={20} color={severityConfig.color} />
          </div>
          
          <div>
            <div style={{
              fontSize: '14px',
              fontWeight: 700,
              color: 'var(--text-primary)',
              marginBottom: '4px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              {incident.title}
              {isPossibleSensorFault && (
                <span style={{
                  fontSize: '9px',
                  padding: '2px 6px',
                  backgroundColor: '#fef2f2',
                  color: '#b91c1c',
                  borderRadius: '4px',
                  fontWeight: 700,
                  textTransform: 'uppercase'
                }}>
                  Possible Sensor Fault
                </span>
              )}
            </div>
            <div style={{
              fontSize: '12px',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <MapPin size={12} />
              {incident.locationName}
              <span style={{ color: 'var(--text-tertiary)' }}>•</span>
              {incident.deviceName}
            </div>
          </div>
        </div>
        
        {/* Severity + Confidence badges */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-end' }}>
          <div style={{
            padding: '4px 10px',
            backgroundColor: `${severityConfig.color}20`,
            borderRadius: '4px',
            fontSize: '11px',
            fontWeight: 700,
            color: severityConfig.color,
            textTransform: 'uppercase'
          }}>
            {incident.severity}
          </div>
          
          {dataConfidence && (
            <ConfidenceMeter level={dataConfidence.confidenceLevel} width={60} showPercentage={false} />
          )}
        </div>
      </div>
      
      {/* Current value with confidence context */}
      {incident.currentValue !== undefined && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          marginBottom: '12px',
          padding: '12px',
          backgroundColor: 'var(--surface)',
          borderRadius: '8px'
        }}>
          <div>
            <div style={{
              fontSize: '10px',
              color: 'var(--text-tertiary)',
              textTransform: 'uppercase',
              marginBottom: '4px'
            }}>
              Current
            </div>
            <div style={{
              fontSize: '24px',
              fontWeight: 700,
              color: isLowConfidence ? 'var(--text-secondary)' : severityConfig.color,
              textDecoration: isLowConfidence ? 'line-through wavy' : 'none',
              textDecorationColor: '#f59e0b'
            }}>
              {incident.currentValue.toFixed(1)}
              <span style={{ fontSize: '12px', marginLeft: '2px' }}>{incident.unit}</span>
            </div>
          </div>
          
          {incident.thresholdValue && (
            <div>
              <div style={{
                fontSize: '10px',
                color: 'var(--text-tertiary)',
                textTransform: 'uppercase',
                marginBottom: '4px'
              }}>
                Threshold
              </div>
              <div style={{
                fontSize: '24px',
                fontWeight: 700,
                color: 'var(--text-tertiary)'
              }}>
                {incident.thresholdValue}
                <span style={{ fontSize: '12px', marginLeft: '2px' }}>{incident.unit}</span>
              </div>
            </div>
          )}
          
          {/* Last verified value if low confidence */}
          {isLowConfidence && dataConfidence?.lastVerifiedValue && (
            <div style={{
              marginLeft: 'auto',
              padding: '8px 12px',
              backgroundColor: '#fef2f2',
              borderRadius: '6px'
            }}>
              <div style={{
                fontSize: '10px',
                color: '#b91c1c',
                marginBottom: '2px'
              }}>
                Last Verified
              </div>
              <div style={{
                fontSize: '16px',
                fontWeight: 600,
                color: '#991b1b'
              }}>
                {dataConfidence.lastVerifiedValue.toFixed(1)}
                <span style={{ fontSize: '10px', marginLeft: '2px' }}>{incident.unit}</span>
              </div>
            </div>
          )}
        </div>
      )}
      
      {/* Anomaly alerts if present */}
      {dataConfidence && dataConfidence.dataAnomalies.length > 0 && expanded && (
        <div style={{ marginBottom: '12px' }}>
          <AnomalyAlert anomalies={dataConfidence.dataAnomalies} />
        </div>
      )}
      
      {/* Advisory note */}
      {dataConfidence?.advisoryNote && (
        <div style={{
          padding: '8px 12px',
          backgroundColor: '#fef3c7',
          border: '1px solid #fde68a',
          borderRadius: '6px',
          marginBottom: '12px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '8px'
        }}>
          <HelpCircle size={14} color="#d97706" style={{ flexShrink: 0, marginTop: '1px' }} />
          <div style={{ fontSize: '11px', color: '#92400e', lineHeight: '1.4' }}>
            {dataConfidence.advisoryNote}
          </div>
        </div>
      )}
      
      {/* Metrics row */}
      <div style={{
        display: 'flex',
        gap: '24px',
        paddingTop: '12px',
        borderTop: '1px solid var(--border-light)'
      }}>
        <div>
          <div style={{
            fontSize: '10px',
            color: 'var(--text-tertiary)',
            textTransform: 'uppercase',
            marginBottom: '4px'
          }}>
            Duration
          </div>
          <DurationBadge startTime={incident.startTime} showLabel={false} />
        </div>
        
        <div>
          <div style={{
            fontSize: '10px',
            color: 'var(--text-tertiary)',
            textTransform: 'uppercase',
            marginBottom: '4px'
          }}>
            Trend
          </div>
          <TrendIndicator trend={incident.trend} />
        </div>
        
        <div>
          <div style={{
            fontSize: '10px',
            color: 'var(--text-tertiary)',
            textTransform: 'uppercase',
            marginBottom: '4px'
          }}>
            Data Confidence
          </div>
          <div style={{
            fontSize: '13px',
            fontWeight: 700,
            color: getConfidenceColor(dataConfidence?.confidenceLevel ?? 100)
          }}>
            {dataConfidence?.confidenceLevel ?? 100}%
          </div>
        </div>
        
        {dataConfidence && !dataConfidence.shouldAutoEscalate && (
          <div style={{
            marginLeft: 'auto',
            padding: '4px 8px',
            backgroundColor: '#fef3c7',
            borderRadius: '4px',
            fontSize: '10px',
            fontWeight: 600,
            color: '#92400e'
          }}>
            Auto-escalation paused
          </div>
        )}
      </div>
      
      {onClick && (
        <ChevronRight 
          size={16} 
          color="var(--text-tertiary)"
          style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)' }}
        />
      )}
    </div>
  );
};

function getSeverityConfig(severity: IncidentSeverity) {
  const configs = {
    emergency: {
      icon: AlertOctagon,
      color: '#dc2626',
      borderColor: '#fecaca',
      label: 'Emergency'
    },
    critical: {
      icon: AlertTriangle,
      color: '#ea580c',
      borderColor: '#fed7aa',
      label: 'Critical'
    },
    warning: {
      icon: AlertCircle,
      color: '#f59e0b',
      borderColor: '#fde68a',
      label: 'Warning'
    },
    informational: {
      icon: Activity,
      color: '#3b82f6',
      borderColor: '#bfdbfe',
      label: 'Info'
    }
  };
  return configs[severity] || configs.informational;
}

function getConfidenceColor(level: number): string {
  if (level >= 80) return '#10b981';
  if (level >= 50) return '#f59e0b';
  return '#ef4444';
}
