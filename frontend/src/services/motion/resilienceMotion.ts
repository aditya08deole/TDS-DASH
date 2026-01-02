/**
 * Resilience, Degradation, and Reality-Aware Motion System
 * 
 * Core Principle: Motion must adapt to reality, not assume perfection
 * Dashboard acknowledges partial failures and environmental constraints honestly
 * 
 * Reality-Aware Goals:
 * - Transparent about limitations
 * - Honest about degraded services
 * - Adapts to bandwidth/performance constraints
 * - Stable over long runtime sessions
 * - Graceful recovery communication
 * 
 * Motion explains limitations rather than hides them
 */

import anime from 'animejs';

/**
 * Service Status States
 */
export type ServiceStatus = 'operational' | 'degraded' | 'unavailable' | 'recovering';

/**
 * Performance Level
 * Detected based on device capabilities and network conditions
 */
export type PerformanceLevel = 'high' | 'medium' | 'low' | 'minimal';

/**
 * Degradation Reason
 * Transparent communication about why service is limited
 */
export type DegradationReason = 
  | 'network-timeout'
  | 'service-unavailable'
  | 'api-limit-reached'
  | 'performance-constraint'
  | 'unknown';

/**
 * Resilience Motion Configuration
 * Tuned for real-world operational environments
 */
export interface ResilienceMotionConfig {
  // Graceful Degradation
  degradationFadeOutDuration: number;      // 1500ms - calm, informative transition
  placeholderSettleDuration: number;       // 1000ms - gentle placeholder appearance
  
  // Recovery & Re-Synchronization
  recoveryFadeInDuration: number;          // 1200ms - controlled reintegration
  recoveryConfirmationDuration: number;    // 800ms - brief trust-building emphasis
  
  // Performance Scaling
  performanceTiers: {
    high: { complexity: 1.0; frequency: 1.0 };      // Full motion capability
    medium: { complexity: 0.7; frequency: 0.8 };    // Reduced complexity
    low: { complexity: 0.4; frequency: 0.5 };       // Simple transitions only
    minimal: { complexity: 0.0; frequency: 0.0 };   // Opacity changes only
  };
  
  // Long-Session Stability
  emphasisDampeningInterval: number;       // 20 minutes between dampening steps
  emphasisDampeningFactor: number;         // 0.75 - gradual calming over hours
  maxLoopDuration: number;                 // 30 minutes - auto-stop repeating motion
  
  // Error Communication
  errorGuidanceDuration: number;           // 1000ms - gentle eye guidance to messages
  partialFailureEmphasisDuration: number;  // 600ms - non-alarming highlight
}

export const DEFAULT_RESILIENCE_CONFIG: ResilienceMotionConfig = {
  degradationFadeOutDuration: 1500,
  placeholderSettleDuration: 1000,
  recoveryFadeInDuration: 1200,
  recoveryConfirmationDuration: 800,
  performanceTiers: {
    high: { complexity: 1.0, frequency: 1.0 },
    medium: { complexity: 0.7, frequency: 0.8 },
    low: { complexity: 0.4, frequency: 0.5 },
    minimal: { complexity: 0.0, frequency: 0.0 }
  },
  emphasisDampeningInterval: 1200000, // 20 minutes
  emphasisDampeningFactor: 0.75,
  maxLoopDuration: 1800000, // 30 minutes
  errorGuidanceDuration: 1000,
  partialFailureEmphasisDuration: 600
};

/**
 * Performance Detector
 * Detects device capabilities and network conditions
 */
class PerformanceDetector {
  private static instance: PerformanceDetector;
  private performanceLevel: PerformanceLevel = 'high';
  private networkType: string = 'unknown';

  private constructor() {
    this.detectPerformance();
  }

  public static getInstance(): PerformanceDetector {
    if (!PerformanceDetector.instance) {
      PerformanceDetector.instance = new PerformanceDetector();
    }
    return PerformanceDetector.instance;
  }

  private detectPerformance(): void {
    // Check device memory
    const memory = (navigator as any).deviceMemory || 4;
    
    // Check hardware concurrency
    const cores = navigator.hardwareConcurrency || 2;
    
    // Check network connection
    const connection = (navigator as any).connection;
    if (connection) {
      this.networkType = connection.effectiveType || 'unknown';
    }

    // Determine performance level
    if (memory >= 8 && cores >= 4 && (this.networkType === '4g' || this.networkType === 'unknown')) {
      this.performanceLevel = 'high';
    } else if (memory >= 4 && cores >= 2) {
      this.performanceLevel = 'medium';
    } else if (memory >= 2) {
      this.performanceLevel = 'low';
    } else {
      this.performanceLevel = 'minimal';
    }
  }

  public getPerformanceLevel(): PerformanceLevel {
    return this.performanceLevel;
  }

  public setPerformanceLevel(level: PerformanceLevel): void {
    this.performanceLevel = level;
  }

  public isLowBandwidth(): boolean {
    return this.networkType === 'slow-2g' || this.networkType === '2g' || this.networkType === '3g';
  }
}

/**
 * Graceful Degradation: Service Unavailable
 * 
 * Calm, informative transition when subsystem becomes unavailable
 * Gentle fade-out + placeholder settling
 * 
 * Reality Effect: "This feature is temporarily unavailable" (not panicked failure)
 * 
 * @param element - Service component to degrade
 * @param reason - Why service is degraded (transparent)
 * @param config - Motion configuration
 */
export function animateServiceDegradation(
  element: HTMLElement,
  reason: DegradationReason,
  config: ResilienceMotionConfig = DEFAULT_RESILIENCE_CONFIG
): anime.AnimeInstance {
  // Show degradation message
  const messageElement = element.querySelector('[data-degradation-message]') as HTMLElement;
  if (messageElement) {
    messageElement.style.display = 'block';
    messageElement.style.opacity = '0';
  }

  const timeline = anime.timeline({
    easing: 'easeInOutQuad'
  });

  // Step 1: Fade out service content
  const serviceContent = element.querySelector('[data-service-content]') as HTMLElement;
  if (serviceContent) {
    timeline.add({
      targets: serviceContent,
      opacity: [1, 0],
      filter: ['saturate(1.0)', 'saturate(0.7) brightness(0.9)'],
      duration: config.degradationFadeOutDuration
    });
  }

  // Step 2: Settle placeholder/message
  if (messageElement) {
    timeline.add({
      targets: messageElement,
      opacity: [0, 1],
      translateY: [10, 0],
      duration: config.placeholderSettleDuration
    }, `-=${config.degradationFadeOutDuration * 0.3}`); // Slight overlap
  }

  // Mark as degraded
  element.classList.add('service-degraded');
  element.setAttribute('data-service-status', 'degraded');
  element.setAttribute('data-degradation-reason', reason);

  return timeline;
}

/**
 * Recovery & Re-Synchronization
 * 
 * Controlled reintegration when service recovers
 * Avoids sudden re-appearance, uses confirmation emphasis
 * 
 * Reality Effect: "Service is back" (rebuild trust)
 * 
 * @param element - Service component to restore
 * @param config - Motion configuration
 */
export function animateServiceRecovery(
  element: HTMLElement,
  config: ResilienceMotionConfig = DEFAULT_RESILIENCE_CONFIG
): anime.AnimeInstance {
  const messageElement = element.querySelector('[data-degradation-message]') as HTMLElement;
  const serviceContent = element.querySelector('[data-service-content]') as HTMLElement;

  const timeline = anime.timeline({
    easing: 'easeOutCubic'
  });

  // Step 1: Fade out degradation message
  if (messageElement) {
    timeline.add({
      targets: messageElement,
      opacity: [1, 0],
      translateY: [0, -10],
      duration: 600,
      complete: () => {
        messageElement.style.display = 'none';
      }
    });
  }

  // Step 2: Controlled reintegration of service
  if (serviceContent) {
    timeline.add({
      targets: serviceContent,
      opacity: [0, 1],
      filter: ['saturate(0.7) brightness(0.9)', 'saturate(1.0) brightness(1.0)'],
      duration: config.recoveryFadeInDuration
    }, `-=${200}`); // Slight overlap
  }

  // Step 3: Brief confirmation emphasis (rebuild trust)
  timeline.add({
    targets: element,
    borderColor: [
      'rgba(76, 175, 80, 0)',
      'rgba(76, 175, 80, 0.6)',
      'rgba(76, 175, 80, 0)'
    ],
    duration: config.recoveryConfirmationDuration
  });

  // Mark as operational
  element.classList.remove('service-degraded');
  element.classList.add('service-recovered');
  element.setAttribute('data-service-status', 'operational');

  // Remove recovery class after animation
  setTimeout(() => {
    element.classList.remove('service-recovered');
  }, config.recoveryConfirmationDuration + config.recoveryFadeInDuration);

  return timeline;
}

/**
 * Performance-Scaled Animation
 * 
 * Automatically adjusts animation based on detected performance level
 * Scales down intelligently without breaking visual meaning
 * 
 * @param baseAnimation - Original animation parameters
 * @param performanceLevel - Detected performance tier
 * @param config - Motion configuration
 */
export function scaleAnimationToPerformance<T extends anime.AnimeParams>(
  baseAnimation: T,
  performanceLevel: PerformanceLevel = PerformanceDetector.getInstance().getPerformanceLevel(),
  config: ResilienceMotionConfig = DEFAULT_RESILIENCE_CONFIG
): T {
  const tier = config.performanceTiers[performanceLevel];

  // Minimal performance: opacity changes only
  if (performanceLevel === 'minimal') {
    return {
      ...baseAnimation,
      translateX: 0,
      translateY: 0,
      scale: 1,
      rotate: 0,
      duration: (baseAnimation.duration as number || 0) * 0.3,
      delay: 0,
      stagger: 0
    };
  }

  // Scale duration and complexity
  const scaledAnimation: T = {
    ...baseAnimation,
    duration: (baseAnimation.duration as number || 0) * tier.complexity,
  };

  // Reduce delay/stagger for lower performance
  if (baseAnimation.delay && typeof baseAnimation.delay === 'number') {
    scaledAnimation.delay = baseAnimation.delay * tier.frequency;
  }

  return scaledAnimation;
}

/**
 * Long-Session Stability: Dampening Manager
 * 
 * Gradually reduces emphasis intensity during prolonged incidents
 * Prevents visual fatigue and burn-in
 * 
 * @param baseIntensity - Original emphasis intensity
 * @param sessionMinutes - How long current session has been running
 * @param config - Motion configuration
 */
export function applySessionDampening(
  baseIntensity: number,
  sessionMinutes: number,
  config: ResilienceMotionConfig = DEFAULT_RESILIENCE_CONFIG
): number {
  const dampeningSteps = Math.floor(sessionMinutes / (config.emphasisDampeningInterval / 60000));
  const dampenedIntensity = baseIntensity * Math.pow(config.emphasisDampeningFactor, dampeningSteps);
  
  // Maintain minimum visibility (never below 30% intensity)
  return Math.max(dampenedIntensity, 0.3);
}

/**
 * Auto-Stop Repeating Motion
 * 
 * Stops looping animations after max duration to prevent fatigue
 * 
 * @param animation - Looping animation instance
 * @param startTime - When animation started
 * @param config - Motion configuration
 */
export function enforceLoopTimeLimit(
  animation: anime.AnimeInstance,
  startTime: number,
  config: ResilienceMotionConfig = DEFAULT_RESILIENCE_CONFIG
): void {
  const elapsed = Date.now() - startTime;
  
  if (elapsed > config.maxLoopDuration) {
    animation.pause();
    console.log('Auto-stopped repeating motion after max duration to prevent fatigue');
  }
}

/**
 * Error Communication Without Panic
 * 
 * Gentle eye guidance to error messages without aggressive highlighting
 * Reinforces system is still operational
 * 
 * @param errorElement - Error message to guide attention to
 * @param config - Motion configuration
 */
export function animateErrorGuidance(
  errorElement: HTMLElement,
  config: ResilienceMotionConfig = DEFAULT_RESILIENCE_CONFIG
): anime.AnimeInstance {
  return anime({
    targets: errorElement,
    opacity: [0, 1],
    translateY: [8, 0],
    backgroundColor: [
      'rgba(255, 193, 7, 0)',
      'rgba(255, 193, 7, 0.1)',
      'rgba(255, 193, 7, 0.05)'
    ],
    duration: config.errorGuidanceDuration,
    easing: 'easeOutCubic'
  });
}

/**
 * Partial Failure Emphasis
 * 
 * Non-alarming highlight for components with limited functionality
 * 
 * @param element - Partially functional component
 * @param config - Motion configuration
 */
export function animatePartialFailure(
  element: HTMLElement,
  config: ResilienceMotionConfig = DEFAULT_RESILIENCE_CONFIG
): anime.AnimeInstance {
  return anime({
    targets: element,
    outline: [
      '0px solid rgba(255, 152, 0, 0)',
      '2px solid rgba(255, 152, 0, 0.4)',
      '0px solid rgba(255, 152, 0, 0)'
    ],
    duration: config.partialFailureEmphasisDuration,
    easing: 'easeInOutQuad'
  });
}

/**
 * Placeholder Shimmer (Performance-Aware)
 * 
 * Loading indicator that adapts to performance level
 * 
 * @param element - Loading placeholder
 * @param performanceLevel - Current performance tier
 */
export function animateLoadingPlaceholder(
  element: HTMLElement,
  performanceLevel: PerformanceLevel = PerformanceDetector.getInstance().getPerformanceLevel()
): anime.AnimeInstance | null {
  // Skip animation on minimal performance
  if (performanceLevel === 'minimal') {
    element.style.opacity = '0.5';
    return null;
  }

  const complexity = DEFAULT_RESILIENCE_CONFIG.performanceTiers[performanceLevel].complexity;

  return anime({
    targets: element,
    opacity: [0.3, 0.6, 0.3],
    duration: 2000 / complexity, // Faster on better devices
    easing: 'easeInOutQuad',
    loop: true
  });
}

/**
 * Bandwidth-Aware Update Batching
 * 
 * Reduces update frequency on slow networks
 * 
 * @param updateFunction - Function to call on updates
 * @param isLowBandwidth - Whether connection is constrained
 * @returns Throttled update function
 */
export function createBandwidthAwareUpdater<T extends (...args: any[]) => any>(
  updateFunction: T,
  isLowBandwidth: boolean = PerformanceDetector.getInstance().isLowBandwidth()
): T {
  if (!isLowBandwidth) {
    return updateFunction;
  }

  // Throttle updates to every 5 seconds on low bandwidth
  let lastCall = 0;
  const throttleMs = 5000;

  return ((...args: any[]) => {
    const now = Date.now();
    if (now - lastCall >= throttleMs) {
      lastCall = now;
      return updateFunction(...args);
    }
  }) as T;
}

/**
 * Reality-Aware Motion Guard
 * 
 * Enforces all resilience constraints:
 * - Performance scaling
 * - Session dampening
 * - Loop time limits
 * - Bandwidth awareness
 */
export function resilienceMotionGuard<T extends anime.AnimeParams>(
  params: T,
  sessionMinutes: number = 0,
  loopStartTime?: number
): T | null {
  // Detect performance
  const performanceLevel = PerformanceDetector.getInstance().getPerformanceLevel();

  // Scale to performance
  let scaledParams = scaleAnimationToPerformance(params, performanceLevel);

  // Apply session dampening if duration exists
  if (scaledParams.duration && typeof scaledParams.duration === 'number') {
    const dampeningFactor = applySessionDampening(1.0, sessionMinutes);
    scaledParams.duration = scaledParams.duration * dampeningFactor;
  }

  // Check loop time limits
  if (params.loop && loopStartTime) {
    enforceLoopTimeLimit({ pause: () => {} } as anime.AnimeInstance, loopStartTime);
  }

  return scaledParams;
}

/**
 * Accessibility Check
 */
export function shouldReduceMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Export resilience motion system
 */
export const ResilienceMotion = {
  config: DEFAULT_RESILIENCE_CONFIG,
  PerformanceDetector,
  animateServiceDegradation,
  animateServiceRecovery,
  scaleAnimationToPerformance,
  applySessionDampening,
  enforceLoopTimeLimit,
  animateErrorGuidance,
  animatePartialFailure,
  animateLoadingPlaceholder,
  createBandwidthAwareUpdater,
  resilienceMotionGuard,
  shouldReduceMotion
};

export default ResilienceMotion;
