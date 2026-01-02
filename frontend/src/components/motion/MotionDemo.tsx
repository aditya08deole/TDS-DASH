/**
 * Motion System Demo
 * Demonstrates severity-driven animations
 */

import React, { useState } from 'react';
import { MotionIncidentCard } from './MotionIncidentCard';
import { BaseIncident } from '../../utils/dataAggregation';
import { SeverityLevel } from '../../services/motion/severityMotion';
import '../../styles/motionSystem.css';

export const MotionDemo: React.FC = () => {
  const [incidents, setIncidents] = useState<BaseIncident[]>([
    {
      id: 'demo-1',
      severity: 'critical',
      status: 'active',
      description: 'High temperature detected at Pump Station A',
      detectedAt: new Date().toISOString(),
      location: { id: 'loc-1', name: 'Pump Station A', region: 'North Sector' },
      affectedDevices: ['device-001'],
      confidenceScore: 94
    }
  ]);

  const addIncident = (severity: SeverityLevel) => {
    const newIncident: BaseIncident = {
      id: `demo-${Date.now()}`,
      severity,
      status: 'active',
      description: `${severity.toUpperCase()} incident detected`,
      detectedAt: new Date().toISOString(),
      location: { id: `loc-${Date.now()}`, name: 'Test Location', region: 'Demo' },
      affectedDevices: ['device-demo'],
      confidenceScore: 90
    };
    setIncidents(prev => [newIncident, ...prev]);
  };

  const escalateIncident = (id: string) => {
    setIncidents(prev => prev.map(inc => {
      if (inc.id === id) {
        const severityMap: Record<string, SeverityLevel> = {
          'minor': 'major',
          'major': 'critical',
          'critical': 'emergency'
        };
        return { ...inc, severity: severityMap[inc.severity] || inc.severity };
      }
      return inc;
    }));
  };

  const acknowledgeIncident = (id: string) => {
    setIncidents(prev => prev.map(inc => 
      inc.id === id ? { ...inc, status: 'acknowledged' as const } : inc
    ));
  };

  const resolveIncident = (id: string) => {
    setIncidents(prev => prev.map(inc => 
      inc.id === id ? { ...inc, status: 'resolved' as const } : inc
    ));
    
    // Remove after animation completes
    setTimeout(() => {
      setIncidents(prev => prev.filter(inc => inc.id !== id));
    }, 600);
  };

  return (
    <div style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }}>
      <h1>Severity-Driven Motion System Demo</h1>
      <p style={{ marginBottom: '24px', color: '#666' }}>
        Watch how incidents animate based on severity and state changes.
        <br />Critical/Emergency incidents pulse until acknowledged.
      </p>

      <div style={{ marginBottom: '24px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button onClick={() => addIncident('minor')} style={{ padding: '8px 16px', background: '#4caf50', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          Add Minor
        </button>
        <button onClick={() => addIncident('major')} style={{ padding: '8px 16px', background: '#ff9800', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          Add Major
        </button>
        <button onClick={() => addIncident('critical')} style={{ padding: '8px 16px', background: '#f44336', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          Add Critical (pulses)
        </button>
        <button onClick={() => addIncident('emergency')} style={{ padding: '8px 16px', background: '#b71c1c', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          Add Emergency (pulses)
        </button>
      </div>

      <div style={{ marginBottom: '24px' }}>
        {incidents.map((incident, index) => (
          <div key={incident.id} style={{ marginBottom: '16px', position: 'relative' }}>
            <MotionIncidentCard
              incident={incident}
              isNew={index === 0}
              onAcknowledge={acknowledgeIncident}
              onResolve={resolveIncident}
            />
            {incident.status === 'active' && incident.severity !== 'emergency' && (
              <button
                onClick={() => escalateIncident(incident.id)}
                style={{
                  position: 'absolute',
                  top: '8px',
                  right: '8px',
                  padding: '4px 8px',
                  fontSize: '11px',
                  background: '#ff5722',
                  color: 'white',
                  border: 'none',
                  borderRadius: '3px',
                  cursor: 'pointer'
                }}
              >
                Escalate
              </button>
            )}
          </div>
        ))}
      </div>

      <div style={{ background: '#f5f5f5', padding: '16px', borderRadius: '8px', fontSize: '13px' }}>
        <strong>Motion Behaviors:</strong>
        <ul style={{ marginTop: '8px', paddingLeft: '20px' }}>
          <li><strong>New Incident:</strong> Gentle fade-in entrance</li>
          <li><strong>Critical/Emergency Active:</strong> Slow breathing pulse (2.5s cycle)</li>
          <li><strong>Escalation:</strong> Quick emphasis motion with color transition</li>
          <li><strong>Acknowledgment:</strong> Flash confirmation, pulse stops</li>
          <li><strong>Resolution:</strong> Gentle fade-out and removal</li>
          <li><strong>Hierarchy:</strong> Max 3 incidents pulse simultaneously</li>
        </ul>
      </div>
    </div>
  );
};

export default MotionDemo;
