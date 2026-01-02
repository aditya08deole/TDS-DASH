/**
 * Trust Indicator Component
 * Visual confidence state display
 */

import React from 'react';
import { useConfidenceTransition } from '../../services/motion/useTrustMotion';
import { getConfidenceState, getConfidenceLabel } from '../../services/motion/trustMotion';
import '../../styles/trustMotion.css';

interface TrustIndicatorProps {
  confidencePercent: number;
  showLabel?: boolean;
  showPercentage?: boolean;
  size?: 'small' | 'medium' | 'large';
}

export const TrustIndicator: React.FC<TrustIndicatorProps> = ({
  confidencePercent,
  showLabel = true,
  showPercentage = false,
  size = 'medium'
}) => {
  const confidenceRef = useConfidenceTransition(confidencePercent);
  const state = getConfidenceState(confidencePercent);
  const label = getConfidenceLabel(state);

  return (
    <div
      ref={confidenceRef}
      className={`trust-indicator trust-indicator-${size}`}
      data-confidence-state={state}
    >
      <div className={`trust-indicator-bar confidence-${state}`}>
        <div
          className="trust-indicator-fill"
          style={{ width: `${confidencePercent}%` }}
        />
      </div>
      {showLabel && (
        <span className="trust-indicator-label">
          {label}
          {showPercentage && ` (${Math.round(confidencePercent)}%)`}
        </span>
      )}
    </div>
  );
};
