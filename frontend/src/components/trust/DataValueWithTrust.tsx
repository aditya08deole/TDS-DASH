/**
 * Data Value with Trust Motion
 * Displays values with confidence states
 */

import React from 'react';
import { useConfidenceTransition, useLastKnownGood, useAnomalyAdvisory } from '../../services/motion/useTrustMotion';
import { getConfidenceState, getConfidenceLabel, AnomalyType } from '../../services/motion/trustMotion';
import { TrustIndicator } from './TrustIndicator';
import '../../styles/trustMotion.css';

interface DataValueWithTrustProps {
  value: number | string;
  unit?: string;
  label?: string;
  confidencePercent: number;
  isDataLive: boolean;
  lastUpdateTimestamp: number;
  hasAnomaly?: boolean;
  anomalyType?: AnomalyType;
  showConfidenceBar?: boolean;
}

export const DataValueWithTrust: React.FC<DataValueWithTrustProps> = ({
  value,
  unit = '',
  label = '',
  confidencePercent,
  isDataLive,
  lastUpdateTimestamp,
  hasAnomaly = false,
  anomalyType,
  showConfidenceBar = true
}) => {
  const confidenceRef = useConfidenceTransition(confidencePercent);
  const lastKnownRef = useLastKnownGood(isDataLive, lastUpdateTimestamp);
  const anomalyRef = useAnomalyAdvisory(hasAnomaly, anomalyType);

  const state = getConfidenceState(confidencePercent);
  const stateLabel = getConfidenceLabel(state);

  // Combine refs
  const containerRef = React.useCallback((node: HTMLDivElement | null) => {
    if (node) {
      if (confidenceRef.current) confidenceRef.current = node;
      if (lastKnownRef.current) lastKnownRef.current = node;
      if (anomalyRef.current) anomalyRef.current = node;
    }
  }, []);

  return (
    <div
      ref={containerRef}
      className={`data-value-trust-container confidence-${state}`}
      data-confidence-state={state}
    >
      {label && <div className="data-value-label">{label}</div>}
      
      <div className="data-value-main">
        <span className="data-value-number">
          {typeof value === 'number' ? value.toFixed(1) : value}
        </span>
        {unit && <span className="data-value-unit">{unit}</span>}
      </div>

      {showConfidenceBar && (
        <TrustIndicator
          confidencePercent={confidencePercent}
          showLabel={false}
          size="small"
        />
      )}

      <div className="data-value-meta">
        <span className={`data-value-state state-${state}`}>
          {stateLabel}
        </span>
        {!isDataLive && (
          <span className="data-value-frozen">
            (Frozen)
          </span>
        )}
      </div>
    </div>
  );
};

export default DataValueWithTrust;
