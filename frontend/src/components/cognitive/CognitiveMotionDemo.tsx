/**
 * Cognitive Load Reduction Motion System - Interactive Demo
 * 
 * Demonstrates all cognitive motion capabilities:
 * 1. Progressive Disclosure
 * 2. Focus Dimming
 * 3. Error Prevention
 * 4. Sequential Attention Guidance
 * 5. Quiet State Management
 * 6. Fatigue-Aware Motion
 */

import React, { useState } from 'react';
import { FocusDimmingContainer, FocusableCard, FocusClearButton } from './FocusDimming';
import { ErrorPreventionButton, AffectedElement, ConfirmationDialog } from './ErrorPreventionButton';
import { SequentialAttentionGuide, SequentialLayer, IncidentDetailView } from './SequentialAttentionGuide';
import { useProgressiveDisclosure, useQuietState, useFatigueAwareMotion } from '../../services/motion/useCognitiveMotion';
import '../../styles/cognitiveMotion.css';

interface DemoIncident {
  id: string;
  title: string;
  severity: 'emergency' | 'critical' | 'major' | 'warning';
  location: string;
  timestamp: string;
  description: string;
  deviceCount: number;
}

export const CognitiveMotionDemo: React.FC = () => {
  const [activeDemo, setActiveDemo] = useState<string>('overview');
  const [incidents] = useState<DemoIncident[]>([
    {
      id: 'INC-001',
      title: 'High Temperature Alert',
      severity: 'critical',
      location: 'Pump Station A',
      timestamp: '2 minutes ago',
      description: 'Temperature reading exceeded safe threshold. Immediate attention required.',
      deviceCount: 3
    },
    {
      id: 'INC-002',
      title: 'Pressure Fluctuation',
      severity: 'major',
      location: 'Treatment Plant B',
      timestamp: '15 minutes ago',
      description: 'Abnormal pressure variations detected in main valve system.',
      deviceCount: 2
    },
    {
      id: 'INC-003',
      title: 'Flow Rate Warning',
      severity: 'warning',
      location: 'Reservoir C',
      timestamp: '28 minutes ago',
      description: 'Flow rate below expected threshold. Monitor for degradation.',
      deviceCount: 1
    }
  ]);

  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  
  const { isQuiet, enterQuiet, exitQuiet } = useQuietState();
  const { elapsedMinutes, reductionMultiplier, isFatigueReductionActive, resetTimer } = useFatigueAwareMotion();

  const handleAcknowledge = (incidentId: string) => {
    setSelectedIncidentId(incidentId);
    setConfirmationOpen(true);
  };

  const handleConfirmAcknowledge = async () => {
    // Simulate acknowledgment
    await new Promise(resolve => setTimeout(resolve, 1000));
    console.log(`Acknowledged incident: ${selectedIncidentId}`);
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ margin: '0 0 8px 0', fontSize: '28px', fontWeight: 600 }}>
          Cognitive Load Reduction Motion System
        </h1>
        <p style={{ margin: 0, fontSize: '14px', color: '#666' }}>
          Motion that reduces thinking and prevents errors
        </p>
      </div>

      {/* System Status */}
      <div style={{
        display: 'flex',
        gap: '16px',
        padding: '16px',
        background: isQuiet ? '#e8f5e9' : '#fff3e0',
        border: `2px solid ${isQuiet ? '#4caf50' : '#ff9800'}`,
        borderRadius: '8px',
        marginBottom: '32px'
      }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
            System State
          </div>
          <div style={{ fontSize: '18px', fontWeight: 700 }}>
            {isQuiet ? '✓ Quiet (No Motion)' : '⚠ Active (Motion Enabled)'}
          </div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
            Fatigue Management
          </div>
          <div style={{ fontSize: '14px' }}>
            {isFatigueReductionActive ? (
              <>Motion Reduced: {Math.round(reductionMultiplier * 100)}%</>
            ) : (
              'Normal Speed'
            )}
            <span style={{ marginLeft: '8px', fontSize: '12px', opacity: 0.7 }}>
              ({elapsedMinutes}m elapsed)
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            onClick={isQuiet ? exitQuiet : enterQuiet}
            style={{
              padding: '8px 16px',
              background: isQuiet ? '#ff9800' : '#4caf50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 600
            }}
          >
            {isQuiet ? 'Activate Motion' : 'Enter Quiet State'}
          </button>
          <button
            onClick={resetTimer}
            style={{
              padding: '8px 16px',
              background: '#2196f3',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 600
            }}
          >
            Reset Timer
          </button>
        </div>
      </div>

      {/* Demo Navigation */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '32px', flexWrap: 'wrap' }}>
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'progressive', label: 'Progressive Disclosure' },
          { id: 'focus', label: 'Focus Dimming' },
          { id: 'error', label: 'Error Prevention' },
          { id: 'sequential', label: 'Sequential Attention' }
        ].map(demo => (
          <button
            key={demo.id}
            onClick={() => setActiveDemo(demo.id)}
            style={{
              padding: '10px 20px',
              background: activeDemo === demo.id ? '#2196f3' : 'white',
              color: activeDemo === demo.id ? 'white' : '#333',
              border: '2px solid #2196f3',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 600,
              transition: 'all 200ms ease'
            }}
          >
            {demo.label}
          </button>
        ))}
      </div>

      {/* Demo Content */}
      <div style={{ minHeight: '400px' }}>
        {activeDemo === 'overview' && <OverviewDemo incidents={incidents} />}
        {activeDemo === 'progressive' && <ProgressiveDisclosureDemo incidents={incidents} />}
        {activeDemo === 'focus' && <FocusDimmingDemo incidents={incidents} />}
        {activeDemo === 'error' && (
          <ErrorPreventionDemo
            incidents={incidents}
            onAcknowledge={handleAcknowledge}
          />
        )}
        {activeDemo === 'sequential' && <SequentialAttentionDemo incidents={incidents} />}
      </div>

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={confirmationOpen}
        title="Acknowledge Incident"
        message={
          <div>
            <p>Are you sure you want to acknowledge this incident?</p>
            <p style={{ fontWeight: 600, marginTop: '12px' }}>
              This action will update the incident status and notify the team.
            </p>
          </div>
        }
        confirmLabel="Yes, Acknowledge"
        cancelLabel="Cancel"
        actionType="high-risk"
        onConfirm={handleConfirmAcknowledge}
        onCancel={() => {
          setConfirmationOpen(false);
          setSelectedIncidentId(null);
        }}
        affectedIds={
          selectedIncidentId
            ? incidents.find(i => i.id === selectedIncidentId)?.deviceCount
              ? Array(incidents.find(i => i.id === selectedIncidentId)!.deviceCount)
                  .fill(0)
                  .map((_, i) => `device-${i}`)
              : []
            : []
        }
      />
    </div>
  );
};

/* ============================================
   Individual Demo Sections
   ============================================ */

const OverviewDemo: React.FC<{ incidents: DemoIncident[] }> = () => (
  <div>
    <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>Cognitive Motion Principles</h2>
    
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
      <PrincipleCard
        title="Motion Reduces Thinking"
        description="Animations guide attention and sequence understanding. Never decorative."
        icon="🧠"
      />
      <PrincipleCard
        title="Quiet by Default"
        description="No motion during normal/stable states. Motion silence = 'all is well'."
        icon="🔇"
      />
      <PrincipleCard
        title="Error Prevention"
        description="Motion cues encourage deliberate action without fear or alarm."
        icon="⚠️"
      />
      <PrincipleCard
        title="Progressive Disclosure"
        description="Reveal information on demand. Help operators track what changed."
        icon="📊"
      />
      <PrincipleCard
        title="Focus Guidance"
        description="Dim non-relevant content. Guide attention without tunnel vision."
        icon="🎯"
      />
      <PrincipleCard
        title="Fatigue Awareness"
        description="Reduce motion frequency during prolonged incidents."
        icon="😴"
      />
    </div>
  </div>
);

const ProgressiveDisclosureDemo: React.FC<{ incidents: DemoIncident[] }> = ({ incidents }) => {
  const incident = incidents[0];
  const { isExpanded, toggle, containerRef } = useProgressiveDisclosure();

  return (
    <div>
      <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>Progressive Disclosure</h2>
      <p style={{ color: '#666', marginBottom: '24px' }}>
        Smooth height + opacity transitions. Helps operators track where new information appeared.
      </p>

      <div ref={containerRef} className="progressive-disclosure">
        <div className="disclosure-summary">
          <h3 style={{ margin: '0 0 8px 0' }}>{incident.title}</h3>
          <div style={{ fontSize: '14px', color: '#666' }}>
            {incident.location} • {incident.timestamp}
          </div>
        </div>

        <button className="disclosure-toggle" onClick={toggle}>
          <span className="toggle-icon" data-expanded={isExpanded}>
            {isExpanded ? '▼' : '▶'}
          </span>
          <span className="toggle-label">
            {isExpanded ? 'Hide Details' : 'Show Details'}
          </span>
        </button>

        <div data-disclosure-content className="disclosure-content">
          <div style={{ padding: '16px 0' }}>
            <p style={{ margin: '0 0 12px 0' }}>{incident.description}</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <strong>Severity:</strong> {incident.severity}
              </div>
              <div>
                <strong>Affected Devices:</strong> {incident.deviceCount}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const FocusDimmingDemo: React.FC<{ incidents: DemoIncident[] }> = ({ incidents }) => (
  <div>
    <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>Focus Dimming</h2>
    <p style={{ color: '#666', marginBottom: '24px' }}>
      Click a card to focus. Others dim to guide attention. Click again to clear.
    </p>

    <FocusDimmingContainer>
      <FocusClearButton label="Clear Focus (Return to Overview)" />
      {incidents.map(incident => (
        <FocusableCard key={incident.id} focusId={incident.id}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
            <div>
              <h3 style={{ margin: '0 0 4px 0', fontSize: '16px' }}>{incident.title}</h3>
              <div style={{ fontSize: '13px', color: '#666' }}>
                {incident.location} • {incident.timestamp}
              </div>
            </div>
            <span style={{
              padding: '4px 8px',
              background: incident.severity === 'critical' ? '#f44336' : '#ff9800',
              color: 'white',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 700,
              textTransform: 'uppercase'
            }}>
              {incident.severity}
            </span>
          </div>
        </FocusableCard>
      ))}
    </FocusDimmingContainer>
  </div>
);

const ErrorPreventionDemo: React.FC<{
  incidents: DemoIncident[];
  onAcknowledge: (id: string) => void;
}> = ({ incidents, onAcknowledge }) => {
  const incident = incidents[0];

  return (
    <div>
      <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>Error Prevention</h2>
      <p style={{ color: '#666', marginBottom: '24px' }}>
        High-impact actions have confirmation cues. Motion shows consequence without fear.
      </p>

      <div style={{ display: 'grid', gap: '20px' }}>
        <AffectedElement affectId="device-0">
          <div style={{ padding: '16px', background: '#f5f5f5', borderRadius: '8px' }}>
            <strong>Device 1:</strong> Pump Station A - Main Unit
          </div>
        </AffectedElement>
        <AffectedElement affectId="device-1">
          <div style={{ padding: '16px', background: '#f5f5f5', borderRadius: '8px' }}>
            <strong>Device 2:</strong> Pump Station A - Backup Unit
          </div>
        </AffectedElement>
        <AffectedElement affectId="device-2">
          <div style={{ padding: '16px', background: '#f5f5f5', borderRadius: '8px' }}>
            <strong>Device 3:</strong> Pump Station A - Sensor Array
          </div>
        </AffectedElement>

        <div style={{ marginTop: '16px', display: 'flex', gap: '12px' }}>
          <ErrorPreventionButton
            actionType="low-risk"
            onConfirm={async () => {
              await new Promise(resolve => setTimeout(resolve, 500));
              console.log('Low risk action confirmed');
            }}
            variant="primary"
          >
            View History
          </ErrorPreventionButton>

          <ErrorPreventionButton
            actionType="medium-risk"
            onConfirm={async () => {
              await new Promise(resolve => setTimeout(resolve, 500));
              console.log('Medium risk action confirmed');
            }}
            variant="warning"
          >
            Escalate Incident
          </ErrorPreventionButton>

          <ErrorPreventionButton
            actionType="high-risk"
            onConfirm={() => onAcknowledge(incident.id)}
            affectedIds={['device-0', 'device-1', 'device-2']}
            variant="danger"
          >
            Acknowledge Incident
          </ErrorPreventionButton>
        </div>
      </div>
    </div>
  );
};

const SequentialAttentionDemo: React.FC<{ incidents: DemoIncident[] }> = ({ incidents }) => {
  const [showDetail, setShowDetail] = useState(false);
  const incident = incidents[0];

  return (
    <div>
      <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>Sequential Attention Guidance</h2>
      <p style={{ color: '#666', marginBottom: '24px' }}>
        Staggered entry guides reading order. Reduces missed information during stress.
      </p>

      <button
        onClick={() => setShowDetail(!showDetail)}
        style={{
          padding: '10px 20px',
          background: '#2196f3',
          color: 'white',
          border: 'none',
          borderRadius: '6px',
          cursor: 'pointer',
          fontWeight: 600,
          marginBottom: '24px'
        }}
      >
        {showDetail ? 'Hide Detail View' : 'Show Detail View'}
      </button>

      {showDetail && (
        <IncidentDetailView
          incident={{
            id: incident.id,
            title: incident.title,
            severity: incident.severity,
            location: incident.location,
            timestamp: incident.timestamp,
            description: incident.description,
            diagnostics: (
              <div style={{ padding: '12px', background: '#f5f5f5', borderRadius: '6px' }}>
                <p style={{ margin: '0 0 8px 0' }}>• Temperature: 95°C (threshold: 85°C)</p>
                <p style={{ margin: '0 0 8px 0' }}>• Pressure: Normal range</p>
                <p style={{ margin: 0 }}>• Flow rate: 120 L/min (expected: 100-130 L/min)</p>
              </div>
            ),
            recommendedActions: (
              <ul style={{ margin: 0, paddingLeft: '20px' }}>
                <li>Reduce pump speed to 80%</li>
                <li>Activate backup cooling system</li>
                <li>Monitor temperature for next 15 minutes</li>
              </ul>
            )
          }}
          autoTrigger={true}
        />
      )}
    </div>
  );
};

const PrincipleCard: React.FC<{
  title: string;
  description: string;
  icon: string;
}> = ({ title, description, icon }) => (
  <div style={{
    padding: '20px',
    background: 'white',
    border: '1px solid #e0e0e0',
    borderRadius: '8px'
  }}>
    <div style={{ fontSize: '32px', marginBottom: '12px' }}>{icon}</div>
    <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: 600 }}>{title}</h3>
    <p style={{ margin: 0, fontSize: '14px', color: '#666', lineHeight: '1.6' }}>
      {description}
    </p>
  </div>
);

export default CognitiveMotionDemo;
