/**
 * Trust System Demo
 * Demonstrates confidence state transitions
 */

import React, { useState, useEffect } from 'react';
import { DataValueWithTrust } from './DataValueWithTrust';
import { TrustIndicator } from './TrustIndicator';
import { AnomalyType } from '../../services/motion/trustMotion';
import '../../styles/trustMotion.css';

export const TrustMotionDemo: React.FC = () => {
  const [temperature, setTemperature] = useState(72.5);
  const [confidence, setConfidence] = useState(100);
  const [isLive, setIsLive] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(Date.now());
  const [hasAnomaly, setHasAnomaly] = useState(false);
  const [anomalyType, setAnomalyType] = useState<AnomalyType>('flatline');

  // Simulate confidence degradation
  const simulateDegradation = () => {
    let currentConfidence = 100;
    const interval = setInterval(() => {
      currentConfidence -= 10;
      setConfidence(Math.max(0, currentConfidence));
      if (currentConfidence <= 0) {
        clearInterval(interval);
        setIsLive(false);
      }
    }, 500);
  };

  // Simulate restoration
  const simulateRestoration = () => {
    setIsLive(true);
    setLastUpdate(Date.now());
    let currentConfidence = confidence;
    const interval = setInterval(() => {
      currentConfidence += 15;
      setConfidence(Math.min(100, currentConfidence));
      if (currentConfidence >= 100) {
        clearInterval(interval);
      }
    }, 300);
  };

  // Simulate anomaly
  const simulateAnomaly = (type: AnomalyType) => {
    setAnomalyType(type);
    setHasAnomaly(true);
    setTimeout(() => setHasAnomaly(false), 5000);
  };

  // Auto-update temperature when live
  useEffect(() => {
    if (isLive && confidence >= 95) {
      const interval = setInterval(() => {
        setTemperature(prev => prev + (Math.random() - 0.5) * 2);
        setLastUpdate(Date.now());
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [isLive, confidence]);

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>Data Trust & Confidence Motion System</h1>
      <p style={{ marginBottom: '24px', color: '#666' }}>
        Trust degradation feels gradual and honest. Restoration feels deliberate and confirmed.
      </p>

      {/* Control Panel */}
      <div style={{
        marginBottom: '32px',
        padding: '20px',
        background: '#f5f5f5',
        borderRadius: '8px',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <button
          onClick={simulateDegradation}
          style={{
            padding: '10px 16px',
            background: '#ff5722',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 600
          }}
        >
          Simulate Degradation (3s)
        </button>
        <button
          onClick={simulateRestoration}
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
          Restore Trust
        </button>
        <button
          onClick={() => simulateAnomaly('flatline')}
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
          Simulate Flatline
        </button>
        <button
          onClick={() => simulateAnomaly('impossible')}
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
          Simulate Impossible Value
        </button>
        <button
          onClick={() => {
            setConfidence(95);
            setIsLive(true);
          }}
          style={{
            padding: '10px 16px',
            background: '#2196f3',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 600
          }}
        >
          Set to Delayed
        </button>
        <button
          onClick={() => {
            setConfidence(65);
            setIsLive(true);
          }}
          style={{
            padding: '10px 16px',
            background: '#9e9e9e',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 600
          }}
        >
          Set to Estimated
        </button>
      </div>

      {/* Data Display Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '24px',
        marginBottom: '32px'
      }}>
        <DataValueWithTrust
          value={temperature}
          unit="°F"
          label="Temperature Sensor"
          confidencePercent={confidence}
          isDataLive={isLive}
          lastUpdateTimestamp={lastUpdate}
          hasAnomaly={hasAnomaly}
          anomalyType={anomalyType}
          showConfidenceBar={true}
        />

        <DataValueWithTrust
          value={145}
          unit="PSI"
          label="Pressure Sensor"
          confidencePercent={100}
          isDataLive={true}
          lastUpdateTimestamp={Date.now()}
          showConfidenceBar={true}
        />

        <DataValueWithTrust
          value={87.3}
          unit="%"
          label="Flow Rate"
          confidencePercent={82}
          isDataLive={true}
          lastUpdateTimestamp={Date.now() - 120000}
          showConfidenceBar={true}
        />
      </div>

      {/* Trust Indicator Examples */}
      <div style={{
        padding: '20px',
        background: '#fff',
        borderRadius: '8px',
        border: '1px solid #e0e0e0'
      }}>
        <h3 style={{ marginTop: 0 }}>Confidence States</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '100px', fontSize: '13px', fontWeight: 600 }}>Live (100%)</div>
            <TrustIndicator confidencePercent={100} showLabel={true} showPercentage={true} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '100px', fontSize: '13px', fontWeight: 600 }}>Delayed (85%)</div>
            <TrustIndicator confidencePercent={85} showLabel={true} showPercentage={true} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '100px', fontSize: '13px', fontWeight: 600 }}>Estimated (65%)</div>
            <TrustIndicator confidencePercent={65} showLabel={true} showPercentage={true} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '100px', fontSize: '13px', fontWeight: 600 }}>Stale (35%)</div>
            <TrustIndicator confidencePercent={35} showLabel={true} showPercentage={true} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '100px', fontSize: '13px', fontWeight: 600 }}>Offline (0%)</div>
            <TrustIndicator confidencePercent={0} showLabel={true} showPercentage={true} />
          </div>
        </div>
      </div>

      {/* Behavior Guide */}
      <div style={{
        marginTop: '32px',
        padding: '20px',
        background: '#e3f2fd',
        borderRadius: '8px',
        fontSize: '13px'
      }}>
        <strong style={{ display: 'block', marginBottom: '12px' }}>Trust Motion Behaviors:</strong>
        <ul style={{ margin: 0, paddingLeft: '20px' }}>
          <li><strong>Degradation:</strong> Slow (3s), linear desaturation/opacity reduction</li>
          <li><strong>Restoration:</strong> Deliberate (1.2s), single green confirmation flash</li>
          <li><strong>Last-Known-Good:</strong> Badge fades in when data freezes</li>
          <li><strong>Anomaly Advisory:</strong> One-time outline emphasis + icon</li>
          <li><strong>Motion Hierarchy:</strong> Always subordinate to incident severity</li>
          <li><strong>No False Reassurance:</strong> Motion never exaggerates certainty</li>
        </ul>
      </div>
    </div>
  );
};

export default TrustMotionDemo;
