import React, { useState } from 'react';
import { 
  CheckCircle, Clock, AlertTriangle, FileText, User, 
  TrendingUp, Bell, BellOff, ChevronDown, ChevronUp 
} from 'lucide-react';
import { Incident, IncidentNote } from '../../types/incident';

interface IncidentAcknowledgmentProps {
  incident: Incident;
  onAcknowledge: (notes: string) => void;
  onAddNote: (note: IncidentNote) => void;
  currentUser: string;
}

/**
 * Incident Acknowledgment and Notes Component
 * Allows operators to acknowledge incidents, add investigation notes, and track actions
 */

const IncidentAcknowledgment: React.FC<IncidentAcknowledgmentProps> = ({
  incident,
  onAcknowledge,
  onAddNote,
  currentUser
}) => {
  const [showAckForm, setShowAckForm] = useState(false);
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [ackNotes, setAckNotes] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteType, setNoteType] = useState<IncidentNote['type']>('investigation');
  const [showHistory, setShowHistory] = useState(false);
  
  const getLifecycleColor = (lifecycle: Incident['lifecycle']) => {
    switch (lifecycle) {
      case 'detected':
        return '#3b82f6';
      case 'ongoing':
        return '#f59e0b';
      case 'escalated':
        return '#dc2626';
      case 'acknowledged':
        return '#8b5cf6';
      case 'resolved':
        return '#10b981';
      default:
        return '#6b7280';
    }
  };
  
  const getLifecycleLabel = (lifecycle: Incident['lifecycle']) => {
    return lifecycle.charAt(0).toUpperCase() + lifecycle.slice(1).replace('_', ' ');
  };
  
  const handleAcknowledge = () => {
    if (ackNotes.trim()) {
      onAcknowledge(ackNotes.trim());
      setAckNotes('');
      setShowAckForm(false);
    }
  };
  
  const handleAddNote = () => {
    if (noteContent.trim()) {
      const note: IncidentNote = {
        id: `note-${Date.now()}`,
        timestamp: new Date().toISOString(),
        author: currentUser,
        content: noteContent.trim(),
        type: noteType
      };
      onAddNote(note);
      setNoteContent('');
      setShowNoteForm(false);
    }
  };
  
  const notes: IncidentNote[] = []; // Would come from incident.notes in full implementation
  if (incident.acknowledged && incident.acknowledgedNotes) {
    notes.push({
      id: 'ack',
      timestamp: incident.acknowledgedAt!,
      author: incident.acknowledgedBy!,
      content: incident.acknowledgedNotes,
      type: 'acknowledgment'
    });
  }
  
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
          <FileText size={20} color="var(--text-primary)" />
          <h3 style={{
            fontSize: '16px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            margin: 0
          }}>
            Incident Management
          </h3>
        </div>
        
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 12px',
          backgroundColor: getLifecycleColor(incident.lifecycle) + '20',
          border: `1px solid ${getLifecycleColor(incident.lifecycle)}`,
          borderRadius: '6px'
        }}>
          <span style={{
            fontSize: '13px',
            fontWeight: 700,
            color: getLifecycleColor(incident.lifecycle),
            textTransform: 'uppercase',
            letterSpacing: '0.3px'
          }}>
            {getLifecycleLabel(incident.lifecycle)}
          </span>
        </div>
      </div>
      
      {/* Status Information */}
      <div style={{
        padding: '16px 20px',
        backgroundColor: 'var(--bg-tertiary)',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px'
      }}>
        {/* Alert Count */}
        <div>
          <div style={{
            fontSize: '12px',
            color: 'var(--text-tertiary)',
            fontWeight: 600,
            marginBottom: '6px',
            textTransform: 'uppercase',
            letterSpacing: '0.3px'
          }}>
            Consolidated Alerts
          </div>
          <div style={{
            fontSize: '24px',
            fontWeight: 800,
            color: 'var(--text-primary)'
          }}>
            {incident.alertCount}
          </div>
          <div style={{
            fontSize: '11px',
            color: 'var(--text-secondary)',
            marginTop: '4px'
          }}>
            {incident.notificationsSuppressed ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <BellOff size={12} />
                Notifications suppressed
              </span>
            ) : (
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Bell size={12} />
                Notifications active
              </span>
            )}
          </div>
        </div>
        
        {/* Escalation Level */}
        {incident.escalationLevel > 0 && (
          <div>
            <div style={{
              fontSize: '12px',
              color: 'var(--text-tertiary)',
              fontWeight: 600,
              marginBottom: '6px',
              textTransform: 'uppercase',
              letterSpacing: '0.3px'
            }}>
              Escalation Level
            </div>
            <div style={{
              fontSize: '24px',
              fontWeight: 800,
              color: '#dc2626'
            }}>
              Level {incident.escalationLevel}
            </div>
            <div style={{
              fontSize: '11px',
              color: 'var(--text-secondary)',
              marginTop: '4px'
            }}>
              {incident.escalationHistory.length} escalation{incident.escalationHistory.length !== 1 ? 's' : ''}
            </div>
          </div>
        )}
        
        {/* Time Active */}
        <div>
          <div style={{
            fontSize: '12px',
            color: 'var(--text-tertiary)',
            fontWeight: 600,
            marginBottom: '6px',
            textTransform: 'uppercase',
            letterSpacing: '0.3px'
          }}>
            Time Active
          </div>
          <div style={{
            fontSize: '24px',
            fontWeight: 800,
            color: 'var(--text-primary)'
          }}>
            {Math.floor(incident.elapsedMinutes / 60)}h {incident.elapsedMinutes % 60}m
          </div>
          <div style={{
            fontSize: '11px',
            color: 'var(--text-secondary)',
            marginTop: '4px'
          }}>
            Since {new Date(incident.startTime).toLocaleTimeString()}
          </div>
        </div>
      </div>
      
      {/* Acknowledgment Section */}
      {!incident.acknowledged ? (
        <div style={{ padding: '20px' }}>
          {!showAckForm ? (
            <button
              onClick={() => setShowAckForm(true)}
              style={{
                width: '100%',
                padding: '14px',
                backgroundColor: 'var(--primary-color)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'opacity 0.2s',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
              onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
            >
              <CheckCircle size={18} />
              Acknowledge Incident
            </button>
          ) : (
            <div style={{
              backgroundColor: 'var(--bg-tertiary)',
              padding: '16px',
              borderRadius: '8px'
            }}>
              <div style={{
                fontSize: '14px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                marginBottom: '12px'
              }}>
                Acknowledge and Add Notes
              </div>
              <textarea
                value={ackNotes}
                onChange={(e) => setAckNotes(e.target.value)}
                placeholder="Describe investigation status, actions taken, or additional context..."
                style={{
                  width: '100%',
                  minHeight: '100px',
                  padding: '12px',
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: '6px',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  fontFamily: 'inherit',
                  resize: 'vertical',
                  marginBottom: '12px'
                }}
              />
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={handleAcknowledge}
                  disabled={!ackNotes.trim()}
                  style={{
                    flex: 1,
                    padding: '10px',
                    backgroundColor: 'var(--status-success)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: ackNotes.trim() ? 'pointer' : 'not-allowed',
                    opacity: ackNotes.trim() ? 1 : 0.5
                  }}
                >
                  Confirm Acknowledgment
                </button>
                <button
                  onClick={() => {
                    setShowAckForm(false);
                    setAckNotes('');
                  }}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: 'transparent',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '6px',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div style={{
          padding: '20px',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          borderTop: '1px solid rgba(16, 185, 129, 0.3)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '8px'
          }}>
            <CheckCircle size={20} color="#10b981" />
            <span style={{
              fontSize: '14px',
              fontWeight: 700,
              color: '#10b981'
            }}>
              Incident Acknowledged
            </span>
          </div>
          <div style={{
            fontSize: '13px',
            color: 'var(--text-secondary)',
            marginLeft: '30px'
          }}>
            By <strong>{incident.acknowledgedBy}</strong> at{' '}
            {new Date(incident.acknowledgedAt!).toLocaleString()}
          </div>
          {incident.acknowledgedNotes && (
            <div style={{
              marginTop: '12px',
              marginLeft: '30px',
              padding: '12px',
              backgroundColor: 'var(--bg-secondary)',
              borderRadius: '6px',
              fontSize: '13px',
              color: 'var(--text-primary)',
              lineHeight: '1.6'
            }}>
              {incident.acknowledgedNotes}
            </div>
          )}
        </div>
      )}
      
      {/* Escalation History */}
      {incident.escalationHistory.length > 0 && (
        <div style={{
          padding: '20px',
          borderTop: '1px solid var(--border-default)'
        }}>
          <button
            onClick={() => setShowHistory(!showHistory)}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0',
              backgroundColor: 'transparent',
              border: 'none',
              cursor: 'pointer',
              marginBottom: showHistory ? '16px' : '0'
            }}
          >
            <span style={{
              fontSize: '14px',
              fontWeight: 700,
              color: 'var(--text-primary)',
              textTransform: 'uppercase',
              letterSpacing: '0.3px'
            }}>
              Escalation History ({incident.escalationHistory.length})
            </span>
            {showHistory ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
          
          {showHistory && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {incident.escalationHistory.map((event, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '12px',
                    backgroundColor: 'var(--bg-tertiary)',
                    borderLeft: '3px solid #dc2626',
                    borderRadius: '6px'
                  }}
                >
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '6px'
                  }}>
                    <span style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: '#dc2626'
                    }}>
                      Level {event.fromLevel} → Level {event.toLevel}
                    </span>
                    <span style={{
                      fontSize: '11px',
                      color: 'var(--text-tertiary)'
                    }}>
                      {new Date(event.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div style={{
                    fontSize: '12px',
                    color: 'var(--text-secondary)',
                    lineHeight: '1.5'
                  }}>
                    {event.reason}
                  </div>
                  <div style={{
                    fontSize: '11px',
                    color: 'var(--text-tertiary)',
                    marginTop: '4px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.3px'
                  }}>
                    Trigger: {event.triggerType.replace('_', ' ')}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      
      {/* Suppression Warning */}
      {incident.notificationsSuppressed && (
        <div style={{
          padding: '16px 20px',
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          borderTop: '1px solid rgba(245, 158, 11, 0.3)',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '12px'
        }}>
          <BellOff size={18} color="#f59e0b" style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <div style={{
              fontSize: '13px',
              fontWeight: 700,
              color: '#f59e0b',
              marginBottom: '4px'
            }}>
              Notifications Suppressed
            </div>
            <div style={{
              fontSize: '12px',
              color: 'var(--text-secondary)',
              lineHeight: '1.5'
            }}>
              {incident.suppressionReason || 'High alert frequency - notifications paused to prevent fatigue. Incident remains active and monitored.'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default IncidentAcknowledgment;
