/**
 * Cognitive Motion React Hooks
 * 
 * React integration layer for cognitive load reduction motion system
 * All hooks respect reduced-motion preferences and fatigue management
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  animateProgressiveDisclosure,
  animateSequentialDisclosure,
  animateFocusDimming,
  animateErrorPreventionCue,
  animateSequentialAttention,
  enterQuietState,
  shouldReduceMotion,
  cognitiveMotionGuard,
  DEFAULT_COGNITIVE_CONFIG,
  type DisclosureState,
  type FocusContext,
  type SequentialLayer,
  type ErrorPreventionContext,
  type CognitiveMotionConfig
} from './cognitiveMotion';

/**
 * Hook: Progressive Disclosure
 * 
 * Manages smooth expand/collapse of content sections
 * Returns state and toggle function
 * 
 * Usage:
 * ```tsx
 * const { isExpanded, toggle, containerRef } = useProgressiveDisclosure();
 * 
 * <div ref={containerRef}>
 *   <button onClick={toggle}>Expand Details</button>
 *   <div data-disclosure-content>{details}</div>
 * </div>
 * ```
 */
export function useProgressiveDisclosure(
  initialExpanded: boolean = false,
  config: CognitiveMotionConfig = DEFAULT_COGNITIVE_CONFIG
) {
  const [isExpanded, setIsExpanded] = useState(initialExpanded);
  const [disclosureState, setDisclosureState] = useState<DisclosureState>(
    initialExpanded ? 'expanded' : 'collapsed'
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<anime.AnimeInstance | null>(null);

  const toggle = useCallback(() => {
    if (!containerRef.current) return;

    // Cancel previous animation
    if (animationRef.current) {
      animationRef.current.pause();
    }

    const newState = isExpanded ? 'collapsing' : 'expanding';
    setDisclosureState(newState);

    // Animate disclosure
    animationRef.current = animateProgressiveDisclosure(
      containerRef.current,
      newState,
      config
    );

    // Update state after animation
    setTimeout(() => {
      setIsExpanded(!isExpanded);
      setDisclosureState(!isExpanded ? 'expanded' : 'collapsed');
    }, config.disclosureDuration);
  }, [isExpanded, config]);

  return {
    isExpanded,
    disclosureState,
    toggle,
    containerRef
  };
}

/**
 * Hook: Sequential Disclosure
 * 
 * Reveals child elements in reading order when expanded
 * 
 * Usage:
 * ```tsx
 * const { containerRef, reveal } = useSequentialDisclosure([
 *   '.title',
 *   '.status', 
 *   '.details',
 *   '.actions'
 * ]);
 * 
 * <div ref={containerRef}>
 *   <button onClick={reveal}>Show Details</button>
 *   <div className="title">Incident Report</div>
 *   <div className="status">Critical</div>
 *   ...
 * </div>
 * ```
 */
export function useSequentialDisclosure(
  childSelectors: string[],
  config: CognitiveMotionConfig = DEFAULT_COGNITIVE_CONFIG
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isRevealed, setIsRevealed] = useState(false);

  const reveal = useCallback(() => {
    if (!containerRef.current || isRevealed) return;

    // Hide children initially
    childSelectors.forEach(selector => {
      const elements = containerRef.current!.querySelectorAll(selector);
      elements.forEach((el: Element) => {
        (el as HTMLElement).style.opacity = '0';
      });
    });

    // Animate sequential reveal
    animateSequentialDisclosure(containerRef.current, childSelectors, config);
    setIsRevealed(true);
  }, [childSelectors, isRevealed, config]);

  const reset = useCallback(() => {
    setIsRevealed(false);
    if (containerRef.current) {
      childSelectors.forEach(selector => {
        const elements = containerRef.current!.querySelectorAll(selector);
        elements.forEach((el: Element) => {
          (el as HTMLElement).style.opacity = '1';
        });
      });
    }
  }, [childSelectors]);

  return {
    containerRef,
    reveal,
    reset,
    isRevealed
  };
}

/**
 * Hook: Focus Management
 * 
 * Handles focus dimming and elevation
 * When element is focused, others are dimmed
 * 
 * Usage:
 * ```tsx
 * const { focusedId, setFocus, clearFocus } = useFocusManagement();
 * 
 * <div data-focus-id="incident-1" onClick={() => setFocus('incident-1')}>
 *   Incident Card
 * </div>
 * ```
 */
export function useFocusManagement(
  config: CognitiveMotionConfig = DEFAULT_COGNITIVE_CONFIG
) {
  const [focusContext, setFocusContext] = useState<FocusContext>({
    focusedId: null,
    focusLevel: 'none',
    dimmedElements: new Set()
  });

  const elementsRef = useRef<HTMLElement[]>([]);

  const setFocus = useCallback((elementId: string, level: FocusContext['focusLevel'] = 'primary') => {
    // Collect all focus-aware elements
    const allElements = Array.from(
      document.querySelectorAll('[data-focus-id]')
    ) as HTMLElement[];

    elementsRef.current = allElements;

    // Update focus context
    const dimmedSet = new Set(
      allElements
        .map(el => el.getAttribute('data-focus-id'))
        .filter((id): id is string => id !== null && id !== elementId)
    );

    const newContext: FocusContext = {
      focusedId: elementId,
      focusLevel: level,
      dimmedElements: dimmedSet
    };

    setFocusContext(newContext);

    // Animate focus dimming
    animateFocusDimming(newContext, allElements, config);
  }, [config]);

  const clearFocus = useCallback(() => {
    const clearedContext: FocusContext = {
      focusedId: null,
      focusLevel: 'none',
      dimmedElements: new Set()
    };

    setFocusContext(clearedContext);

    // Reset all elements
    if (elementsRef.current.length > 0) {
      animateFocusDimming(clearedContext, elementsRef.current, config);
    }
  }, [config]);

  return {
    focusContext,
    focusedId: focusContext.focusedId,
    setFocus,
    clearFocus
  };
}

/**
 * Hook: Error Prevention
 * 
 * Wraps high-impact actions with confirmation cues
 * 
 * Usage:
 * ```tsx
 * const { handleAction, isProcessing, buttonRef } = useErrorPrevention({
 *   actionType: 'high-risk',
 *   onConfirm: () => acknowledgeIncident(),
 *   affectedIds: ['device-1', 'device-2']
 * });
 * 
 * <button ref={buttonRef} onClick={handleAction} disabled={isProcessing}>
 *   Acknowledge Incident
 * </button>
 * ```
 */
export function useErrorPrevention(options: {
  actionType: ErrorPreventionContext['actionType'];
  onConfirm: () => void | Promise<void>;
  affectedIds?: string[];
  config?: CognitiveMotionConfig;
}) {
  const [isProcessing, setIsProcessing] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const handleAction = useCallback(async () => {
    if (!buttonRef.current || isProcessing) return;

    setIsProcessing(true);

    // Collect affected elements
    const affectedElements: HTMLElement[] = [];
    if (options.affectedIds) {
      options.affectedIds.forEach(id => {
        const element = document.querySelector(`[data-affect-id="${id}"]`) as HTMLElement;
        if (element) affectedElements.push(element);
      });
    }

    const context: ErrorPreventionContext = {
      actionType: options.actionType,
      affectedElements,
      requiresExplicitConfirm: options.actionType === 'high-risk' || options.actionType === 'critical'
    };

    // Animate error prevention cue
    const animation = animateErrorPreventionCue(
      buttonRef.current,
      context,
      options.config || DEFAULT_COGNITIVE_CONFIG
    );

    // Wait for animation
    await animation.finished;

    // Execute actual action
    await options.onConfirm();

    setIsProcessing(false);
  }, [isProcessing, options]);

  return {
    handleAction,
    isProcessing,
    buttonRef
  };
}

/**
 * Hook: Sequential Attention Guidance
 * 
 * Guides reading order with staggered entry
 * 
 * Usage:
 * ```tsx
 * const { containerRef, registerLayer, triggerSequence } = useSequentialAttention();
 * 
 * <div ref={containerRef}>
 *   <div ref={el => registerLayer('title', el, 1, true)}>Title</div>
 *   <div ref={el => registerLayer('status', el, 2, true)}>Status</div>
 *   <div ref={el => registerLayer('details', el, 3, false)}>Details</div>
 * </div>
 * 
 * <button onClick={triggerSequence}>Show Info</button>
 * ```
 */
export function useSequentialAttention(
  config: CognitiveMotionConfig = DEFAULT_COGNITIVE_CONFIG
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const layersRef = useRef<Map<string, SequentialLayer>>(new Map());
  const [isSequencing, setIsSequencing] = useState(false);

  const registerLayer = useCallback((
    id: string,
    element: HTMLElement | null,
    priority: number,
    isRequired: boolean = false
  ) => {
    if (!element) return;

    layersRef.current.set(id, {
      id,
      priority,
      element,
      isRequired
    });

    // Hide initially
    element.style.opacity = '0';
  }, []);

  const triggerSequence = useCallback(() => {
    if (isSequencing) return;

    const layers = Array.from(layersRef.current.values());
    if (layers.length === 0) return;

    setIsSequencing(true);
    animateSequentialAttention(layers, config);

    // Mark complete after longest animation
    const maxPriority = Math.max(...layers.map(l => l.priority));
    const totalDuration = maxPriority * config.sequenceStaggerDelay + config.sequenceEntryDuration;
    
    setTimeout(() => {
      setIsSequencing(false);
    }, totalDuration);
  }, [isSequencing, config]);

  const reset = useCallback(() => {
    layersRef.current.forEach(layer => {
      layer.element.style.opacity = '0';
    });
    setIsSequencing(false);
  }, []);

  return {
    containerRef,
    registerLayer,
    triggerSequence,
    reset,
    isSequencing
  };
}

/**
 * Hook: Quiet State Management
 * 
 * Enforces "no motion during normal state" principle
 * 
 * Usage:
 * ```tsx
 * const { isQuiet, enterQuiet, exitQuiet } = useQuietState();
 * 
 * useEffect(() => {
 *   if (systemHealth === 'normal' && incidentCount === 0) {
 *     enterQuiet();
 *   } else {
 *     exitQuiet();
 *   }
 * }, [systemHealth, incidentCount]);
 * ```
 */
export function useQuietState() {
  const [isQuiet, setIsQuiet] = useState(false);
  const elementsRef = useRef<HTMLElement[]>([]);

  const enterQuiet = useCallback(() => {
    // Collect all motion-enabled elements
    const motionElements = Array.from(
      document.querySelectorAll('[data-cognitive-motion]')
    ) as HTMLElement[];

    elementsRef.current = motionElements;
    enterQuietState(motionElements);
    setIsQuiet(true);
  }, []);

  const exitQuiet = useCallback(() => {
    setIsQuiet(false);
  }, []);

  return {
    isQuiet,
    enterQuiet,
    exitQuiet
  };
}

/**
 * Hook: Fatigue-Aware Motion
 * 
 * Tracks elapsed time and reduces motion frequency
 * 
 * Usage:
 * ```tsx
 * const { elapsedMinutes, reductionMultiplier } = useFatigueAwareMotion();
 * 
 * // Pass to motion config or adjust durations
 * const adjustedDuration = baseDuration * reductionMultiplier;
 * ```
 */
export function useFatigueAwareMotion(
  config: CognitiveMotionConfig = DEFAULT_COGNITIVE_CONFIG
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

  // Calculate reduction multiplier
  const reductionSteps = Math.floor(elapsedMinutes / (config.fatigueReductionInterval / 60000));
  const reductionMultiplier = Math.pow(config.fatigueReductionFactor, reductionSteps);
  const cappedMultiplier = Math.min(reductionMultiplier, 2.0); // Never slower than 2x

  const resetTimer = useCallback(() => {
    startTimeRef.current = Date.now();
    setElapsedMinutes(0);
  }, []);

  return {
    elapsedMinutes,
    reductionMultiplier: cappedMultiplier,
    resetTimer,
    isFatigueReductionActive: elapsedMinutes > (config.fatigueReductionInterval / 60000)
  };
}

/**
 * Hook: Reduced Motion Detection
 * 
 * Detects user's accessibility preference
 * 
 * Usage:
 * ```tsx
 * const prefersReducedMotion = useReducedMotion();
 * 
 * if (prefersReducedMotion) {
 *   // Skip animations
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
 * Export all hooks
 */
export const CognitiveMotionHooks = {
  useProgressiveDisclosure,
  useSequentialDisclosure,
  useFocusManagement,
  useErrorPrevention,
  useSequentialAttention,
  useQuietState,
  useFatigueAwareMotion,
  useReducedMotion
};

export default CognitiveMotionHooks;
