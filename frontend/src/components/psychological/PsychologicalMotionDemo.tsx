/**
 * Psychological State & Emotional Regulation Motion System - Interactive Demo
 * 
 * Demonstrates emotionally intelligent motion:
 * 1. Calm-by-Default Behavior
 * 2. Urgency-on-Demand Activation
 * 3. Emotional Gradient Transitions
 * 4. Reassurance Motion for Resolution
 * 5. Fatigue-Aware Intensity Reduction
 */

import React, { useState } from 'react';
import { EmotionalStateContainer, SystemHealthBadge } from './EmotionalStateContainer';
import { UrgencyIndicator, AttentionBadge, BreathingBanner } from './UrgencyIndicator';
import { IncidentLifecycleCard, ResolutionToast } from './ResolutionAnimation';
import { useSystemHealth, useFatigueAwareMotion } from '../../services/motion/usePsychologicalMotion';
import type { SystemHealth } from '../../services/motion/psychologicalMotion';
import '../../styles/psychologicalMotion.css';

interface DemoIncident {
  id: string;
  title: string;
  severity: string;
  location: string;
  timestamp: string;
  description: string;
  unacknowledged: boolean;
}

export const PsychologicalMotionDemo: React.FC = () => {
  const { systemHealth, setSystemHealth, isCalm, isUrgent } = useSystemHealth('normal');
  const { intensityMultiplier, elapsedMinutes, isFatigueReductionActive, reset: resetFatigue } = useFatigueAwareMotion();

  const [incidents, setIncidents] = useState<DemoIncident[]>([
    {
      id: 'INC-001',
      title: 'High Temperature Alert',
      severity: 'critical',
      location: 'Pump Station A',
      timestamp: '2 minutes ago',
      description: 'Temperature reading exceeded safe threshold. Immediate attention required.',
      unacknowledged: true
    },
    {
      id: 'INC-002',
      title: 'Pressure Fluctuation',
      severity: 'major',
      location: 'Treatment Plant B',
      timestamp: '15 minutes ago',
      description: 'Abnormal pressure variations detected in main valve system.',
      unacknowledged: false
    }
  ]);

  const [resolvedMessage, setResolvedMessage] = useState<string | null>(null);
  const [showBreathingBanner, setShowBreathingBanner] = useState(false);

  const handleAcknowledge = (id: string) => {
    setIncidents(prev =>
      prev.map(inc =>
        inc.id === id ? { ...inc, unacknowledged: false } : inc
      )
    );
  };

  const handleResolve = (id: string) => {
    const incident = incidents.find(i => i.id === id);
    if (incident) {
      setResolvedMessage(`Incident ${incident.id} resolved successfully`);
      setTimeout(() => {
        setIncidents(prev => prev.filter(i => i.id !== id));
        setTimeout(() => setResolvedMessage(null), 500);
      }, 2500);
    }
  };

  const addIncident = (severity: 'warning' | 'major' | 'critical' | 'emergency') => {
    const newIncident: DemoIncident = {
      id: `INC-${Date.now()}`,
      title: `${severity.charAt(0).toUpperCase() + severity.slice(1)} Incident`,
      severity,
      location: 'Distribution Point D',
      timestamp: 'Just now',
      description: `A ${severity} condition has been detected requiring operator attention.`,
      unacknowledged: true
    };
    setIncidents(prev => [...prev, newIncident]);

    // Auto-adjust system health
    if (severity === 'emergency') setSystemHealth('emergency');
    else if (severity === 'critical') setSystemHealth('critical');
    else if (severity === 'major') setSystemHealth('degraded');
  };

  const clearAllIncidents = () => {
    setIncidents([]);
    setSystemHealth('normal');
  };

  const unacknowledgedCount = incidents.filter(i => i.unacknowledged).length;

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ margin: '0 0 8px 0', fontSize: '28px', fontWeight: 600 }}>
          Psychological State & Emotional Regulation Motion System
        </h1>
        <p style={{ margin: 0, fontSize: '14px', color: '#666' }}>
          Emotionally intelligent motion that regulates stress and reinforces confidence
        </p>
      </div>

      {/* System Status Dashboard */}
      <EmotionalStateContainer systemHealth={systemHealth} className="status-dashboard">
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '20px',
          marginBottom: '32px'
        }}>
          {/* System Health */}
          <div style={{ padding: '20px', background: 'white', borderRadius: '12px', border: '1px solid #e0e0e0' }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#666', textTransform: 'uppercase' }}>
              System Health
            </h3>
            <SystemHealthBadge systemHealth={systemHealth} />
            <div style={{ marginTop: '12px', fontSize: '12px', color: '#999' }}>
              {isCalm ? '✓ All systems operating normally' : '⚠ Attention required'}
            </div>
          </div>

          {/* Active Incidents */}
          <div style={{ padding: '20px', background: 'white', borderRadius: '12px', border: '1px solid #e0e0e0' }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#666', textTransform: 'uppercase' }}>
              Active Incidents
            </h3>
            <div style={{ fontSize: '32px', fontWeight: 700, color: '#333', marginBottom: '8px' }}>
              {incidents.length}
            </div>
            {unacknowledgedCount > 0 && (
              <AttentionBadge
                count={unacknowledgedCount}
                systemHealth={systemHealth}
                label="Unacknowledged"
              />
            )}
          </div>

          {/* Fatigue Management */}
          <div style={{ padding: '20px', background: 'white', borderRadius: '12px', border: '1px solid #e0e0e0' }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#666', textTransform: 'uppercase' }}>
              Fatigue Management
            </h3>
            <div style={{ fontSize: '18px', fontWeight: 600, color: '#333', marginBottom: '8px' }}>
              {isFatigueReductionActive ? (
                <>Motion Intensity: {Math.round(intensityMultiplier * 100)}%</>
              ) : (
                'Normal Speed'
              )}
            </div>
            <div style={{ fontSize: '12px', color: '#999' }}>
              Elapsed: {elapsedMinutes} minutes
            </div>
            <button
              onClick={resetFatigue}
              style={{
                marginTop: '12px',
                padding: '6px 12px',
                background: '#2196f3',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                fontSize: '12px',
                cursor: 'pointer'
              }}
            >
              Reset Timer
            </button>
          </div>
        </div>
      </EmotionalStateContainer>

      {/* Control Panel */}
      <div style={{
        padding: '24px',
        background: 'white',
        borderRadius: '12px',
        border: '1px solid #e0e0e0',
        marginBottom: '32px'
      }}>
        <h2 style={{ margin: '0 0 16px 0', fontSize: '18px' }}>Simulation Controls</h2>
        
        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#666' }}>System Health State</h3>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {(['normal', 'degraded', 'critical', 'emergency'] as SystemHealth[]).map(health => (
              <button
                key={health}
                onClick={() => setSystemHealth(health)}
                style={{
                  padding: '10px 20px',
                  background: systemHealth === health ? '#2196f3' : 'white',
                  color: systemHealth === health ? 'white' : '#333',
                  border: '2px solid #2196f3',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  textTransform: 'capitalize'
                }}
              >
                {health}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#666' }}>Add Incident</h3>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button
              onClick={() => addIncident('warning')}
              style={{
                padding: '10px 20px',
                background: '#ffc107',
                color: '#333',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              + Warning
            </button>
            <button
              onClick={() => addIncident('major')}
              style={{
                padding: '10px 20px',
                background: '#ff9800',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              + Major
            </button>
            <button
              onClick={() => addIncident('critical')}
              style={{
                padding: '10px 20px',
                background: '#f44336',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              + Critical
            </button>
            <button
              onClick={() => addIncident('emergency')}
              style={{
                padding: '10px 20px',
                background: '#d32f2f',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              + Emergency
            </button>
            <button
              onClick={clearAllIncidents}
              style={{
                padding: '10px 20px',
                background: '#4caf50',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              Clear All
            </button>
          </div>
        </div>

        <div>
          <h3 style={{ margin: '0 0 12px 0', fontSize: '14px', color: '#666' }}>Breathing Banner</h3>
          <button
            onClick={() => setShowBreathingBanner(!showBreathingBanner)}
            style={{
              padding: '10px 20px',
              background: showBreathingBanner ? '#e0e0e0' : '#2196f3',
              color: showBreathingBanner ? '#333' : 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 600
            }}
          >
            {showBreathingBanner ? 'Hide Banner' : 'Show Banner'}
          </button>
        </div>
      </div>

      {/* Breathing Banner Demo */}
      <BreathingBanner
        message={
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '20px' }}>ℹ️</span>
            <div>
              <strong>System Notice:</strong> Prolonged conditions detected. Motion intensity reduced for comfort.
            </div>
          </div>
        }
        intensity={isUrgent ? 'urgent' : isCalm ? 'calm' : 'alert'}
        enabled={showBreathingBanner}
      />

      {/* Incident List */}
      <div>
        <h2 style={{ margin: '0 0 16px 0', fontSize: '20px' }}>
          Active Incidents ({incidents.length})
        </h2>

        {incidents.length === 0 ? (
          <EmotionalStateContainer systemHealth="normal">
            <div style={{
              padding: '60px',
              textAlign: 'center',
              background: '#e8f5e9',
              border: '2px solid #4caf50',
              borderRadius: '12px'
            }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>✓</div>
              <h3 style={{ margin: '0 0 8px 0', fontSize: '20px', color: '#2e7d32' }}>
                All Systems Normal
              </h3>
              <p style={{ margin: 0, fontSize: '14px', color: '#666' }}>
                No active incidents. System is calm and stable.
              </p>
            </div>
          </EmotionalStateContainer>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {incidents.map(incident => (
              <UrgencyIndicator
                key={incident.id}
                systemHealth={systemHealth}
                shouldEmphasize={incident.unacknowledged}
                urgencyLevel={incident.severity === 'critical' || incident.severity === 'emergency' ? 'high' : 'medium'}
              >
                <IncidentLifecycleCard
                  incident={incident}
                  onAcknowledge={handleAcknowledge}
                  onResolve={handleResolve}
                />
              </UrgencyIndicator>
            ))}
          </div>
        )}
      </div>

      {/* Principles Section */}
      <div style={{ marginTop: '48px' }}>
        <h2 style={{ margin: '0 0 24px 0', fontSize: '20px' }}>
          Psychological Motion Principles
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
          <PrincipleCard
            title="Calm-by-Default"
            description="Complete stillness during normal operation. Motion silence communicates safety."
            icon="🔇"
            color="#4caf50"
          />
          <PrincipleCard
            title="Urgency-on-Demand"
            description="Motion activates ONLY for elements requiring attention. 'If it moves, it matters.'"
            icon="⚠️"
            color="#ff9800"
          />
          <PrincipleCard
            title="Emotional Gradients"
            description="Smooth transitions between states prevent abrupt emotional shocks."
            icon="📊"
            color="#2196f3"
          />
          <PrincipleCard
            title="Reassurance Motion"
            description="Calm withdrawal on resolution provides emotional closure and trust."
            icon="✓"
            color="#4caf50"
          />
          <PrincipleCard
            title="No-Panic Guarantees"
            description="No flashing, rapid motion, or alarm-like behavior. Slow, controlled emphasis only."
            icon="🛡️"
            color="#9c27b0"
          />
          <PrincipleCard
            title="Fatigue Awareness"
            description="Motion intensity reduces over time during prolonged incidents."
            icon="😴"
            color="#607d8b"
          />
        </div>
      </div>

      {/* Resolution Toast */}
      <ResolutionToast
        message={resolvedMessage || ''}
        visible={resolvedMessage !== null}
        onDismiss={() => setResolvedMessage(null)}
      />
    </div>
  );
};

const PrincipleCard: React.FC<{
  title: string;
  description: string;
  icon: string;
  color: string;
}> = ({ title, description, icon, color }) => (
  <div style={{
    padding: '20px',
    background: 'white',
    border: `2px solid ${color}`,
    borderRadius: '12px'
  }}>
    <div style={{ fontSize: '32px', marginBottom: '12px' }}>{icon}</div>
    <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: 600, color }}>
      {title}
    </h3>
    <p style={{ margin: 0, fontSize: '14px', color: '#666', lineHeight: '1.6' }}>
      {description}
    </p>
  </div>
);

export default PsychologicalMotionDemo;
