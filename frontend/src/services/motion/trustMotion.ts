/**
 * Data Trust, Confidence, and Reliability Motion System
 * "Trust degradation feels gradual and honest, restoration feels deliberate"
 */

import anime from 'animejs';

export type ConfidenceState = 
  | 'live'        // Live & Verified (100% confidence)
  | 'delayed'     // Recent but delayed (80-99% confidence)
  | 'estimated'   // Interpolated/calculated (50-79% confidence)
  | 'stale'       // Old but valid (20-49% confidence)
  | 'offline';    // No connection (0% confidence)

export type AnomalyType = 
  | 'flatline'      // No variance over time
  | 'impossible'    // Value outside physical limits
  | 'erratic'       // Sudden inexplicable changes
  | 'repeated';     // Same value repeating unnaturally

export interface TrustMotionConfig {
  enableMotion: boolean;
  degradationDuration: number;  // Slow erosion (seconds, not milliseconds)
  restorationDuration: number;  // Deliberate confirmation
  anomalyEmphasisDuration: number; // One-time advisory
}

export const DEFAULT_TRUST_MOTION_CONFIG: TrustMotionConfig = {
  enableMotion: true,
  degradationDuration: 3000,      // 3 seconds for gradual erosion
  restorationDuration: 1200,      // 1.2 seconds for deliberate restoration
  anomalyEmphasisDuration: 600    // Brief one-time emphasis
};

/**
 * Visual properties per confidence state
 */
export const CONFIDENCE_VISUAL_STATES = {
  live: {
    opacity: 1.0,
    saturation: 100,
    blur: 0,
    color: '#2c3e50',
    borderStyle: 'solid'
  },
  delayed: {
    opacity: 0.9,
    saturation: 85,
    blur: 0,
    color: '#7f8c8d',
    borderStyle: 'solid'
  },
  estimated: {
    opacity: 0.75,
    saturation: 60,
    blur: 0.5,
    color: '#95a5a6',
    borderStyle: 'dashed'
  },
  stale: {
    opacity: 0.6,
    saturation: 40,
    blur: 1,
    color: '#bdc3c7',
    borderStyle: 'dotted'
  },
  offline: {
    opacity: 0.4,
    saturation: 0,
    blur: 1.5,
    color: '#ecf0f1',
    borderStyle: 'dotted'
  }
};

/**
 * Animate Confidence Degradation
 * Slow, progressive visual softening
 */
export function animateConfidenceDegradation(
  element: HTMLElement,
  fromState: ConfidenceState,
  toState: ConfidenceState,
  config: TrustMotionConfig = DEFAULT_TRUST_MOTION_CONFIG
): Promise<void> {
  if (!config.enableMotion) {
    applyConfidenceStateInstantly(element, toState);
    return Promise.resolve();
  }

  const from = CONFIDENCE_VISUAL_STATES[fromState];
  const to = CONFIDENCE_VISUAL_STATES[toState];

  return new Promise((resolve) => {
    anime({
      targets: element,
      opacity: [from.opacity, to.opacity],
      filter: [
        `saturate(${from.saturation}%) blur(${from.blur}px)`,
        `saturate(${to.saturation}%) blur(${to.blur}px)`
      ],
      color: [from.color, to.color],
      duration: config.degradationDuration, // SLOW (3 seconds)
      easing: 'linear', // Constant erosion, no acceleration
      complete: () => {
        element.dataset.confidenceState = toState;
        resolve();
      }
    });
  });
}

/**
 * Animate Trust Restoration
 * Controlled return to normal with single confirmation
 */
export function animateTrustRestoration(
  element: HTMLElement,
  fromState: ConfidenceState,
  toState: ConfidenceState,
  config: TrustMotionConfig = DEFAULT_TRUST_MOTION_CONFIG
): Promise<void> {
  if (!config.enableMotion) {
    applyConfidenceStateInstantly(element, toState);
    return Promise.resolve();
  }

  const from = CONFIDENCE_VISUAL_STATES[fromState];
  const to = CONFIDENCE_VISUAL_STATES[toState];

  return new Promise((resolve) => {
    // Phase 1: Restoration
    anime({
      targets: element,
      opacity: [from.opacity, to.opacity],
      filter: [
        `saturate(${from.saturation}%) blur(${from.blur}px)`,
        `saturate(${to.saturation}%) blur(${to.blur}px)`
      ],
      color: [from.color, to.color],
      duration: config.restorationDuration,
      easing: 'easeOutCubic', // Deliberate settle
      complete: () => {
        // Phase 2: Single subtle confirmation emphasis
        anime({
          targets: element,
          backgroundColor: ['rgba(76, 175, 80, 0.15)', 'rgba(76, 175, 80, 0)'],
          duration: 400,
          easing: 'easeOutQuad',
          complete: () => {
            element.dataset.confidenceState = toState;
            resolve();
          }
        });
      }
    });
  });
}

/**
 * Apply confidence state instantly (no motion)
 */
export function applyConfidenceStateInstantly(
  element: HTMLElement,
  state: ConfidenceState
): void {
  const visual = CONFIDENCE_VISUAL_STATES[state];
  element.style.opacity = visual.opacity.toString();
  element.style.filter = `saturate(${visual.saturation}%) blur(${visual.blur}px)`;
  element.style.color = visual.color;
  element.dataset.confidenceState = state;
}

/**
 * Show Last-Known-Good Badge
 * Fades in badge indicating last verification time
 */
export function showLastKnownGoodBadge(
  container: HTMLElement,
  minutesAgo: number,
  config: TrustMotionConfig = DEFAULT_TRUST_MOTION_CONFIG
): HTMLElement {
  // Create badge element
  const badge = document.createElement('div');
  badge.className = 'trust-last-known-badge';
  badge.textContent = `Last verified ${minutesAgo}m ago`;
  badge.style.opacity = '0';
  container.appendChild(badge);

  if (config.enableMotion) {
    anime({
      targets: badge,
      opacity: [0, 1],
      translateY: [-5, 0],
      duration: 600,
      easing: 'easeOutQuad'
    });
  } else {
    badge.style.opacity = '1';
  }

  return badge;
}

/**
 * Hide Last-Known-Good Badge
 */
export function hideLastKnownGoodBadge(
  badge: HTMLElement,
  config: TrustMotionConfig = DEFAULT_TRUST_MOTION_CONFIG
): Promise<void> {
  return new Promise((resolve) => {
    if (config.enableMotion) {
      anime({
        targets: badge,
        opacity: [1, 0],
        translateY: [0, -5],
        duration: 400,
        easing: 'easeInQuad',
        complete: () => {
          if (badge.parentNode) badge.parentNode.removeChild(badge);
          resolve();
        }
      });
    } else {
      if (badge.parentNode) badge.parentNode.removeChild(badge);
      resolve();
    }
  });
}

/**
 * One-time Anomaly Advisory Motion
 * Brief outline emphasis, never looping
 */
export function animateAnomalyAdvisory(
  element: HTMLElement,
  anomalyType: AnomalyType,
  config: TrustMotionConfig = DEFAULT_TRUST_MOTION_CONFIG
): Promise<void> {
  if (!config.enableMotion) return Promise.resolve();

  // Store original state
  const originalOutline = element.style.outline || 'none';

  return new Promise((resolve) => {
    // Brief outline flash
    anime({
      targets: element,
      outline: [
        '0px solid rgba(255, 152, 0, 0)',
        '2px solid rgba(255, 152, 0, 0.8)',
        '0px solid rgba(255, 152, 0, 0)'
      ],
      duration: config.anomalyEmphasisDuration,
      easing: 'easeInOutQuad',
      complete: () => {
        element.style.outline = originalOutline;
        
        // Show advisory icon (if not already present)
        if (!element.querySelector('.trust-anomaly-icon')) {
          const icon = document.createElement('span');
          icon.className = 'trust-anomaly-icon';
          icon.textContent = '⚠️';
          icon.title = `Data quality concern: ${anomalyType}`;
          icon.style.opacity = '0';
          element.appendChild(icon);
          
          anime({
            targets: icon,
            opacity: [0, 0.7],
            scale: [0.5, 1],
            duration: 300,
            easing: 'easeOutCubic'
          });
        }
        
        resolve();
      }
    });
  });
}

/**
 * Clear Anomaly Advisory (when resolved)
 */
export function clearAnomalyAdvisory(
  element: HTMLElement,
  config: TrustMotionConfig = DEFAULT_TRUST_MOTION_CONFIG
): void {
  const icon = element.querySelector('.trust-anomaly-icon') as HTMLElement;
  if (!icon) return;

  if (config.enableMotion) {
    anime({
      targets: icon,
      opacity: [0.7, 0],
      scale: [1, 0.5],
      duration: 300,
      easing: 'easeInCubic',
      complete: () => {
        if (icon.parentNode) icon.parentNode.removeChild(icon);
      }
    });
  } else {
    if (icon.parentNode) icon.parentNode.removeChild(icon);
  }
}

/**
 * Get confidence state from percentage
 */
export function getConfidenceState(confidencePercent: number): ConfidenceState {
  if (confidencePercent >= 95) return 'live';
  if (confidencePercent >= 80) return 'delayed';
  if (confidencePercent >= 50) return 'estimated';
  if (confidencePercent >= 20) return 'stale';
  return 'offline';
}

/**
 * Get human-readable label for confidence state
 */
export function getConfidenceLabel(state: ConfidenceState): string {
  const labels = {
    live: 'Live',
    delayed: 'Delayed',
    estimated: 'Estimated',
    stale: 'Stale',
    offline: 'Offline'
  };
  return labels[state];
}
