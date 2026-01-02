/**
 * On-Call Readiness Indicators
 * 
 * Visual indicators showing:
 * - Who last acknowledged an incident
 * - Whether incident has assigned owner
 * - Escalation status and time since last action
 * - Responsibility gaps
 * 
 * Makes it impossible to silently hand off incidents
 * Prevents "no one is watching" scenarios
 */

import React from 'react';
import { 
  useIncidentOwnershipStatus,
  useResponsibilityGaps,
  useOnCallStatus
} from '../../utils/incidentOwnership';
import { useCurrentShiftContext } from '../../utils/shiftHandover';

/**
 * Incident Ownership Badge
 * Shows ownership status for a single incident
 */
interface IncidentOwnershipBadgeProps {
  incidentId: string;
  compact?: boolean;
}

export function IncidentOwnershipBadge({ incidentId, compact = false }: IncidentOwnershipBadgeProps) {
  const { ownership, isOwned, isAcknowledged, isEscalated, hasGap, owner } = 
    useIncidentOwnershipStatus(incidentId);
  
  if (!ownership) {
    return (
      <div style={{
        padding: compact ? '4px 8px' : '6px 12px',
        backgroundColor: '#fef2f2',
        border: '2px solid #dc2626',
        borderRadius: '6px',
        fontSize: compact ? '11px' : '12px',
        fontWeight: 600,
        color: '#dc2626',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px'
      }}>
        <span>⚠</span>
        <span>NO OWNER</span>
      </div>
    );
  }
  
  if (hasGap) {
    return (
      <div style={{
        padding: compact ? '4px 8px' : '6px 12px',
        backgroundColor: '#fef3c7',
        border: '2px solid #f59e0b',
        borderRadius: '6px',
        fontSize: compact ? '11px' : '12px',
        fontWeight: 600,
        color: '#92400e',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px'
      }}>
        <span>⚠</span>
        <span>RESPONSIBILITY GAP</span>
      </div>
    );
  }
  
  if (isEscalated) {
    const hoursSinceEscalation = ownership.escalatedAt 
      ? (Date.now() - ownership.escalatedAt) / (1000 * 60 * 60)
      : 0;
    
    return (
      <div style={{
        padding: compact ? '4px 8px' : '6px 12px',
        backgroundColor: '#f3e8ff',
        border: '2px solid #7c3aed',
        borderRadius: '6px',
        fontSize: compact ? '11px' : '12px',
        fontWeight: 600,
        color: '#7c3aed',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px'
      }}>
        <span>⬆</span>
        <span>
          ESCALATED
          {!compact && ` ${hoursSinceEscalation.toFixed(1)}h ago`}
        </span>
      </div>
    );
  }
  
  if (!isAcknowledged) {
    return (
      <div style={{
        padding: compact ? '4px 8px' : '6px 12px',
        backgroundColor: '#fef3c7',
        border: '2px solid #f59e0b',
        borderRadius: '6px',
        fontSize: compact ? '11px' : '12px',
        fontWeight: 600,
        color: '#92400e',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px'
      }}>
        <span>⏰</span>
        <span>UNACKNOWLEDGED</span>
      </div>
    );
  }
  
  if (isOwned) {
    const hoursSinceAction = ownership.lastActionAt
      ? (Date.now() - ownership.lastActionAt) / (1000 * 60 * 60)
      : 0;
    
    const isStale = hoursSinceAction > 4;
    
    return (
      <div style={{
        padding: compact ? '4px 8px' : '6px 12px',
        backgroundColor: isStale ? '#fef3c7' : '#f0fdf4',
        border: `2px solid ${isStale ? '#f59e0b' : '#22c55e'}`,
        borderRadius: '6px',
        fontSize: compact ? '11px' : '12px',
        fontWeight: 600,
        color: isStale ? '#92400e' : '#15803d',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px'
      }}>
        <span>{isStale ? '⏱' : '✓'}</span>
        <span>
          {compact ? owner : `${owner} • ${hoursSinceAction.toFixed(1)}h`}
        </span>
      </div>
    );
  }
  
  return null;
}

/**
 * Detailed Ownership Card
 * Full ownership information for incident detail views
 */
interface OwnershipDetailCardProps {
  incidentId: string;
}

export function OwnershipDetailCard({ incidentId }: OwnershipDetailCardProps) {
  const { ownership } = useIncidentOwnershipStatus(incidentId);
  
  if (!ownership) {
    return (
      <div style={{
        padding: '16px',
        backgroundColor: '#fef2f2',
        border: '2px solid #fecaca',
        borderRadius: '8px'
      }}>
        <div style={{
          fontSize: '16px',
          fontWeight: 600,
          color: '#dc2626',
          marginBottom: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <span style={{ fontSize: '24px' }}>⚠</span>
          <span>No Owner Assigned</span>
        </div>
        <div style={{ fontSize: '14px', color: '#991b1b' }}>
          This incident has not been assigned to an operator. It may be overlooked.
        </div>
      </div>
    );
  }
  
  const hoursSinceAction = ownership.lastActionAt
    ? (Date.now() - ownership.lastActionAt) / (1000 * 60 * 60)
    : Infinity;
  
  return (
    <div style={{
      padding: '16px',
      backgroundColor: '#fff',
      border: '1px solid #e5e7eb',
      borderRadius: '8px'
    }}>
      <h3 style={{
        margin: 0,
        fontSize: '14px',
        fontWeight: 600,
        color: '#6b7280',
        marginBottom: '12px',
        textTransform: 'uppercase',
        letterSpacing: '0.5px'
      }}>
        Ownership & Responsibility
      </h3>
      
      {/* Current Owner */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: '8px',
        fontSize: '14px'
      }}>
        <span style={{ color: '#6b7280' }}>Current Owner:</span>
        <span style={{
          fontWeight: 600,
          color: ownership.currentOwner ? '#1f2937' : '#dc2626'
        }}>
          {ownership.currentOwner || 'UNASSIGNED'}
        </span>
      </div>
      
      {/* Acknowledged */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: '8px',
        fontSize: '14px'
      }}>
        <span style={{ color: '#6b7280' }}>Acknowledged:</span>
        <span style={{
          fontWeight: 600,
          color: ownership.acknowledged ? '#22c55e' : '#f59e0b'
        }}>
          {ownership.acknowledged ? `✓ Yes (${ownership.acknowledgedBy})` : '⏰ No'}
        </span>
      </div>
      
      {/* Last Action */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: '12px',
        fontSize: '14px'
      }}>
        <span style={{ color: '#6b7280' }}>Last Action:</span>
        <span style={{
          fontWeight: 600,
          color: hoursSinceAction > 4 ? '#f59e0b' : '#1f2937'
        }}>
          {hoursSinceAction < Infinity 
            ? `${hoursSinceAction.toFixed(1)}h ago by ${ownership.lastActionBy}`
            : 'No actions yet'}
        </span>
      </div>
      
      {/* Escalation */}
      {ownership.escalated && (
        <div style={{
          padding: '12px',
          backgroundColor: '#f3e8ff',
          border: '1px solid #c084fc',
          borderRadius: '6px',
          marginBottom: '12px'
        }}>
          <div style={{
            fontSize: '13px',
            fontWeight: 600,
            color: '#7c3aed',
            marginBottom: '6px'
          }}>
            ⬆ Escalated
          </div>
          <div style={{ fontSize: '13px', color: '#6b21a8' }}>
            To: {ownership.escalatedTo}
          </div>
          <div style={{ fontSize: '13px', color: '#6b21a8' }}>
            By: {ownership.escalatedBy}
          </div>
          <div style={{ fontSize: '13px', color: '#6b21a8' }}>
            {new Date(ownership.escalatedAt || 0).toLocaleString()}
          </div>
          
          {ownership.escalationResponseReceived ? (
            <div style={{
              marginTop: '8px',
              padding: '6px 10px',
              backgroundColor: '#22c55e',
              color: '#fff',
              borderRadius: '4px',
              fontSize: '12px',
              fontWeight: 600
            }}>
              ✓ Response Received
            </div>
          ) : (
            <div style={{
              marginTop: '8px',
              padding: '6px 10px',
              backgroundColor: '#f59e0b',
              color: '#fff',
              borderRadius: '4px',
              fontSize: '12px',
              fontWeight: 600
            }}>
              ⏰ Awaiting Response
            </div>
          )}
        </div>
      )}
      
      {/* Action History */}
      {ownership.actionHistory.length > 0 && (
        <div>
          <div style={{
            fontSize: '13px',
            fontWeight: 600,
            color: '#6b7280',
            marginBottom: '8px',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            Recent Actions
          </div>
          
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}>
            {ownership.actionHistory.slice(-5).reverse().map(action => (
              <div
                key={action.actionId}
                style={{
                  padding: '8px 10px',
                  backgroundColor: '#f9fafb',
                  border: '1px solid #e5e7eb',
                  borderRadius: '4px',
                  fontSize: '12px'
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: '2px' }}>
                  {action.actionType.replace('-', ' ').toUpperCase()}
                </div>
                <div style={{ color: '#6b7280' }}>
                  {action.operatorId} • {new Date(action.timestamp).toLocaleString()}
                </div>
                {action.details && (
                  <div style={{ color: '#374151', marginTop: '4px' }}>
                    {action.details}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Responsibility Gaps Dashboard Widget
 */
export function ResponsibilityGapsDashboard() {
  const gaps = useResponsibilityGaps();
  
  if (!gaps.hasGaps) {
    return (
      <div style={{
        padding: '16px',
        backgroundColor: '#f0fdf4',
        border: '2px solid #bbf7d0',
        borderRadius: '8px',
        textAlign: 'center'
      }}>
        <div style={{
          fontSize: '32px',
          marginBottom: '8px'
        }}>
          ✓
        </div>
        <div style={{
          fontSize: '16px',
          fontWeight: 600,
          color: '#15803d'
        }}>
          No Responsibility Gaps
        </div>
        <div style={{
          fontSize: '14px',
          color: '#22c55e',
          marginTop: '4px'
        }}>
          All incidents have clear ownership
        </div>
      </div>
    );
  }
  
  return (
    <div style={{
      padding: '16px',
      backgroundColor: '#fef2f2',
      border: '2px solid #fecaca',
      borderRadius: '8px'
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: '12px'
      }}>
        <div>
          <h3 style={{
            margin: 0,
            fontSize: '16px',
            fontWeight: 600,
            color: '#dc2626'
          }}>
            ⚠ Responsibility Gaps Detected
          </h3>
          <div style={{
            fontSize: '14px',
            color: '#991b1b',
            marginTop: '4px'
          }}>
            {gaps.gapCount} incident{gaps.gapCount > 1 ? 's' : ''} without clear ownership
          </div>
        </div>
        
        <div style={{
          padding: '8px 16px',
          backgroundColor: '#dc2626',
          color: '#fff',
          borderRadius: '20px',
          fontSize: '20px',
          fontWeight: 700
        }}>
          {gaps.gapCount}
        </div>
      </div>
      
      {/* Breakdown */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        marginTop: '16px'
      }}>
        {gaps.unownedIncidents.length > 0 && (
          <div style={{
            padding: '10px 12px',
            backgroundColor: '#fff',
            border: '1px solid #fecaca',
            borderRadius: '6px',
            fontSize: '14px'
          }}>
            <span style={{ fontWeight: 600, color: '#dc2626' }}>
              {gaps.unownedIncidents.length} unassigned
            </span>
            <span style={{ color: '#6b7280' }}> — No owner assigned</span>
          </div>
        )}
        
        {gaps.unacknowledgedIncidents.length > 0 && (
          <div style={{
            padding: '10px 12px',
            backgroundColor: '#fff',
            border: '1px solid #fde68a',
            borderRadius: '6px',
            fontSize: '14px'
          }}>
            <span style={{ fontWeight: 600, color: '#f59e0b' }}>
              {gaps.unacknowledgedIncidents.length} unacknowledged
            </span>
            <span style={{ color: '#6b7280' }}> — Not yet acknowledged</span>
          </div>
        )}
        
        {gaps.responsibilityGaps.filter(g => 
          g.escalated && !g.escalationResponseReceived
        ).length > 0 && (
          <div style={{
            padding: '10px 12px',
            backgroundColor: '#fff',
            border: '1px solid #c084fc',
            borderRadius: '6px',
            fontSize: '14px'
          }}>
            <span style={{ fontWeight: 600, color: '#7c3aed' }}>
              {gaps.responsibilityGaps.filter(g => g.escalated && !g.escalationResponseReceived).length} awaiting escalation
            </span>
            <span style={{ color: '#6b7280' }}> — No response received</span>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * On-Call Roster Widget
 */
export function OnCallRosterWidget() {
  const { onCallOperators, availableOperator } = useOnCallStatus();
  const currentShift = useCurrentShiftContext();
  
  return (
    <div style={{
      padding: '16px',
      backgroundColor: '#fff',
      border: '1px solid #e5e7eb',
      borderRadius: '8px'
    }}>
      <h3 style={{
        margin: 0,
        fontSize: '14px',
        fontWeight: 600,
        color: '#6b7280',
        marginBottom: '12px',
        textTransform: 'uppercase',
        letterSpacing: '0.5px'
      }}>
        On-Call Roster
      </h3>
      
      {onCallOperators.length === 0 ? (
        <div style={{
          padding: '20px',
          textAlign: 'center',
          color: '#9ca3af',
          fontSize: '14px'
        }}>
          No on-call operators registered
        </div>
      ) : (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}>
          {onCallOperators.map(operator => (
            <div
              key={operator.operatorId}
              style={{
                padding: '12px',
                backgroundColor: operator.available ? '#f0fdf4' : '#f9fafb',
                border: `1px solid ${operator.available ? '#bbf7d0' : '#e5e7eb'}`,
                borderRadius: '6px'
              }}
            >
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <div style={{
                    fontSize: '14px',
                    fontWeight: 600,
                    color: '#1f2937',
                    marginBottom: '4px'
                  }}>
                    {operator.operatorName}
                  </div>
                  <div style={{
                    fontSize: '12px',
                    color: '#6b7280'
                  }}>
                    {operator.role} • Load: {operator.currentLoad}/{operator.maxLoad}
                  </div>
                </div>
                
                <div style={{
                  padding: '4px 10px',
                  backgroundColor: operator.available ? '#22c55e' : '#9ca3af',
                  color: '#fff',
                  borderRadius: '12px',
                  fontSize: '11px',
                  fontWeight: 600
                }}>
                  {operator.available ? '✓ AVAILABLE' : 'BUSY'}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      
      {/* Current Shift Info */}
      {currentShift.currentShift && (
        <div style={{
          marginTop: '12px',
          padding: '12px',
          backgroundColor: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: '6px'
        }}>
          <div style={{
            fontSize: '13px',
            fontWeight: 600,
            color: '#1e40af',
            marginBottom: '4px'
          }}>
            Current Shift
          </div>
          <div style={{ fontSize: '13px', color: '#1e40af' }}>
            {currentShift.currentShift.shiftName}
          </div>
          <div style={{ fontSize: '12px', color: '#3b82f6', marginTop: '2px' }}>
            Primary: {currentShift.currentShift.primaryOperator}
          </div>
        </div>
      )}
    </div>
  );
}
