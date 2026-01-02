/**
 * Shift Handover Panel UI
 * 
 * Automatically displayed at login, especially for night/emergency access
 * Answers: "What happened before I logged in?"
 * 
 * Emphasizes clarity and relevance over completeness
 * New operator understands situation within minutes
 * 
 * Prevents "reset thinking" at shift boundaries
 */

import React, { useState, useEffect } from 'react';
import { 
  useUnacknowledgedHandover,
  useCurrentShiftContext,
  ShiftSummary,
  IncidentHandoverStatus
} from '../../utils/shiftHandover';
import { useResponsibilityGaps } from '../../utils/incidentOwnership';
import { useFollowupNotes } from '../../utils/operatorNotes';

interface ShiftHandoverPanelProps {
  onAcknowledge?: () => void;
  alwaysShow?: boolean;
}

export function ShiftHandoverPanel({ onAcknowledge, alwaysShow = false }: ShiftHandoverPanelProps) {
  const { handover, hasUnacknowledged, acknowledge } = useUnacknowledgedHandover();
  const currentContext = useCurrentShiftContext();
  const responsibilityGaps = useResponsibilityGaps();
  const followupNotes = useFollowupNotes();
  
  const [expanded, setExpanded] = useState(true);
  
  // Auto-show on mount if unacknowledged
  useEffect(() => {
    if (hasUnacknowledged) {
      setExpanded(true);
    }
  }, [hasUnacknowledged]);
  
  // Don't show if no handover and not forced
  if (!hasUnacknowledged && !alwaysShow) {
    return null;
  }
  
  const summary = handover || (currentContext.currentShift ? {
    shiftInfo: currentContext.currentShift,
    generatedAt: Date.now(),
    activeIncidents: currentContext.activeIncidents,
    recentlyResolvedIncidents: [],
    significantChanges: currentContext.recentChanges,
    platformHealthState: 'healthy' as const,
    degradedServices: [],
    metrics: {
      totalIncidents: currentContext.activeIncidents.length,
      incidentsResolved: 0,
      averageResponseTime: 0,
      devicesOnline: 0,
      devicesOffline: 0
    },
    highlights: [],
    warnings: []
  } : null);
  
  if (!summary) return null;
  
  const handleAcknowledge = () => {
    acknowledge();
    setExpanded(false);
    onAcknowledge?.();
  };
  
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      zIndex: 10000,
      display: expanded ? 'flex' : 'none',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <div style={{
        backgroundColor: '#fff',
        borderRadius: '12px',
        maxWidth: '1200px',
        width: '100%',
        maxHeight: '90vh',
        overflow: 'auto',
        boxShadow: '0 20px 25px -5px rgba(0,0,0,0.3)'
      }}>
        {/* Header */}
        <div style={{
          padding: '24px 32px',
          borderBottom: '2px solid #e5e7eb',
          backgroundColor: '#f9fafb',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div>
            <h1 style={{
              margin: 0,
              fontSize: '28px',
              fontWeight: 700,
              color: '#1f2937',
              marginBottom: '8px'
            }}>
              Shift Handover
            </h1>
            <div style={{
              fontSize: '15px',
              color: '#6b7280'
            }}>
              {summary.shiftInfo.shiftName} • {new Date(summary.generatedAt).toLocaleString()}
            </div>
          </div>
          
          {hasUnacknowledged && (
            <div style={{
              padding: '8px 16px',
              backgroundColor: '#fef3c7',
              border: '2px solid #f59e0b',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: 600,
              color: '#92400e'
            }}>
              ⚠ Requires Acknowledgment
            </div>
          )}
        </div>
        
        {/* Critical Alerts */}
        {(summary.warnings.length > 0 || responsibilityGaps.hasGaps) && (
          <div style={{
            padding: '20px 32px',
            backgroundColor: '#fef2f2',
            borderBottom: '2px solid #fecaca'
          }}>
            <h2 style={{
              margin: 0,
              fontSize: '18px',
              fontWeight: 600,
              color: '#dc2626',
              marginBottom: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span style={{ fontSize: '24px' }}>⚠</span>
              Immediate Attention Required
            </h2>
            
            <ul style={{
              margin: 0,
              paddingLeft: '20px',
              fontSize: '14px',
              color: '#991b1b',
              lineHeight: '1.8'
            }}>
              {summary.warnings.map((warning, idx) => (
                <li key={idx}>{warning}</li>
              ))}
              
              {responsibilityGaps.hasGaps && (
                <li>
                  {responsibilityGaps.gapCount} incident{responsibilityGaps.gapCount > 1 ? 's have' : ' has'} responsibility gaps
                </li>
              )}
              
              {followupNotes.overdueCount > 0 && (
                <li>
                  {followupNotes.overdueCount} overdue follow-up{followupNotes.overdueCount > 1 ? 's' : ''}
                </li>
              )}
            </ul>
          </div>
        )}
        
        {/* Main Content */}
        <div style={{ padding: '24px 32px' }}>
          {/* Highlights */}
          {summary.highlights.length > 0 && (
            <div style={{ marginBottom: '32px' }}>
              <h2 style={{
                fontSize: '16px',
                fontWeight: 600,
                color: '#374151',
                marginBottom: '12px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                Shift Summary
              </h2>
              
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                {summary.highlights.map((highlight, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '12px 16px',
                      backgroundColor: '#f3f4f6',
                      borderLeft: '4px solid #3b82f6',
                      borderRadius: '4px',
                      fontSize: '14px',
                      color: '#1f2937'
                    }}
                  >
                    {highlight}
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Active Incidents */}
          {summary.activeIncidents.length > 0 && (
            <div style={{ marginBottom: '32px' }}>
              <h2 style={{
                fontSize: '16px',
                fontWeight: 600,
                color: '#374151',
                marginBottom: '16px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                Active Incidents ({summary.activeIncidents.length})
              </h2>
              
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))',
                gap: '16px'
              }}>
                {summary.activeIncidents.map(incident => (
                  <IncidentHandoverCard key={incident.incidentId} incident={incident} />
                ))}
              </div>
            </div>
          )}
          
          {/* Recently Resolved */}
          {summary.recentlyResolvedIncidents.length > 0 && (
            <div style={{ marginBottom: '32px' }}>
              <h2 style={{
                fontSize: '16px',
                fontWeight: 600,
                color: '#374151',
                marginBottom: '16px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                Recently Resolved ({summary.recentlyResolvedIncidents.length})
              </h2>
              
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                {summary.recentlyResolvedIncidents.map(incident => (
                  <div
                    key={incident.incidentId}
                    style={{
                      padding: '12px 16px',
                      backgroundColor: '#f0fdf4',
                      border: '1px solid #bbf7d0',
                      borderRadius: '4px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 500, marginBottom: '4px' }}>
                        {incident.incidentId}
                      </div>
                      <div style={{ fontSize: '13px', color: '#15803d' }}>
                        Resolved: {incident.currentSituation}
                      </div>
                    </div>
                    
                    <div style={{
                      padding: '4px 10px',
                      backgroundColor: '#22c55e',
                      color: '#fff',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: 600
                    }}>
                      ✓ RESOLVED
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Significant Changes */}
          {summary.significantChanges.length > 0 && (
            <div style={{ marginBottom: '32px' }}>
              <h2 style={{
                fontSize: '16px',
                fontWeight: 600,
                color: '#374151',
                marginBottom: '16px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                Significant Changes This Shift
              </h2>
              
              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                {summary.significantChanges.map(change => (
                  <div
                    key={change.eventId}
                    style={{
                      padding: '12px 16px',
                      backgroundColor: '#fffbeb',
                      border: '1px solid #fde68a',
                      borderRadius: '4px'
                    }}
                  >
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      marginBottom: '6px'
                    }}>
                      <div style={{ fontSize: '14px', fontWeight: 500 }}>
                        {change.summary}
                      </div>
                      <div style={{
                        padding: '2px 8px',
                        backgroundColor: change.impactLevel === 'high' ? '#dc2626' :
                                       change.impactLevel === 'medium' ? '#f59e0b' : '#6b7280',
                        color: '#fff',
                        borderRadius: '10px',
                        fontSize: '11px',
                        fontWeight: 600,
                        textTransform: 'uppercase'
                      }}>
                        {change.impactLevel}
                      </div>
                    </div>
                    
                    {change.details && (
                      <div style={{ fontSize: '13px', color: '#6b7280' }}>
                        {change.details}
                      </div>
                    )}
                    
                    <div style={{
                      fontSize: '12px',
                      color: '#9ca3af',
                      marginTop: '6px'
                    }}>
                      {new Date(change.timestamp).toLocaleString()}
                      {change.triggeredBy && ` • by ${change.triggeredBy}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Metrics */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '16px',
            marginBottom: '32px'
          }}>
            <MetricCard
              label="Total Incidents"
              value={summary.metrics.totalIncidents.toString()}
              color="#3b82f6"
            />
            <MetricCard
              label="Resolved"
              value={summary.metrics.incidentsResolved.toString()}
              color="#22c55e"
            />
            <MetricCard
              label="Platform Health"
              value={summary.platformHealthState}
              color={summary.platformHealthState === 'healthy' ? '#22c55e' : '#f59e0b'}
            />
          </div>
        </div>
        
        {/* Footer */}
        <div style={{
          padding: '20px 32px',
          borderTop: '2px solid #e5e7eb',
          backgroundColor: '#f9fafb',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div style={{ fontSize: '14px', color: '#6b7280' }}>
            {hasUnacknowledged 
              ? 'Please acknowledge after reviewing this handover'
              : 'Handover already acknowledged'}
          </div>
          
          <div style={{ display: 'flex', gap: '12px' }}>
            {hasUnacknowledged && (
              <button
                onClick={handleAcknowledge}
                style={{
                  padding: '12px 24px',
                  backgroundColor: '#3b82f6',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '15px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#2563eb'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#3b82f6'}
              >
                ✓ Acknowledge Handover
              </button>
            )}
            
            {!hasUnacknowledged && (
              <button
                onClick={() => setExpanded(false)}
                style={{
                  padding: '12px 24px',
                  backgroundColor: '#6b7280',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '15px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Incident Handover Card
 */
function IncidentHandoverCard({ incident }: { incident: IncidentHandoverStatus }) {
  const severityColors = {
    critical: '#dc2626',
    major: '#f97316',
    minor: '#f59e0b',
    warning: '#eab308'
  };
  
  const statusColors = {
    active: '#dc2626',
    monitoring: '#f59e0b',
    resolved: '#22c55e',
    escalated: '#7c3aed'
  };
  
  const color = severityColors[incident.severity];
  const statusColor = statusColors[incident.status];
  
  const hoursSinceDetection = (Date.now() - incident.detectedAt) / (1000 * 60 * 60);
  const hoursSinceLastAction = (Date.now() - incident.lastActionAt) / (1000 * 60 * 60);
  
  return (
    <div style={{
      border: `2px solid ${color}`,
      borderRadius: '8px',
      padding: '16px',
      backgroundColor: '#fff'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '12px'
      }}>
        <div>
          <div style={{
            fontSize: '16px',
            fontWeight: 600,
            color: '#1f2937',
            marginBottom: '4px'
          }}>
            {incident.incidentId}
          </div>
          <div style={{
            fontSize: '12px',
            color: '#6b7280'
          }}>
            Detected {hoursSinceDetection.toFixed(1)}h ago
          </div>
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-end' }}>
          <div style={{
            padding: '4px 10px',
            backgroundColor: color,
            color: '#fff',
            borderRadius: '12px',
            fontSize: '11px',
            fontWeight: 600,
            textTransform: 'uppercase'
          }}>
            {incident.severity}
          </div>
          
          <div style={{
            padding: '4px 10px',
            backgroundColor: statusColor + '20',
            border: `1px solid ${statusColor}`,
            color: statusColor,
            borderRadius: '12px',
            fontSize: '11px',
            fontWeight: 600,
            textTransform: 'uppercase'
          }}>
            {incident.status}
          </div>
        </div>
      </div>
      
      {/* Current Situation */}
      <div style={{
        padding: '12px',
        backgroundColor: '#f9fafb',
        borderRadius: '4px',
        marginBottom: '12px'
      }}>
        <div style={{
          fontSize: '12px',
          fontWeight: 600,
          color: '#6b7280',
          marginBottom: '6px',
          textTransform: 'uppercase',
          letterSpacing: '0.5px'
        }}>
          Current Situation
        </div>
        <div style={{ fontSize: '14px', color: '#1f2937' }}>
          {incident.currentSituation}
        </div>
      </div>
      
      {/* Ownership */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: '13px',
        marginBottom: '8px'
      }}>
        <span style={{ color: '#6b7280' }}>Owner:</span>
        <span style={{ fontWeight: 500, color: incident.currentOwner ? '#1f2937' : '#dc2626' }}>
          {incident.currentOwner || 'UNASSIGNED'}
        </span>
      </div>
      
      {incident.lastAcknowledgedBy && (
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '13px',
          marginBottom: '8px'
        }}>
          <span style={{ color: '#6b7280' }}>Acknowledged by:</span>
          <span style={{ fontWeight: 500 }}>
            {incident.lastAcknowledgedBy}
          </span>
        </div>
      )}
      
      {/* Actions Taken */}
      {incident.actionsTaken.length > 0 && (
        <div style={{ marginBottom: '12px' }}>
          <div style={{
            fontSize: '12px',
            fontWeight: 600,
            color: '#6b7280',
            marginBottom: '6px',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            Actions Taken
          </div>
          <ul style={{
            margin: 0,
            paddingLeft: '20px',
            fontSize: '13px',
            color: '#4b5563'
          }}>
            {incident.actionsTaken.slice(0, 3).map((action, idx) => (
              <li key={idx}>{action}</li>
            ))}
          </ul>
        </div>
      )}
      
      {/* Next Steps */}
      {incident.nextSteps && (
        <div style={{
          padding: '10px 12px',
          backgroundColor: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: '4px',
          fontSize: '13px',
          color: '#1e40af'
        }}>
          <span style={{ fontWeight: 600 }}>Next: </span>
          {incident.nextSteps}
        </div>
      )}
      
      {/* Warnings */}
      {(incident.spansMultipleShifts || hoursSinceLastAction > 4) && (
        <div style={{
          marginTop: '12px',
          padding: '8px 12px',
          backgroundColor: '#fef3c7',
          border: '1px solid #fde68a',
          borderRadius: '4px',
          fontSize: '12px',
          color: '#92400e'
        }}>
          {incident.spansMultipleShifts && '⚠ Spans multiple shifts'}
          {incident.spansMultipleShifts && hoursSinceLastAction > 4 && ' • '}
          {hoursSinceLastAction > 4 && `⚠ No action in ${hoursSinceLastAction.toFixed(1)}h`}
        </div>
      )}
    </div>
  );
}

/**
 * Metric Card
 */
function MetricCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{
      padding: '16px',
      backgroundColor: '#f9fafb',
      border: '1px solid #e5e7eb',
      borderRadius: '6px'
    }}>
      <div style={{
        fontSize: '12px',
        fontWeight: 600,
        color: '#6b7280',
        marginBottom: '8px',
        textTransform: 'uppercase',
        letterSpacing: '0.5px'
      }}>
        {label}
      </div>
      <div style={{
        fontSize: '24px',
        fontWeight: 700,
        color: color,
        textTransform: 'capitalize'
      }}>
        {value}
      </div>
    </div>
  );
}

/**
 * Compact Handover Indicator
 * For header/toolbar
 */
export function CompactHandoverIndicator() {
  const { hasUnacknowledged } = useUnacknowledgedHandover();
  const [showPanel, setShowPanel] = useState(false);
  
  if (!hasUnacknowledged) return null;
  
  return (
    <>
      <button
        onClick={() => setShowPanel(true)}
        style={{
          padding: '8px 16px',
          backgroundColor: '#fef3c7',
          border: '2px solid #f59e0b',
          borderRadius: '6px',
          fontSize: '14px',
          fontWeight: 600,
          color: '#92400e',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          animation: 'pulse 2s ease-in-out infinite'
        }}
      >
        <span style={{ fontSize: '18px' }}>⚠</span>
        <span>Shift Handover Pending</span>
      </button>
      
      {showPanel && (
        <ShiftHandoverPanel onAcknowledge={() => setShowPanel(false)} />
      )}
      
      <style>
        {`
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.8; }
          }
        `}
      </style>
    </>
  );
}
