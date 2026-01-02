/**
 * Psychological Motion React Hooks
 * 
 * React integration for emotionally regulated motion system
 * Enforces psychological safety rules and calm-by-default behavior
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  enterCalmState,
  activateUrgencyEmphasis,
  animateReassuranceResolution,
  animateControlledBreathing,
  transitionEmotionalState,
  applyFatigueReduction,
  shouldReduceMotion,
  psychologicalMotionGuard,
  DEFAULT_PSYCHOLOGICAL_CONFIG,
  type SystemHealth,
  type ResolutionState,
  type EmotionalIntensity,
  type PsychologicalMotionConfig
} from './psychologicalMotion';

/**
 * Hook: System Health State Management
 * 
 * Manages overall system health and triggers appropriate motion
 * Enforces calm-by-default when healthy
 * 
 * Usage:
 * ```tsx
 * const { systemHealth, setSystemHealth } = useSystemHealth();
 * 
 * useEffect(() => {
 *   if (criticalIncidents > 0) setSystemHealth('critical');
 *   else if (warnings > 0) setSystemHealth('degraded');
 *   else setSystemHealth('normal');
 * }, [criticalIncidents, warnings]);
 * ```
 */
export function useSystemHealth(initialHealth: SystemHealth = 'normal') {
  const [systemHealth, setSystemHealth] = useState<SystemHealth>(initialHealth);
  const [previousHealth, setPreviousHealth] = useState<SystemHealth>(initialHealth);
  const [transitionTimestamp, setTransitionTimestamp] = useState<number>(Date.now());

  const updateHealth = useCallback((newHealth: SystemHealth) => {
    if (newHealth !== systemHealth) {
      setPreviousHealth(systemHealth);
      setSystemHealth(newHealth);
      setTransitionTimestamp(Date.now());
    }
  }, [systemHealth]);

  return {
    systemHealth,
    previousHealth,
    setSystemHealth: updateHealth,
    transitionTimestamp,
    isCalm: systemHealth === 'normal',
    isUrgent: systemHealth === 'critical' || systemHealth === 'emergency'
  };
}

/**
 * Hook: Emotional State Transitions
 * 
 * Automatically handles smooth transitions between system states
 * Prevents abrupt emotional shocks
 * 
 * Usage:
 * ```tsx
 * const elementRef = useEmotionalTransition(systemHealth);
 * 
 * <div ref={elementRef} className="status-indicator">
 *   System Status
 * </div>
 * ```
 */
export function useEmotionalTransition(
  systemHealth: SystemHealth,
  config: PsychologicalMotionConfig = DEFAULT_PSYCHOLOGICAL_CONFIG
) {
  const elementRef = useRef<HTMLDivElement>(null);
  const previousHealthRef = useRef<SystemHealth>(systemHealth);
  const animationRef = useRef<anime.AnimeInstance | null>(null);

  useEffect(() => {
    if (!elementRef.current) return;

    const element = elementRef.current;
    const previousHealth = previousHealthRef.current;

    // Transition to new state
    if (previousHealth !== systemHealth) {
      if (animationRef.current) {
        animationRef.current.pause();
      }

      animationRef.current = transitionEmotionalState(
        element,
        previousHealth,
        systemHealth,
        config
      );

      previousHealthRef.current = systemHealth;
    }

    // Cleanup
    return () => {
      if (animationRef.current) {
        animationRef.current.pause();
      }
    };
  }, [systemHealth, config]);

  return elementRef;
}

/**
 * Hook: Urgency Emphasis
 * 
 * Activates motion ONLY for elements requiring attention
 * Respects attention containment rules
 * 
 * Usage:
 * ```tsx
 * const { elementRef, isEmphasized } = useUrgencyEmphasis({
 *   systemHealth,
 *   shouldEmphasize: incident.severity === 'critical'
 * });
 * 
 * <div ref={elementRef} className={isEmphasized ? 'urgent' : ''}>
 *   {incident.title}
 * </div>
 * ```
 */
export function useUrgencyEmphasis(options: {
  systemHealth: SystemHealth;
  shouldEmphasize: boolean;
  config?: PsychologicalMotionConfig;
}) {
  const elementRef = useRef<HTMLDivElement>(null);
  const [isEmphasized, setIsEmphasized] = useState(false);
  const animationRef = useRef<anime.AnimeInstance | null>(null);

  useEffect(() => {
    if (!elementRef.current) return;

    const element = elementRef.current;

    // Clear previous animation
    if (animationRef.current) {
      animationRef.current.pause();
    }

    // Apply emphasis if needed
    if (options.shouldEmphasize && options.systemHealth !== 'normal') {
      animationRef.current = activateUrgencyEmphasis(
        element,
        options.systemHealth,
        options.config || DEFAULT_PSYCHOLOGICAL_CONFIG
      );
      setIsEmphasized(true);
    } else {
      // Return to calm state
      enterCalmState([element]);
      setIsEmphasized(false);
    }

    // Cleanup
    return () => {
      if (animationRef.current) {
        animationRef.current.pause();
      }
    };
  }, [options.systemHealth, options.shouldEmphasize, options.config]);

  return {
    elementRef,
    isEmphasized
  };
}

/**
 * Hook: Resolution Animation
 * 
 * Provides emotional closure when incidents resolve
 * Reassuring withdrawal of emphasis
 * 
 * Usage:
 * ```tsx
 * const { elementRef, triggerResolution, isResolving } = useResolutionAnimation();
 * 
 * const handleResolve = async () => {
 *   await resolveIncident();
 *   triggerResolution();
 * };
 * ```
 */
export function useResolutionAnimation(
  config: PsychologicalMotionConfig = DEFAULT_PSYCHOLOGICAL_CONFIG
) {
  const elementRef = useRef<HTMLDivElement>(null);
  const [isResolving, setIsResolving] = useState(false);
  const [resolutionState, setResolutionState] = useState<ResolutionState>('active');

  const triggerResolution = useCallback(() => {
    if (!elementRef.current || isResolving) return;

    setIsResolving(true);
    setResolutionState('resolving');

    const animation = animateReassuranceResolution(elementRef.current, config);

    animation.finished.then(() => {
      setIsResolving(false);
      setResolutionState('resolved');
    });
  }, [isResolving, config]);

  const reset = useCallback(() => {
    setIsResolving(false);
    setResolutionState('active');
    if (elementRef.current) {
      enterCalmState([elementRef.current]);
    }
  }, []);

  return {
    elementRef,
    triggerResolution,
    reset,
    isResolving,
    resolutionState
  };
}

/**
 * Hook: Controlled Breathing
 * 
 * Slow, rhythmic emphasis for sustained attention
 * Calming effect for persistent conditions
 * 
 * Usage:
 * ```tsx
 * const breathingRef = useControlledBreathing({
 *   intensity: 'alert',
 *   enabled: hasWarnings
 * });
 * 
 * <div ref={breathingRef} className="warning-banner">
 *   System has active warnings
 * </div>
 * ```
 */
export function useControlledBreathing(options: {
  intensity: EmotionalIntensity;
  enabled: boolean;
  config?: PsychologicalMotionConfig;
}) {
  const elementRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<anime.AnimeInstance | null>(null);

  useEffect(() => {
    if (!elementRef.current) return;

    const element = elementRef.current;

    // Clear previous animation
    if (animationRef.current) {
      animationRef.current.pause();
    }

    // Start breathing if enabled
    if (options.enabled) {
      animationRef.current = animateControlledBreathing(
        element,
        options.intensity,
        options.config || DEFAULT_PSYCHOLOGICAL_CONFIG
      );
    } else {
      enterCalmState([element]);
    }

    // Cleanup
    return () => {
      if (animationRef.current) {
        animationRef.current.pause();
      }
    };
  }, [options.intensity, options.enabled, options.config]);

  return elementRef;
}

/**
 * Hook: Fatigue-Aware Motion
 * 
 * Tracks elapsed time and reduces motion intensity
 * Prevents emotional exhaustion during long shifts
 * 
 * Usage:
 * ```tsx
 * const { intensityMultiplier, elapsedMinutes, reset } = useFatigueAwareMotion();
 * 
 * // Adjust animation intensity
 * const adjustedOpacity = baseOpacity * intensityMultiplier;
 * ```
 */
export function useFatigueAwareMotion(
  config: PsychologicalMotionConfig = DEFAULT_PSYCHOLOGICAL_CONFIG
) {
  const [elapsedMinutes, setElapsedMinutes] = useState(0);
  const startTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 60000);
      setElapsedMinutes(elapsed);
    }, 60000); // Check every minute

    return () => clearInterval(interval);
  }, []);

  const intensityMultiplier = applyFatigueReduction(1.0, elapsedMinutes, config);

  const reset = useCallback(() => {
    startTimeRef.current = Date.now();
    setElapsedMinutes(0);
  }, []);

  return {
    intensityMultiplier,
    elapsedMinutes,
    reset,
    isFatigueReductionActive: elapsedMinutes > (config.fatigueReductionInterval / 60000)
  };
}

/**
 * Hook: Calm-by-Default Enforcer
 * 
 * Ensures elements remain still during normal operation
 * Automatically enters calm state when system is healthy
 * 
 * Usage:
 * ```tsx
 * const calmRef = useCalmByDefault(systemHealth);
 * 
 * <div ref={calmRef} className="dashboard-content">
 *   {content}
 * </div>
 * ```
 */
export function useCalmByDefault(systemHealth: SystemHealth) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Enforce calm state when system is normal
    if (systemHealth === 'normal') {
      const motionElements = Array.from(
        containerRef.current.querySelectorAll('[data-psychological-motion]')
      ) as HTMLElement[];

      enterCalmState(motionElements);
    }
  }, [systemHealth]);

  return containerRef;
}

/**
 * Hook: Reduced Motion Detection
 * 
 * Detects accessibility preference
 * Ensures motion never relies on animation alone
 * 
 * Usage:
 * ```tsx
 * const prefersReducedMotion = useReducedMotion();
 * 
 * if (prefersReducedMotion) {
 *   // Show immediate state changes without animation
 * }
 * ```
 */
export function useReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState(shouldReduceMotion());

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    
    const handleChange = () => {
      setPrefersReduced(shouldReduceMotion());
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return prefersReduced;
}

/**
 * Hook: Incident Lifecycle Management
 * 
 * Tracks incident through emotional states: active → acknowledging → resolving → resolved
 * Triggers appropriate reassurance motion
 * 
 * Usage:
 * ```tsx
 * const {
 *   incidentRef,
 *   acknowledge,
 *   resolve,
 *   state
 * } = useIncidentLifecycle(incident.id);
 * ```
 */
export function useIncidentLifecycle(incidentId: string) {
  const elementRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<ResolutionState>('active');
  const animationRef = useRef<anime.AnimeInstance | null>(null);

  const acknowledge = useCallback(() => {
    setState('acknowledging');
    
    // Brief confirmation animation
    if (elementRef.current) {
      animationRef.current = anime({
        targets: elementRef.current,
        scale: [1, 1.02, 1],
        borderColor: ['rgba(33, 150, 243, 0.3)', 'rgba(33, 150, 243, 0.8)', 'rgba(33, 150, 243, 0.3)'],
        duration: 800,
        easing: 'easeInOutQuad',
        complete: () => {
          setState('active'); // Return to active but acknowledged
        }
      });
    }
  }, []);

  const resolve = useCallback(() => {
    if (!elementRef.current) return;

    setState('resolving');
    
    animationRef.current = animateReassuranceResolution(
      elementRef.current,
      DEFAULT_PSYCHOLOGICAL_CONFIG
    );

    animationRef.current.finished.then(() => {
      setState('resolved');
    });
  }, []);

  const reset = useCallback(() => {
    setState('active');
    if (elementRef.current) {
      enterCalmState([elementRef.current]);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (animationRef.current) {
        animationRef.current.pause();
      }
    };
  }, []);

  return {
    incidentRef: elementRef,
    acknowledge,
    resolve,
    reset,
    state,
    isActive: state === 'active',
    isAcknowledged: state === 'acknowledging',
    isResolving: state === 'resolving',
    isResolved: state === 'resolved'
  };
}

/**
 * Export all psychological motion hooks
 */
export const PsychologicalMotionHooks = {
  useSystemHealth,
  useEmotionalTransition,
  useUrgencyEmphasis,
  useResolutionAnimation,
  useControlledBreathing,
  useFatigueAwareMotion,
  useCalmByDefault,
  useReducedMotion,
  useIncidentLifecycle
};

export default PsychologicalMotionHooks;
