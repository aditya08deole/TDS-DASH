/**
 * Severity-Driven Motion System
 * Animation as cognitive signal for mission-critical dashboards
 * 
 * Principles:
 * - Motion is rare, intentional, strictly tied to system meaning
 * - Dashboard calm under normal conditions
 * - Animation guides attention only when action required
 * - No decoration, only communication
 */

import anime from 'animejs';

export type SeverityLevel = 'minor' | 'major' | 'critical' | 'emergency';
export type MotionType = 'pulse' | 'escalation' | 'deescalation' | 'resolution' | 'acknowledgment';

export interface MotionConfig {
  enableMotion: boolean;
  respectReducedMotion: boolean;
  maxSimultaneousPulses: number; // Limit to prevent overload
  pulseConfig: {
    duration: number; // ms per cycle
    minOpacity: number;
    maxOpacity: number;
    glowIntensity: number;
  };
  escalationConfig: {
    duration: number;
    microScale: number; // Subtle scale emphasis
    elevationChange: number; // Shadow intensity
  };
  resolutionConfig: {
    duration: number;
    fadeDelay: number;
  };
}

export const DEFAULT_MOTION_CONFIG: MotionConfig = {
  enableMotion: true,
  respectReducedMotion: true,
  maxSimultaneousPulses: 3, // Only top 3 critical items pulse
  pulseConfig: {
    duration: 2500, // 2.5s per breath cycle
    minOpacity: 0.85,
    maxOpacity: 1.0,
    glowIntensity: 8 // px for box-shadow blur
  },
  escalationConfig: {
    duration: 280, // Fast but not jarring
    microScale: 1.02, // 2% scale bump
    elevationChange: 12 // Shadow depth change
  },
  resolutionConfig: {
    duration: 400,
    fadeDelay: 200 // Pause before fade
  }
};

/**
 * Severity color configuration
 */
export const SEVERITY_COLORS = {
  minor: {
    border: '#4caf50',
    glow: 'rgba(76, 175, 80, 0.4)',
    background: '#e8f5e9'
  },
  major: {
    border: '#ff9800',
    glow: 'rgba(255, 152, 0, 0.4)',
    background: '#fff3e0'
  },
  critical: {
    border: '#f44336',
    glow: 'rgba(244, 67, 54, 0.5)',
    background: '#ffebee'
  },
  emergency: {
    border: '#b71c1c',
    glow: 'rgba(183, 28, 28, 0.6)',
    background: '#ffcdd2'
  }
};

/**
 * Check if reduced motion is preferred
 */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Determine if motion should be applied
 */
export function shouldAnimate(config: MotionConfig): boolean {
  if (!config.enableMotion) return false;
  if (config.respectReducedMotion && prefersReducedMotion()) return false;
  return true;
}

/**
 * Get approved easing function
 */
export function getEasing(type: 'smooth' | 'settle' | 'exit'): string {
  const easings = {
    smooth: 'easeInOutQuad',
    settle: 'easeOutCubic',
    exit: 'easeInCubic'
  };
  return easings[type];
}

/**
 * Severity Pulse Animation
 * Slow breathing pulse for unresolved critical incidents
 */
export function startSeverityPulse(
  element: HTMLElement,
  severity: SeverityLevel,
  config: MotionConfig = DEFAULT_MOTION_CONFIG
): anime.AnimeInstance | null {
  if (!shouldAnimate(config)) return null;
  
  // Only pulse critical and emergency
  if (severity !== 'critical' && severity !== 'emergency') return null;
  
  const colors = SEVERITY_COLORS[severity];
  const { duration, minOpacity, maxOpacity, glowIntensity } = config.pulseConfig;
  
  // Store original styles
  element.dataset.originalOpacity = element.style.opacity || '1';
  element.dataset.originalBoxShadow = element.style.boxShadow || 'none';
  
  const animation = anime({
    targets: element,
    opacity: [maxOpacity, minOpacity, maxOpacity],
    boxShadow: [
      `0 0 0 rgba(0,0,0,0)`,
      `0 0 ${glowIntensity}px ${colors.glow}`,
      `0 0 0 rgba(0,0,0,0)`
    ],
    duration: duration,
    easing: getEasing('smooth'),
    loop: true,
    autoplay: true
  });
  
  return animation;
}

/**
 * Stop severity pulse and restore element
 */
export function stopSeverityPulse(
  element: HTMLElement,
  animation: anime.AnimeInstance | null
): void {
  if (!animation) return;
  
  animation.pause();
  
  // Restore original styles
  const originalOpacity = element.dataset.originalOpacity || '1';
  const originalBoxShadow = element.dataset.originalBoxShadow || 'none';
  
  anime({
    targets: element,
    opacity: originalOpacity,
    boxShadow: originalBoxShadow,
    duration: 200,
    easing: getEasing('settle')
  });
  
  // Cleanup
  delete element.dataset.originalOpacity;
  delete element.dataset.originalBoxShadow;
}

/**
 * Escalation Transition Animation
 * Visual communication of increased severity
 */
export function animateEscalation(
  element: HTMLElement,
  fromSeverity: SeverityLevel,
  toSeverity: SeverityLevel,
  config: MotionConfig = DEFAULT_MOTION_CONFIG
): Promise<void> {
  if (!shouldAnimate(config)) return Promise.resolve();
  
  const fromColors = SEVERITY_COLORS[fromSeverity];
  const toColors = SEVERITY_COLORS[toSeverity];
  const { duration, microScale, elevationChange } = config.escalationConfig;
  
  return new Promise((resolve) => {
    // Phase 1: Emphasis (quick scale + elevation)
    anime({
      targets: element,
      scale: [1, microScale],
      boxShadow: [
        `0 2px 4px rgba(0,0,0,0.1)`,
        `0 ${elevationChange}px ${elevationChange * 2}px rgba(0,0,0,0.2)`
      ],
      duration: duration * 0.4,
      easing: getEasing('smooth'),
      complete: () => {
        // Phase 2: Color transition + settle
        anime({
          targets: element,
          backgroundColor: [fromColors.background, toColors.background],
          borderColor: [fromColors.border, toColors.border],
          scale: [microScale, 1],
          boxShadow: [
            `0 ${elevationChange}px ${elevationChange * 2}px rgba(0,0,0,0.2)`,
            `0 2px 4px rgba(0,0,0,0.15)`
          ],
          duration: duration * 0.6,
          easing: getEasing('settle'),
          complete: () => resolve()
        });
      }
    });
  });
}

/**
 * De-escalation Animation
 * Gentle transition to lower severity
 */
export function animateDeescalation(
  element: HTMLElement,
  fromSeverity: SeverityLevel,
  toSeverity: SeverityLevel,
  config: MotionConfig = DEFAULT_MOTION_CONFIG
): Promise<void> {
  if (!shouldAnimate(config)) return Promise.resolve();
  
  const fromColors = SEVERITY_COLORS[fromSeverity];
  const toColors = SEVERITY_COLORS[toSeverity];
  const duration = config.escalationConfig.duration * 1.2; // Slower for de-escalation
  
  return new Promise((resolve) => {
    anime({
      targets: element,
      backgroundColor: [fromColors.background, toColors.background],
      borderColor: [fromColors.border, toColors.border],
      boxShadow: [
        `0 2px 4px rgba(0,0,0,0.15)`,
        `0 1px 2px rgba(0,0,0,0.1)`
      ],
      duration: duration,
      easing: getEasing('settle'),
      complete: () => resolve()
    });
  });
}

/**
 * Resolution Animation
 * Gentle fade and slide to resolved section
 */
export function animateResolution(
  element: HTMLElement,
  config: MotionConfig = DEFAULT_MOTION_CONFIG
): Promise<void> {
  if (!shouldAnimate(config)) return Promise.resolve();
  
  const { duration, fadeDelay } = config.resolutionConfig;
  
  return new Promise((resolve) => {
    // Brief pause to acknowledge resolution
    setTimeout(() => {
      anime({
        targets: element,
        opacity: [1, 0],
        translateY: [0, -20],
        scale: [1, 0.98],
        duration: duration,
        easing: getEasing('exit'),
        complete: () => resolve()
      });
    }, fadeDelay);
  });
}

/**
 * Acknowledgment Animation
 * Immediate visual feedback for operator action
 */
export function animateAcknowledgment(
  element: HTMLElement,
  config: MotionConfig = DEFAULT_MOTION_CONFIG
): Promise<void> {
  if (!shouldAnimate(config)) return Promise.resolve();
  
  return new Promise((resolve) => {
    // Quick flash to confirm action
    anime({
      targets: element,
      backgroundColor: [
        SEVERITY_COLORS.critical.background,
        '#e3f2fd', // Cool blue = acknowledged
        SEVERITY_COLORS.critical.background
      ],
      duration: 180,
      easing: 'linear',
      complete: () => {
        // Then fade pulse if active
        anime({
          targets: element,
          opacity: [1, 0.7],
          duration: 150,
          easing: getEasing('settle'),
          complete: () => resolve()
        });
      }
    });
  });
}

/**
 * New Incident Appearance
 * Gentle entrance to avoid startle
 */
export function animateNewIncident(
  element: HTMLElement,
  severity: SeverityLevel,
  config: MotionConfig = DEFAULT_MOTION_CONFIG
): Promise<void> {
  if (!shouldAnimate(config)) return Promise.resolve();
  
  const colors = SEVERITY_COLORS[severity];
  
  return new Promise((resolve) => {
    // Start invisible and slightly elevated
    element.style.opacity = '0';
    element.style.transform = 'translateY(-10px)';
    
    anime({
      targets: element,
      opacity: [0, 1],
      translateY: [-10, 0],
      backgroundColor: ['rgba(255,255,255,0)', colors.background],
      duration: 320,
      easing: getEasing('settle'),
      complete: () => resolve()
    });
  });
}

/**
 * Hierarchical Pulse Manager
 * Ensure only most severe incidents pulse simultaneously
 */
export class PulseManager {
  private activePulses: Map<string, {
    element: HTMLElement;
    animation: anime.AnimeInstance;
    severity: SeverityLevel;
    timestamp: number;
  }> = new Map();
  
  private config: MotionConfig;
  
  constructor(config: MotionConfig = DEFAULT_MOTION_CONFIG) {
    this.config = config;
  }
  
  /**
   * Register incident for potential pulsing
   */
  public registerIncident(
    id: string,
    element: HTMLElement,
    severity: SeverityLevel,
    status: 'active' | 'acknowledged' | 'resolved'
  ): void {
    // Don't pulse if acknowledged or resolved
    if (status !== 'active') {
      this.stopPulse(id);
      return;
    }
    
    // Don't pulse minor/major
    if (severity !== 'critical' && severity !== 'emergency') {
      this.stopPulse(id);
      return;
    }
    
    // Already pulsing
    if (this.activePulses.has(id)) {
      const existing = this.activePulses.get(id)!;
      // Update severity if changed
      if (existing.severity !== severity) {
        this.stopPulse(id);
        this.startPulse(id, element, severity);
      }
      return;
    }
    
    // Check if we can start new pulse
    this.enforceHierarchy();
    
    if (this.activePulses.size < this.config.maxSimultaneousPulses) {
      this.startPulse(id, element, severity);
    }
  }
  
  /**
   * Start pulse for specific incident
   */
  private startPulse(id: string, element: HTMLElement, severity: SeverityLevel): void {
    const animation = startSeverityPulse(element, severity, this.config);
    if (animation) {
      this.activePulses.set(id, {
        element,
        animation,
        severity,
        timestamp: Date.now()
      });
    }
  }
  
  /**
   * Stop pulse for specific incident
   */
  public stopPulse(id: string): void {
    const pulse = this.activePulses.get(id);
    if (pulse) {
      stopSeverityPulse(pulse.element, pulse.animation);
      this.activePulses.delete(id);
    }
  }
  
  /**
   * Enforce hierarchical rules: only most severe pulse
   */
  private enforceHierarchy(): void {
    if (this.activePulses.size <= this.config.maxSimultaneousPulses) return;
    
    // Sort by severity (emergency > critical) then by timestamp (oldest first)
    const severityOrder = { emergency: 4, critical: 3, major: 2, minor: 1 };
    const sorted = Array.from(this.activePulses.entries()).sort((a, b) => {
      const severityDiff = severityOrder[b[1].severity] - severityOrder[a[1].severity];
      if (severityDiff !== 0) return severityDiff;
      return a[1].timestamp - b[1].timestamp; // Older first
    });
    
    // Stop pulses beyond limit
    sorted.slice(this.config.maxSimultaneousPulses).forEach(([id]) => {
      this.stopPulse(id);
    });
  }
  
  /**
   * Stop all pulses (e.g., on unmount)
   */
  public stopAll(): void {
    this.activePulses.forEach((_, id) => this.stopPulse(id));
  }
  
  /**
   * Get count of active pulses
   */
  public getActiveCount(): number {
    return this.activePulses.size;
  }
}

/**
 * Global pulse manager instance
 */
export const globalPulseManager = new PulseManager();
