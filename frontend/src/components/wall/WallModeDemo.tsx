/**
 * Wall Mode Demo
 * Control room display simulation with Anime.js motion system
 */

import React, { useState, useEffect } from 'react';
import { WallModeLayout } from './WallModeLayout';
import { useAnimatedMetric, useIncidentRotation } from '../../services/motion/useWallMotion';
import type { SystemHealth } from '../../services/motion/wallMotion';
import '../../styles/wallMotion.css';

interface Incident {
  id: string;
  location: string;
  severity: string;
  description: string;
  timestamp: string;
}

export const WallModeDemo: React.FC = () => {
  const [systemHealth, setSystemHealth] = useState<SystemHealth>('normal');
  const [incidentCount, setIncidentCount] = useState(3);
  const [affectedLocations, setAffectedLocations] = useState(2);
  const [incidents, setIncidents] = useState<Incident[]>([
    {
      id: 'inc-1',
      location: 'Pump Station A',
      severity: 'critical',
      description: 'High temperature detected - immediate attention required',
      timestamp: '2 minutes ago'
    },
    {
      id: 'inc-2',
      location: 'Treatment Plant B',
      severity: 'major',
      description: 'Pressure fluctuation in main valve',
      timestamp: '15 minutes ago'
    },
    {
      id: 'inc-3',
      location: 'Reservoir C',
      severity: 'major',
      description: 'Flow rate below expected threshold',
      timestamp: '28 minutes ago'
    }
  ]);

  const { displayValue: animatedIncidentCount } = useAnimatedMetric({ value: incidentCount, previousValue: incidents.length - 1 });
  const { displayValue: animatedLocationCount } = useAnimatedMetric({ value: affectedLocations, previousValue: affectedLocations - 1 });

  // Incident rotation
  const currentIncidentIndex = useIncidentRotation({ 
    incidents: incidents.map(i => i.id),
    holdDuration: 8000 
  });

  const addIncident = () => {
    const newIncident: Incident = {
      id: `inc-${Date.now()}`,
      location: 'Distribution Point D',
      severity: 'critical',
      description: 'EMERGENCY: System failure detected',
      timestamp: 'Just now'
    };
    setIncidents(prev => [...prev, newIncident]);
    setIncidentCount(prev => prev + 1);
    setAffectedLocations(prev => prev + 1);
    setSystemHealth('critical');
  };

  const degradeSystem = () => {
    setSystemHealth('degraded');
  };

  const normalizeSystem = () => {
    setSystemHealth('normal');
    setIncidents([]);
    setIncidentCount(0);
    setAffectedLocations(0);
  };

  return (
    <WallModeLayout systemHealth={systemHealth}>
      <div style={{ maxWidth: '100%' }}>
        {/* Control Panel (hidden in wall mode) */}
        <div className="wall-hide" style={{
          marginBottom: '32px',
          padding: '20px',
          background: 'rgba(255,255,255,0.05)',
          borderRadius: '8px'
        }}>
          <h3 style={{ marginTop: 0, marginBottom: '16px' }}>Simulation Controls</h3>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              onClick={addIncident}
              style={{
                padding: '10px 16px',
                background: '#f44336',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              Add Critical Incident
            </button>
            <button
              onClick={degradeSystem}
              style={{
                padding: '10px 16px',
                background: '#ff9800',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              Degrade System
            </button>
            <button
              onClick={normalizeSystem}
              style={{
                padding: '10px 16px',
                background: '#4caf50',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              Normalize System
            </button>
          </div>
        </div>

        {/* Key Metrics */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '24px',
          marginBottom: '48px'
        }}>
          <div className="wall-metric-card">
            <div className="wall-metric-label">Active Incidents</div>
            <div className="wall-metric-value animated-metric">
              {Math.round(animatedIncidentCount)}
            </div>
          </div>
          <div className="wall-metric-card">
            <div className="wall-metric-label">Affected Locations</div>
            <div className="wall-metric-value animated-metric">
              {Math.round(animatedLocationCount)}
            </div>
          </div>
          <div className="wall-metric-card">
            <div className="wall-metric-label">Total Devices</div>
            <div className="wall-metric-value">156</div>
          </div>
          <div className="wall-metric-card">
            <div className="wall-metric-label">Response Time</div>
            <div className="wall-metric-value">2.4m</div>
          </div>
        </div>

        {/* Incident Display */}
        {incidents.length > 0 && (
          <div>
            <h2>Active Incidents</h2>
            <div className="incident-rotation-container">
              {incidents.map((incident, index) => (
                <div
                  key={incident.id}
                  className="wall-incident-card"
                  style={{
                    padding: '24px',
                    background: 'rgba(244, 67, 54, 0.1)',
                    border: '2px solid #f44336',
                    borderRadius: '12px',
                    opacity: index === currentIncidentIndex ? 1 : 0,
                    pointerEvents: index === currentIncidentIndex ? 'auto' : 'none',
                    position: index === currentIncidentIndex ? 'relative' : 'absolute',
                    transition: 'opacity 1500ms ease-in-out'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                    <div>
                      <div style={{ fontSize: '14px', textTransform: 'uppercase', letterSpacing: '1px', opacity: 0.7 }}>
                        {incident.location}
                      </div>
                      <h3 className="incident-title" style={{ margin: '8px 0', fontSize: '24px' }}>
                        {incident.description}
                      </h3>
                    </div>
                    <span style={{
                      padding: '8px 16px',
                      background: incident.severity === 'critical' ? '#f44336' : '#ff9800',
                      borderRadius: '6px',
                      fontSize: '12px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '1px'
                    }}>
                      {incident.severity}
                    </span>
                  </div>
                  <div className="incident-meta" style={{ fontSize: '14px', opacity: 0.7 }}>
                    {incident.timestamp}
                  </div>
                </div>
              ))}
            </div>
            {incidents.length > 1 && (
              <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '14px', opacity: 0.5 }}>
                Rotating through {incidents.length} incidents • 8s hold • 1.5s transition
              </div>
            )}
          </div>
        )}

        {/* No Incidents State */}
        {incidents.length === 0 && (
          <div style={{
            padding: '80px',
            textAlign: 'center',
            background: 'rgba(76, 175, 80, 0.1)',
            border: '2px solid #4caf50',
            borderRadius: '12px'
          }}>
            <h2 style={{ color: '#4caf50', marginBottom: '16px' }}>All Systems Operational</h2>
            <p style={{ fontSize: '18px', opacity: 0.7 }}>No active incidents</p>
          </div>
        )}

        {/* Guide (hidden in wall mode) */}
        <div className="wall-hide" style={{
          marginTop: '48px',
          padding: '20px',
          background: 'rgba(33, 150, 243, 0.1)',
          border: '1px solid #2196f3',
          borderRadius: '8px',
          fontSize: '13px'
        }}>
          <strong style={{ display: 'block', marginBottom: '12px' }}>Wall Mode Behaviors:</strong>
          <ul style={{ margin: 0, paddingLeft: '20px' }}>
            <li><strong>Entry/Exit:</strong> Calm 2-second layout reconfiguration with typography scaling</li>
            <li><strong>Status Breathing:</strong> Very slow 6-second cycle for degraded/critical states</li>
            <li><strong>Incident Rotation:</strong> 45-second cross-fades when multiple incidents exist</li>
            <li><strong>Metric Updates:</strong> Gentle 1.5-second numeric interpolation</li>
            <li><strong>Fatigue Reduction:</strong> Motion slows after prolonged display (1+ hour)</li>
            <li><strong>No Loops:</strong> All motion stops when system is stable</li>
            <li><strong>Distance Optimized:</strong> Large text, high contrast, visible from several meters</li>
          </ul>
        </div>
      </div>
    </WallModeLayout>
  );
};

export default WallModeDemo;
