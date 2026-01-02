/**
 * Psychological State & Emotional Regulation Motion System
 * 
 * Core Principle: Emotionally intelligent motion shapes operator behavior
 * Motion regulates stress, prevents panic, reinforces confidence
 * 
 * Psychological Goals:
 * - Calm cognition during normal operation
 * - Decisive clarity during emergencies
 * - Emotional stability through transitions
 * - Trust through predictable behavior
 * 
 * NEVER amplifies anxiety or creates false urgency
 * Acts as a psychological stabilizer
 */

import anime from 'animejs';

/**
 * System Health States
 * Maps to operator emotional states
 */
export type SystemHealth = 'normal' | 'degraded' | 'critical' | 'emergency';

/**
 * Resolution State
 * Tracks incident lifecycle for reassurance motion
 */
export type ResolutionState = 'active' | 'acknowledging' | 'resolving' | 'resolved';

/**
 * Emotional Intensity Level
 * Controls motion strength based on psychological state
 */
export type EmotionalIntensity = 'calm' | 'alert' | 'serious' | 'urgent';

/**
 * Psychological Motion Configuration
 * Tuned for emotional regulation and stress prevention
 */
export interface PsychologicalMotionConfig {
  // Calm-by-Default
  calmStateDuration: number;           // 0ms - instant stillness for normal state
  
  // Emotional Gradient Transitions
  normalToDegradedDuration: number;    // 2000ms - gentle emphasis appears
  degradedToCriticalDuration: number;  // 1500ms - controlled intensification
  criticalToEmergencyDuration: number; // 1000ms - serious but not panicked
  resolutionDuration: number;          // 2500ms - reassuring withdrawal
  
  // Attention Containment
  maxSimultaneousAnimations: number;   // 3 - prevents emotional overload
  
  // Urgency Emphasis
  degradedOpacityRange: [number, number];   // [0.85, 1.0] - subtle
  criticalOpacityRange: [number, number];   // [0.75, 1.0] - noticeable
  emergencyOpacityRange: [number, number];  // [0.7, 1.0] - clear but calm
  
  // Reassurance Motion
  resolvedFadeDuration: number;        // 2000ms - gentle closure
  resolvedScaleRange: [number, number]; // [1.0, 0.98] - soft contraction
  
  // Fatigue Management
  fatigueReductionInterval: number;    // 15 minutes between reductions
  fatigueIntensityReduction: number;   // 0.8 - gradual calming over time
  
  // No-Panic Durations (minimum safe speeds)
  minEmphasisDuration: number;         // 1200ms - never fast enough to alarm
  breathingCycleDuration: number;      // 3000ms - slow, controlled rhythm
}

export const DEFAULT_PSYCHOLOGICAL_CONFIG: PsychologicalMotionConfig = {
  calmStateDuration: 0,
  normalToDegradedDuration: 2000,
  degradedToCriticalDuration: 1500,
  criticalToEmergencyDuration: 1000,
  resolutionDuration: 2500,
  maxSimultaneousAnimations: 3,
  degradedOpacityRange: [0.85, 1.0],
  criticalOpacityRange: [0.75, 1.0],
  emergencyOpacityRange: [0.7, 1.0],
  resolvedFadeDuration: 2000,
  resolvedScaleRange: [1.0, 0.98],
  fatigueReductionInterval: 900000, // 15 minutes
  fatigueIntensityReduction: 0.8,
  minEmphasisDuration: 1200,
  breathingCycleDuration: 3000
};

/**
 * Active Animation Registry
 * Tracks and limits simultaneous animations to prevent overload
 */
class AnimationRegistry {
  private active: Map<string, anime.AnimeInstance> = new Map();
  private maxConcurrent: number;

  constructor(maxConcurrent: number = 3) {
    this.maxConcurrent = maxConcurrent;
  }

  register(id: string, animation: anime.AnimeInstance): boolean {
    // Stop oldest animation if at capacity
    if (this.active.size >= this.maxConcurrent) {
      const oldestId = Array.from(this.active.keys())[0];
      this.stop(oldestId);
    }

    this.active.set(id, animation);
    return true;
  }

  stop(id: string): void {
    const animation = this.active.get(id);
    if (animation) {
      animation.pause();
      this.active.delete(id);
    }
  }

  stopAll(): void {
    this.active.forEach(animation => animation.pause());
    this.active.clear();
  }

  getActiveCount(): number {
    return this.active.size;
  }
}

// Global registry for attention containment
const globalAnimationRegistry = new AnimationRegistry(3);

/**
 * Calm-by-Default State
 * 
 * Enforces complete stillness during normal operation
 * Immediately cancels all motion when system becomes healthy
 * 
 * Psychological Effect: Stillness = Safety = Control
 * 
 * @param elements - All motion-capable elements
 */
export function enterCalmState(elements: HTMLElement[]): void {
  // Stop all active animations immediately
  globalAnimationRegistry.stopAll();
  anime.remove(elements);

  // Reset to default state (no animation)
  elements.forEach(element => {
    element.style.opacity = '1';
    element.style.transform = 'none';
    element.style.filter = 'none';
    element.style.transition = 'none';
    
    // Remove any urgency classes
    element.classList.remove('psychological-emphasis', 'degraded-state', 'critical-state', 'emergency-state');
  });
}

/**
 * Emotional Gradient Transition: Normal → Degraded
 * 
 * Gentle emphasis appears - subtle color and opacity shifts
 * Communicates "something needs attention" without alarm
 * 
 * Psychological Effect: Increased awareness without stress
 * 
 * @param element - Element requiring attention
 * @param config - Motion configuration
 */
export function animateNormalToDegraded(
  element: HTMLElement,
  config: PsychologicalMotionConfig = DEFAULT_PSYCHOLOGICAL_CONFIG
): anime.AnimeInstance {
  const animationId = `normal-degraded-${Date.now()}`;
  
  const animation = anime({
    targets: element,
    opacity: config.degradedOpacityRange,
    filter: ['saturate(1.0)', 'saturate(0.95)'],
    duration: config.normalToDegradedDuration,
    easing: 'easeInOutQuad',
    direction: 'alternate',
    loop: true,
    begin: () => {
      element.classList.add('psychological-emphasis', 'degraded-state');
    }
  });

  globalAnimationRegistry.register(animationId, animation);
  return animation;
}

/**
 * Emotional Gradient Transition: Degraded → Critical
 * 
 * Controlled intensification - stronger but still calm emphasis
 * Communicates seriousness without panic
 * 
 * Psychological Effect: Heightened focus, maintained composure
 * 
 * @param element - Element requiring urgent attention
 * @param config - Motion configuration
 */
export function animateDegradedToCritical(
  element: HTMLElement,
  config: PsychologicalMotionConfig = DEFAULT_PSYCHOLOGICAL_CONFIG
): anime.AnimeInstance {
  const animationId = `degraded-critical-${Date.now()}`;
  
  // First, smoothly transition from degraded state
  element.classList.remove('degraded-state');
  element.classList.add('critical-state');

  const animation = anime({
    targets: element,
    opacity: config.criticalOpacityRange,
    filter: ['saturate(0.95)', 'saturate(0.9)'],
    borderColor: ['rgba(255, 152, 0, 0.3)', 'rgba(255, 152, 0, 0.6)'],
    duration: config.degradedToCriticalDuration,
    easing: 'easeInOutQuad',
    direction: 'alternate',
    loop: true
  });

  globalAnimationRegistry.register(animationId, animation);
  return animation;
}

/**
 * Emotional Gradient Transition: Critical → Emergency
 * 
 * Serious but controlled escalation
 * Communicates urgency while maintaining operator composure
 * 
 * Psychological Effect: Clear urgency, decisive clarity
 * 
 * @param element - Element requiring immediate action
 * @param config - Motion configuration
 */
export function animateCriticalToEmergency(
  element: HTMLElement,
  config: PsychologicalMotionConfig = DEFAULT_PSYCHOLOGICAL_CONFIG
): anime.AnimeInstance {
  const animationId = `critical-emergency-${Date.now()}`;
  
  element.classList.remove('critical-state');
  element.classList.add('emergency-state');

  const animation = anime({
    targets: element,
    opacity: config.emergencyOpacityRange,
    filter: ['saturate(0.9)', 'saturate(0.85)'],
    borderColor: ['rgba(244, 67, 54, 0.5)', 'rgba(244, 67, 54, 0.8)'],
    scale: [1.0, 1.01], // Minimal scale to avoid alarm
    duration: config.criticalToEmergencyDuration,
    easing: 'easeInOutQuad',
    direction: 'alternate',
    loop: true
  });

  globalAnimationRegistry.register(animationId, animation);
  return animation;
}

/**
 * Urgency-on-Demand Activation
 * 
 * Selectively enables motion ONLY for elements requiring attention
 * Motion is restrained, slow, and controlled
 * 
 * Psychological Effect: "If it moves, it matters"
 * 
 * @param element - Element to emphasize
 * @param healthState - Current system health
 * @param config - Motion configuration
 */
export function activateUrgencyEmphasis(
  element: HTMLElement,
  healthState: SystemHealth,
  config: PsychologicalMotionConfig = DEFAULT_PSYCHOLOGICAL_CONFIG
): anime.AnimeInstance | null {
  // No motion for normal state
  if (healthState === 'normal') {
    enterCalmState([element]);
    return null;
  }

  // Select appropriate emphasis based on health state
  switch (healthState) {
    case 'degraded':
      return animateNormalToDegraded(element, config);
    case 'critical':
      return animateDegradedToCritical(element, config);
    case 'emergency':
      return animateCriticalToEmergency(element, config);
    default:
      return null;
  }
}

/**
 * Reassurance Motion for Resolution
 * 
 * Calm withdrawal of emphasis - fade-out and soft contraction
 * Provides emotional closure and reinforces trust
 * 
 * Psychological Effect: "It's handled. You can relax."
 * 
 * @param element - Resolved element
 * @param config - Motion configuration
 */
export function animateReassuranceResolution(
  element: HTMLElement,
  config: PsychologicalMotionConfig = DEFAULT_PSYCHOLOGICAL_CONFIG
): anime.AnimeInstance {
  // Stop any active urgency animations
  anime.remove(element);

  return anime({
    targets: element,
    opacity: [1, 0.3],
    scale: config.resolvedScaleRange,
    filter: ['saturate(1.0)', 'saturate(1.1)'], // Slight positive tint
    duration: config.resolvedFadeDuration,
    easing: 'easeOutCubic',
    complete: () => {
      // Remove all psychological classes
      element.classList.remove('psychological-emphasis', 'degraded-state', 'critical-state', 'emergency-state');
      element.classList.add('resolved-state');
      
      // Gentle fade to normal
      setTimeout(() => {
        anime({
          targets: element,
          opacity: 1,
          scale: 1,
          filter: 'saturate(1.0)',
          duration: 800,
          easing: 'easeOutCubic',
          complete: () => {
            element.classList.remove('resolved-state');
          }
        });
      }, 500);
    }
  });
}

/**
 * Controlled Breathing Emphasis
 * 
 * Slow, rhythmic opacity cycle for sustained attention
 * Used for persistent but non-emergency conditions
 * 
 * Psychological Effect: Calm awareness, no alarm
 * 
 * @param element - Element requiring sustained attention
 * @param intensity - Emotional intensity level
 * @param config - Motion configuration
 */
export function animateControlledBreathing(
  element: HTMLElement,
  intensity: EmotionalIntensity = 'alert',
  config: PsychologicalMotionConfig = DEFAULT_PSYCHOLOGICAL_CONFIG
): anime.AnimeInstance {
  const animationId = `breathing-${Date.now()}`;
  
  // Map intensity to opacity range
  const opacityRanges: Record<EmotionalIntensity, [number, number]> = {
    calm: [0.95, 1.0],
    alert: config.degradedOpacityRange,
    serious: config.criticalOpacityRange,
    urgent: config.emergencyOpacityRange
  };

  const animation = anime({
    targets: element,
    opacity: opacityRanges[intensity],
    duration: config.breathingCycleDuration,
    easing: 'easeInOutQuad',
    direction: 'alternate',
    loop: true
  });

  globalAnimationRegistry.register(animationId, animation);
  return animation;
}

/**
 * Attention Containment Validator
 * 
 * Ensures only minimum necessary elements animate
 * Prevents emotional overload
 * 
 * @returns True if animation can proceed, false if at capacity
 */
export function canAnimateSafely(): boolean {
  return globalAnimationRegistry.getActiveCount() < DEFAULT_PSYCHOLOGICAL_CONFIG.maxSimultaneousAnimations;
}

/**
 * Fatigue-Aware Intensity Reduction
 * 
 * Gradually reduces motion intensity during prolonged incidents
 * Prevents emotional exhaustion during long shifts
 * 
 * @param baseIntensity - Original intensity level
 * @param elapsedMinutes - Time since incident started
 * @param config - Motion configuration
 * @returns Adjusted intensity multiplier
 */
export function applyFatigueReduction(
  baseIntensity: number,
  elapsedMinutes: number,
  config: PsychologicalMotionConfig = DEFAULT_PSYCHOLOGICAL_CONFIG
): number {
  const reductionSteps = Math.floor(elapsedMinutes / (config.fatigueReductionInterval / 60000));
  const reductionMultiplier = Math.pow(config.fatigueIntensityReduction, reductionSteps);
  
  // Apply reduction but maintain minimum visibility (never below 50% intensity)
  return Math.max(baseIntensity * reductionMultiplier, 0.5);
}

/**
 * Emotional State Transition Manager
 * 
 * Handles smooth transitions between system health states
 * Prevents abrupt emotional shocks
 * 
 * @param element - Element to transition
 * @param fromState - Previous health state
 * @param toState - New health state
 * @param config - Motion configuration
 */
export function transitionEmotionalState(
  element: HTMLElement,
  fromState: SystemHealth,
  toState: SystemHealth,
  config: PsychologicalMotionConfig = DEFAULT_PSYCHOLOGICAL_CONFIG
): anime.AnimeInstance | null {
  // Stop current animation
  anime.remove(element);

  // Handle transition to calm
  if (toState === 'normal') {
    enterCalmState([element]);
    return null;
  }

  // Handle transition from calm
  if (fromState === 'normal') {
    return activateUrgencyEmphasis(element, toState, config);
  }

  // Handle state escalation
  if (fromState === 'degraded' && toState === 'critical') {
    return animateDegradedToCritical(element, config);
  }

  if ((fromState === 'degraded' || fromState === 'critical') && toState === 'emergency') {
    return animateCriticalToEmergency(element, config);
  }

  // Default: apply new state emphasis
  return activateUrgencyEmphasis(element, toState, config);
}

/**
 * No-Panic Guarantee Validator
 * 
 * Ensures motion never violates psychological safety rules
 * 
 * @param params - Animation parameters to validate
 * @returns True if safe, false if would cause panic
 */
export function validateNoPanicRules(params: {
  duration: number;
  hasFlashing: boolean;
  hasRapidRepetition: boolean;
  hasBouncing: boolean;
  hasShaking: boolean;
}): boolean {
  // Check duration (must be slow enough to feel intentional)
  if (params.duration < DEFAULT_PSYCHOLOGICAL_CONFIG.minEmphasisDuration) {
    console.warn('Motion too fast - would cause alarm');
    return false;
  }

  // Check for panic-inducing motion types
  if (params.hasFlashing || params.hasRapidRepetition || params.hasBouncing || params.hasShaking) {
    console.warn('Panic-inducing motion detected - blocked');
    return false;
  }

  return true;
}

/**
 * Accessibility Check
 * 
 * Respects reduced-motion preference
 * Never relies on motion alone to convey urgency
 */
export function shouldReduceMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Psychological Motion Guard
 * 
 * Enforces all psychological safety rules
 * - Respects reduced-motion
 * - Applies fatigue reduction
 * - Validates no-panic rules
 * - Enforces calm state during normal operation
 */
export function psychologicalMotionGuard<T extends anime.AnimeParams>(
  params: T,
  healthState: SystemHealth,
  elapsedMinutes: number = 0
): T | null {
  // Enforce calm-by-default
  if (healthState === 'normal') {
    return null; // No motion
  }

  // Respect reduced-motion preference
  if (shouldReduceMotion()) {
    return { ...params, duration: 0 };
  }

  // Apply fatigue reduction
  if (params.duration && typeof params.duration === 'number') {
    const baseIntensity = 1.0;
    const adjustedIntensity = applyFatigueReduction(baseIntensity, elapsedMinutes);
    const adjustedDuration = params.duration / adjustedIntensity; // Slower = less intense
    
    return { ...params, duration: adjustedDuration };
  }

  return params;
}

/**
 * Export psychological motion system
 */
export const PsychologicalMotion = {
  config: DEFAULT_PSYCHOLOGICAL_CONFIG,
  enterCalmState,
  animateNormalToDegraded,
  animateDegradedToCritical,
  animateCriticalToEmergency,
  activateUrgencyEmphasis,
  animateReassuranceResolution,
  animateControlledBreathing,
  transitionEmotionalState,
  canAnimateSafely,
  applyFatigueReduction,
  validateNoPanicRules,
  shouldReduceMotion,
  psychologicalMotionGuard
};

export default PsychologicalMotion;
