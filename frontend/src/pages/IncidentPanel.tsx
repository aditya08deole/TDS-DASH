import React, { useState, useEffect } from 'react';
import { AlertTriangle, Clock, MapPin, TrendingUp } from 'lucide-react';
import GlassCard from '../components/GlassCard';
import IncidentCard from '../components/incident/IncidentCard';
import IncidentAcknowledgment from '../components/incident/IncidentAcknowledgment';
import AlertHistory from '../components/incident/AlertHistory';
import { useIncidentStore } from '../store/useIncidentStore';
import { useAuthStore } from '../store/useAuthStore';
import { useNavigate } from 'react-router-dom';
import { IncidentNote } from '../types/incident';

/**
 * Incident Overview Panel
 * Central command view for all active incidents
 * Designed for government control room at 2 AM
 */

const IncidentPanel: React.FC = () => {
  const { incidents, systemState, focusIncident, acknowledgeIncident, addIncidentNote, evaluateEscalations } = useIncidentStore();
  const { user } = useAuthStore();
  const [filter, setFilter] = useState<'all' | 'emergency' | 'critical' | 'warning' | 'informational'>('all');
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const navigate = useNavigate();
  
  // Run escalation evaluation every minute
  useEffect(() => {
    const interval = setInterval(() => {
      evaluateEscalations();
    }, 60000);
    return () => clearInterval(interval);
  }, [evaluateEscalations]);
  
  const selectedIncident = selectedIncidentId 
    ? incidents.find(i => i.id === selectedIncidentId) 
    : null;
  
  const filteredIncidents = filter === 'all' 
    ? incidents 
    : incidents.filter(i => i.severity === filter);
  
  const handleFocusIncident = (incidentId: string) => {
    setSelectedIncidentId(incidentId);
    const incident = incidents.find(i => i.id === incidentId);
    if (incident?.coordinates) {
      focusIncident(incidentId);
      // Don't auto-navigate, let user choose
    }
  };
  
  const handleAcknowledge = (incidentId: string, notes: string) => {
    const username = user?.username || 'Operator';
    acknowledgeIncident(incidentId, username, notes);
  };
  
  const handleAddNote = (incidentId: string, note: IncidentNote) => {
    addIncidentNote(incidentId, note);
  };
  
  return (
    <div style={{
      padding: '24px',
      maxWidth: '1600px',
      margin: '0 auto',
      paddingTop: systemState.mode !== 'normal' ? '100px' : '24px' // Account for emergency banner
    }}>
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{
          fontSize: '32px',
          fontWeight: 800,
          color: 'var(--text-primary)',
          marginBottom: '8px',
          letterSpacing: '-0.5px'
        }}>
          Incident Response Center
        </h1>
        <p style={{
          fontSize: '16px',
          color: 'var(--text-secondary)',
          fontWeight: 500
        }}>
          Active monitoring and decision support for water quality infrastructure
        </p>
      </div>
      
      {/* Summary Stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
        marginBottom: '32px'
      }}>
        <GlassCard>
          <div style={{ padding: '20px' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '12px'
            }}>
              <AlertTriangle size={24} color="#f59e0b" />
              <span style={{
                fontSize: '36px',
                fontWeight: 800,
                color: 'var(--text-primary)'
              }}>
                {systemState.summary.totalIncidents}
              </span>
            </div>
            <div style={{
              fontSize: '14px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.3px'
            }}>
              Total Incidents
            </div>
          </div>
        </GlassCard>
        
        <GlassCard>
          <div style={{ padding: '20px' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '12px'
            }}>
              <AlertTriangle size={24} color="#dc2626" />
              <span style={{
                fontSize: '36px',
                fontWeight: 800,
                color: '#dc2626'
              }}>
                {systemState.summary.emergencyCount + systemState.summary.criticalCount}
              </span>
            </div>
            <div style={{
              fontSize: '14px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.3px'
            }}>
              Critical/Emergency
            </div>
          </div>
        </GlassCard>
        
        <GlassCard>
          <div style={{ padding: '20px' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '12px'
            }}>
              <MapPin size={24} color="#3b82f6" />
              <span style={{
                fontSize: '36px',
                fontWeight: 800,
                color: 'var(--text-primary)'
              }}>
                {systemState.summary.affectedLocations}
              </span>
            </div>
            <div style={{
              fontSize: '14px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.3px'
            }}>
              Affected Locations
            </div>
          </div>
        </GlassCard>
        
        <GlassCard>
          <div style={{ padding: '20px' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '12px'
            }}>
              <Clock size={24} color="#8b5cf6" />
              <span style={{
                fontSize: '36px',
                fontWeight: 800,
                color: 'var(--text-primary)'
              }}>
                {systemState.summary.oldestUnresolved 
                  ? Math.floor(systemState.summary.oldestUnresolved.elapsedMinutes / 60) 
                  : 0}h
              </span>
            </div>
            <div style={{
              fontSize: '14px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              textTransform: 'uppercase',
              letterSpacing: '0.3px'
            }}>
              Longest Active
            </div>
          </div>
        </GlassCard>
      </div>
      
      {/* Filter Tabs */}
      <div style={{
        display: 'flex',
        gap: '12px',
        marginBottom: '24px',
        borderBottom: '2px solid var(--border-default)',
        paddingBottom: '0'
      }}>
        {(['all', 'emergency', 'critical', 'warning', 'informational'] as const).map(f => {
          const counts = {
            all: incidents.length,
            emergency: systemState.summary.emergencyCount,
            critical: systemState.summary.criticalCount,
            warning: incidents.filter(i => i.severity === 'warning').length,
            informational: incidents.filter(i => i.severity === 'informational').length
          };
          
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                padding: '12px 20px',
                backgroundColor: filter === f ? 'var(--primary-color)' : 'transparent',
                color: filter === f ? 'white' : 'var(--text-secondary)',
                border: 'none',
                borderBottom: filter === f ? '2px solid var(--primary-color)' : '2px solid transparent',
                borderRadius: '6px 6px 0 0',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.2s',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              {f.toUpperCase()}
              <span style={{
                backgroundColor: filter === f ? 'rgba(255, 255, 255, 0.2)' : 'var(--bg-tertiary)',
                padding: '2px 8px',
                borderRadius: '12px',
                fontSize: '12px',
                fontWeight: 800
              }}>
                {counts[f]}
              </span>
            </button>
          );
        })}
      </div>
      
      {/* Incident List */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: selectedIncident ? '1fr 400px' : '1fr',
        gap: '24px'
      }}>
        <div>
          {filteredIncidents.length === 0 ? (
            <GlassCard>
              <div style={{
                padding: '60px 20px',
                textAlign: 'center'
              }}>
                <TrendingUp size={48} color="var(--status-success)" style={{ margin: '0 auto 16px' }} />
                <h3 style={{
                  fontSize: '20px',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  marginBottom: '8px'
                }}>
                  All Systems Nominal
                </h3>
                <p style={{
                  fontSize: '15px',
                  color: 'var(--text-secondary)',
                  fontWeight: 500
                }}>
                  No {filter !== 'all' ? filter : ''} incidents detected. All monitoring stations operating within normal parameters.
                </p>
              </div>
            </GlassCard>
          ) : (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '16px'
            }}>
              {filteredIncidents.map(incident => (
                <div
                  key={incident.id}
                  style={{
                    border: selectedIncident?.id === incident.id ? '2px solid var(--primary-color)' : 'none',
                    borderRadius: '12px'
                  }}
                >
                  <IncidentCard
                    incident={incident}
                    onFocus={() => handleFocusIncident(incident.id)}
                    onAcknowledge={() => handleAcknowledge(incident.id, '')}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
        
        {/* Selected Incident Details */}
        {selectedIncident && (
          <div style={{
            position: 'sticky',
            top: '120px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            maxHeight: 'calc(100vh - 140px)',
            overflowY: 'auto'
          }}>
            <IncidentAcknowledgment
              incident={selectedIncident}
              onAcknowledge={(notes) => handleAcknowledge(selectedIncident.id, notes)}
              onAddNote={(note) => handleAddNote(selectedIncident.id, note)}
              currentUser={user?.username || 'Operator'}
            />
            
            <AlertHistory
              alerts={selectedIncident.relatedAlerts}
              maxDisplay={15}
            />
            
            <button
              onClick={() => {
                if (selectedIncident.coordinates) {
                  navigate('/map');
                }
              }}
              style={{
                padding: '12px',
                backgroundColor: 'var(--primary-color)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 700,
                cursor: 'pointer',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}
            >
              View on Map
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default IncidentPanel;
