/**
 * React Hooks for Trust Motion
 */

import { useEffect, useRef, useCallback, useState } from 'react';
import {
  ConfidenceState,
  AnomalyType,
  TrustMotionConfig,
  DEFAULT_TRUST_MOTION_CONFIG,
  animateConfidenceDegradation,
  animateTrustRestoration,
  animateAnomalyAdvisory,
  clearAnomalyAdvisory,
  showLastKnownGoodBadge,
  hideLastKnownGoodBadge,
  getConfidenceState
} from './trustMotion';

/**
 * Hook for managing confidence state transitions
 */
export function useConfidenceTransition(
  confidencePercent: number,
  config: TrustMotionConfig = DEFAULT_TRUST_MOTION_CONFIG
) {
  const elementRef = useRef<HTMLDivElement>(null);
  const previousState = useRef<ConfidenceState>(getConfidenceState(confidencePercent));
  const isFirstRender = useRef(true);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const currentState = getConfidenceState(confidencePercent);

    // Skip animation on first render
    if (isFirstRender.current) {
      isFirstRender.current = false;
      previousState.current = currentState;
      element.dataset.confidenceState = currentState;
      return;
    }

    // No change
    if (previousState.current === currentState) return;

    // Determine if degradation or restoration
    const stateOrder = { live: 5, delayed: 4, estimated: 3, stale: 2, offline: 1 };
    const isDegradation = stateOrder[currentState] < stateOrder[previousState.current];

    if (isDegradation) {
      animateConfidenceDegradation(element, previousState.current, currentState, config);
    } else {
      animateTrustRestoration(element, previousState.current, currentState, config);
    }

    previousState.current = currentState;
  }, [confidencePercent, config]);

  return elementRef;
}

/**
 * Hook for last-known-good state
 */
export function useLastKnownGood(
  isDataLive: boolean,
  lastUpdateTimestamp: number,
  config: TrustMotionConfig = DEFAULT_TRUST_MOTION_CONFIG
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (!isDataLive) {
      // Show last-known-good badge
      const minutesAgo = Math.floor((Date.now() - lastUpdateTimestamp) / 60000);
      if (!badgeRef.current) {
        badgeRef.current = showLastKnownGoodBadge(container, minutesAgo, config);
      }
    } else {
      // Hide badge when data resumes
      if (badgeRef.current) {
        hideLastKnownGoodBadge(badgeRef.current, config).then(() => {
          badgeRef.current = null;
        });
      }
    }

    return () => {
      if (badgeRef.current && badgeRef.current.parentNode) {
        badgeRef.current.parentNode.removeChild(badgeRef.current);
        badgeRef.current = null;
      }
    };
  }, [isDataLive, lastUpdateTimestamp, config]);

  return containerRef;
}

/**
 * Hook for anomaly advisory
 */
export function useAnomalyAdvisory(
  hasAnomaly: boolean,
  anomalyType?: AnomalyType,
  config: TrustMotionConfig = DEFAULT_TRUST_MOTION_CONFIG
) {
  const elementRef = useRef<HTMLDivElement>(null);
  const previousAnomaly = useRef(hasAnomaly);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    // Anomaly detected (transition from normal to anomaly)
    if (hasAnomaly && !previousAnomaly.current && anomalyType) {
      animateAnomalyAdvisory(element, anomalyType, config);
    }

    // Anomaly cleared (transition from anomaly to normal)
    if (!hasAnomaly && previousAnomaly.current) {
      clearAnomalyAdvisory(element, config);
    }

    previousAnomaly.current = hasAnomaly;
  }, [hasAnomaly, anomalyType, config]);

  return elementRef;
}

/**
 * Hook combining all trust indicators
 */
export function useTrustIndicators(
  confidencePercent: number,
  isDataLive: boolean,
  lastUpdateTimestamp: number,
  hasAnomaly: boolean = false,
  anomalyType?: AnomalyType,
  config: TrustMotionConfig = DEFAULT_TRUST_MOTION_CONFIG
) {
  const confidenceRef = useConfidenceTransition(confidencePercent, config);
  const lastKnownRef = useLastKnownGood(isDataLive, lastUpdateTimestamp, config);
  const anomalyRef = useAnomalyAdvisory(hasAnomaly, anomalyType, config);

  // Combine refs into single element
  const combinedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (combinedRef.current) {
      // Apply all ref effects to combined element
      if (confidenceRef.current) {
        const confidenceState = confidenceRef.current.dataset.confidenceState;
        if (confidenceState) {
          combinedRef.current.dataset.confidenceState = confidenceState;
        }
      }
    }
  }, [confidenceRef]);

  return combinedRef;
}

/**
 * Hook to track confidence trends
 */
export function useConfidenceTrend(confidencePercent: number, windowSize: number = 10) {
  const [trend, setTrend] = useState<'stable' | 'improving' | 'degrading'>('stable');
  const history = useRef<number[]>([]);

  useEffect(() => {
    history.current.push(confidencePercent);
    if (history.current.length > windowSize) {
      history.current.shift();
    }

    if (history.current.length >= 3) {
      const recent = history.current.slice(-3);
      const isImproving = recent.every((val, i) => i === 0 || val >= recent[i - 1]);
      const isDegrading = recent.every((val, i) => i === 0 || val <= recent[i - 1]);

      if (isImproving && recent[recent.length - 1] > recent[0]) {
        setTrend('improving');
      } else if (isDegrading && recent[recent.length - 1] < recent[0]) {
        setTrend('degrading');
      } else {
        setTrend('stable');
      }
    }
  }, [confidencePercent, windowSize]);

  return trend;
}
