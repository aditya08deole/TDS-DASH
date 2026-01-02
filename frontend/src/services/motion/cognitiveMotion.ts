/**
 * Cognitive Load Reduction & Focus-Guidance Motion System
 * 
 * Core Principle: Motion should reduce thinking, not add to it.
 * Animation guides attention, sequences understanding, and prevents mistakes.
 * 
 * Motion appears ONLY when:
 * - Attention is required
 * - User explicitly interacts
 * - Information structure changes
 * - Decision point reached
 * 
 * NEVER for:
 * - Idle decoration
 * - Normal/stable states
 * - Background ambiance
 * 
 * Design for operators under fatigue, stress, and time pressure.
 */

import anime from 'animejs';

/**
 * Cognitive Motion Configuration
 * Tuned for human perception and decision-making under stress
 */
export interface CognitiveMotionConfig {
  // Progressive Disclosure
  disclosureDuration: number;        // 400ms - smooth reveal without feeling slow
  disclosureStagger: number;         // 50ms - gentle sequential appearance
  
  // Focus Management
  focusDimDuration: number;          // 500ms - clear but not abrupt context shift
  focusElevationScale: number;       // 1.02 - subtle emphasis without distraction
  dimOpacity: number;                // 0.4 - maintains context awareness
  
  // Error Prevention
  confirmationPauseDuration: number; // 300ms - forces deliberate action
  consequenceHighlightDuration: number; // 600ms - shows impact without alarm
  
  // Sequential Guidance
  sequenceStaggerDelay: number;      // 120ms - natural reading rhythm
  sequenceEntryDuration: number;     // 350ms - appears intentional not jarring
  
  // Fatigue Management
  fatigueReductionInterval: number;  // 10 minutes between motion reduction steps
  fatigueReductionFactor: number;    // 0.85 - gradual slowdown per step
}

export const DEFAULT_COGNITIVE_CONFIG: CognitiveMotionConfig = {
  disclosureDuration: 400,
  disclosureStagger: 50,
  focusDimDuration: 500,
  focusElevationScale: 1.02,
  dimOpacity: 0.4,
  confirmationPauseDuration: 300,
  consequenceHighlightDuration: 600,
  sequenceStaggerDelay: 120,
  sequenceEntryDuration: 350,
  fatigueReductionInterval: 600000, // 10 minutes
  fatigueReductionFactor: 0.85
};

/**
 * Disclosure State - tracks what information is visible
 */
export type DisclosureState = 'collapsed' | 'expanding' | 'expanded' | 'collapsing';

/**
 * Focus State - tracks attention hierarchy
 */
export interface FocusContext {
  focusedId: string | null;
  focusLevel: 'none' | 'primary' | 'secondary'; // Depth of focus
  dimmedElements: Set<string>;
}

/**
 * Sequential Layer - defines information hierarchy for guided scanning
 */
export interface SequentialLayer {
  id: string;
  priority: number; // 1 = first to appear, higher = later
  element: HTMLElement;
  isRequired: boolean; // Must be read before action
}

/**
 * Error-Prevention Context
 */
export interface ErrorPreventionContext {
  actionType: 'low-risk' | 'medium-risk' | 'high-risk' | 'critical';
  affectedElements: HTMLElement[];
  requiresExplicitConfirm: boolean;
}

/**
 * Progressive Disclosure Animation
 * 
 * Smoothly reveals hidden information when user explicitly requests it.
 * Height + opacity transition prevents jarring content jumps.
 * 
 * Cognitive Goal: Help operator visually track *where* new info appeared
 * 
 * @param container - Element containing content to reveal
 * @param state - Current disclosure state
 * @param config - Motion configuration
 */
export function animateProgressiveDisclosure(
  container: HTMLElement,
  state: DisclosureState,
  config: CognitiveMotionConfig = DEFAULT_COGNITIVE_CONFIG
): anime.AnimeInstance {
  const content = container.querySelector('[data-disclosure-content]') as HTMLElement;
  
  if (!content) {
    console.warn('Progressive disclosure requires [data-disclosure-content] element');
    return anime({ targets: container, duration: 0 });
  }

  // Store natural height for expansion
  const naturalHeight = content.scrollHeight;

  if (state === 'expanding') {
    // Reveal: 0 height → natural height, opacity 0 → 1
    return anime({
      targets: content,
      height: [0, naturalHeight],
      opacity: [0, 1],
      duration: config.disclosureDuration,
      easing: 'easeOutCubic',
      begin: () => {
        content.style.overflow = 'hidden';
        content.style.display = 'block';
      },
      complete: () => {
        content.style.height = 'auto'; // Allow dynamic content
        content.style.overflow = 'visible';
      }
    });
  } else if (state === 'collapsing') {
    // Hide: natural height → 0, opacity 1 → 0
    return anime({
      targets: content,
      height: [naturalHeight, 0],
      opacity: [1, 0],
      duration: config.disclosureDuration * 0.8, // Slightly faster collapse
      easing: 'easeInOutQuad',
      begin: () => {
        content.style.overflow = 'hidden';
      },
      complete: () => {
        content.style.display = 'none';
      }
    });
  }

  return anime({ targets: content, duration: 0 });
}

/**
 * Progressive Disclosure with Sequential Children
 * 
 * When revealing complex information, stagger child elements slightly
 * to guide reading order: title → status → details → actions
 * 
 * Cognitive Goal: Reduce information overload via natural scanning rhythm
 */
export function animateSequentialDisclosure(
  container: HTMLElement,
  childSelectors: string[], // In desired reading order
  config: CognitiveMotionConfig = DEFAULT_COGNITIVE_CONFIG
): anime.AnimeInstance {
  const timeline = anime.timeline({
    easing: 'easeOutCubic'
  });

  childSelectors.forEach((selector, index) => {
    const elements = container.querySelectorAll(selector);
    if (elements.length > 0) {
      timeline.add({
        targets: Array.from(elements),
        opacity: [0, 1],
        translateY: [8, 0],
        duration: config.sequenceEntryDuration,
        delay: anime.stagger(config.disclosureStagger)
      }, index * config.sequenceStaggerDelay); // Stagger layers
    }
  });

  return timeline;
}

/**
 * Focus Dimming Mechanism
 * 
 * When operator selects specific element (incident, device, panel):
 * - Dim non-relevant elements (opacity 0.4)
 * - Slightly elevate focused element (scale 1.02)
 * - Maintain context awareness (no hiding, just de-emphasis)
 * 
 * Cognitive Goal: Guide attention without creating tunnel vision
 * 
 * @param focusContext - Current focus state
 * @param allElements - All elements in context (for dimming)
 * @param config - Motion configuration
 */
export function animateFocusDimming(
  focusContext: FocusContext,
  allElements: HTMLElement[],
  config: CognitiveMotionConfig = DEFAULT_COGNITIVE_CONFIG
): anime.AnimeInstance {
  const timeline = anime.timeline({
    duration: config.focusDimDuration,
    easing: 'easeInOutQuad'
  });

  allElements.forEach(element => {
    const elementId = element.getAttribute('data-focus-id');
    const isFocused = elementId === focusContext.focusedId;
    const isDimmed = focusContext.dimmedElements.has(elementId || '');

    if (isFocused) {
      // Elevate focused element
      timeline.add({
        targets: element,
        opacity: 1,
        scale: config.focusElevationScale,
        zIndex: 10,
        duration: config.focusDimDuration
      }, 0);
    } else if (isDimmed || focusContext.focusedId) {
      // Dim non-focused elements
      timeline.add({
        targets: element,
        opacity: config.dimOpacity,
        scale: 1,
        zIndex: 1,
        duration: config.focusDimDuration
      }, 0);
    } else {
      // Reset to normal
      timeline.add({
        targets: element,
        opacity: 1,
        scale: 1,
        zIndex: 1,
        duration: config.focusDimDuration
      }, 0);
    }
  });

  return timeline;
}

/**
 * Error-Prevention Motion Cue
 * 
 * For high-impact actions (acknowledge incident, disable device, change config):
 * 1. Brief pause (300ms) - forces deliberate action
 * 2. Subtle border pulse - confirms action registering
 * 3. Consequence highlight - shows affected elements
 * 
 * Cognitive Goal: Encourage careful decision without fear/alarm
 * 
 * Design Philosophy: Not a scary warning, but a gentle "are you sure?" cue
 */
export function animateErrorPreventionCue(
  actionButton: HTMLElement,
  context: ErrorPreventionContext,
  config: CognitiveMotionConfig = DEFAULT_COGNITIVE_CONFIG
): anime.AnimeInstance {
  const timeline = anime.timeline();

  // Step 1: Confirmation pause (scale pulse)
  timeline.add({
    targets: actionButton,
    scale: [1, 1.05, 1],
    duration: config.confirmationPauseDuration,
    easing: 'easeInOutQuad',
    begin: () => {
      actionButton.style.pointerEvents = 'none'; // Prevent double-click
    }
  });

  // Step 2: Action accepted - proceed indicator
  if (context.requiresExplicitConfirm) {
    timeline.add({
      targets: actionButton,
      borderColor: ['#2196f3', '#4caf50'],
      duration: 200,
      easing: 'easeOutCubic'
    });
  }

  // Step 3: Show consequence - highlight affected elements
  if (context.affectedElements.length > 0) {
    timeline.add({
      targets: context.affectedElements,
      outline: ['0px solid transparent', '2px solid rgba(33, 150, 243, 0.5)', '0px solid transparent'],
      duration: config.consequenceHighlightDuration,
      easing: 'easeOutCubic',
      delay: anime.stagger(80) // Stagger to show relationships
    }, `-=${config.confirmationPauseDuration * 0.5}`); // Overlap slightly
  }

  // Re-enable interaction
  timeline.complete = () => {
    actionButton.style.pointerEvents = 'auto';
  };

  return timeline;
}

/**
 * Sequential Attention Guidance
 * 
 * For complex views (incident → cause → recommended action):
 * Use staggered entry to guide reading order
 * 
 * Reading Sequence Example:
 * 1. Primary Identifier (what happened) - 0ms
 * 2. Status/Severity (how bad) - 120ms
 * 3. Spatial Context (where) - 240ms
 * 4. Diagnostic Details (why) - 360ms
 * 5. Recommended Actions (what to do) - 480ms
 * 
 * Cognitive Goal: Reduce missed information during stress
 */
export function animateSequentialAttention(
  layers: SequentialLayer[],
  config: CognitiveMotionConfig = DEFAULT_COGNITIVE_CONFIG
): anime.AnimeInstance {
  // Sort by priority
  const sortedLayers = [...layers].sort((a, b) => a.priority - b.priority);

  const timeline = anime.timeline({
    easing: 'easeOutCubic'
  });

  sortedLayers.forEach((layer, index) => {
    timeline.add({
      targets: layer.element,
      opacity: [0, 1],
      translateY: [12, 0],
      duration: config.sequenceEntryDuration,
      begin: () => {
        // Add visual indicator for required reading
        if (layer.isRequired) {
          layer.element.setAttribute('data-required-reading', 'true');
        }
      }
    }, index * config.sequenceStaggerDelay);
  });

  return timeline;
}

/**
 * Quiet State - No Motion
 * 
 * When system is normal/stable:
 * - Cancel all active animations
 * - Return elements to resting state
 * - No idle motion whatsoever
 * 
 * Cognitive Goal: Motion silence = "all is well"
 */
export function enterQuietState(
  elements: HTMLElement[]
): void {
  // Cancel all running animations
  anime.remove(elements);

  // Reset to default state immediately (no animation)
  elements.forEach(element => {
    element.style.opacity = '1';
    element.style.transform = 'none';
    element.style.transition = 'none';
  });
}

/**
 * Fatigue-Aware Motion Reducer
 * 
 * During prolonged incidents (>30 minutes), gradually slow animation speeds
 * to reduce visual fatigue
 * 
 * Multiplies all durations by reduction factor over time
 */
export function applyFatigueReduction(
  baseDuration: number,
  elapsedMinutes: number,
  config: CognitiveMotionConfig = DEFAULT_COGNITIVE_CONFIG
): number {
  const reductionSteps = Math.floor(elapsedMinutes / (config.fatigueReductionInterval / 60000));
  const reductionMultiplier = Math.pow(config.fatigueReductionFactor, reductionSteps);
  
  // Cap at 2x slower (never make motion feel broken)
  return Math.min(baseDuration * reductionMultiplier, baseDuration * 2);
}

/**
 * Accessibility Check
 * 
 * Respects user's reduced-motion preference
 * Returns true if motion should be skipped
 */
export function shouldReduceMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Cognitive Motion Guard
 * 
 * Wrapper that enforces cognitive motion constraints:
 * - No motion if reduced-motion preference
 * - No motion shorter than perception threshold (150ms)
 * - No motion during quiet state
 * - Apply fatigue reduction if applicable
 */
export function cognitiveMotionGuard<T extends anime.AnimeParams>(
  params: T,
  elapsedMinutes: number = 0,
  isQuietState: boolean = false
): T {
  // Skip motion if reduced-motion preference
  if (shouldReduceMotion()) {
    return { ...params, duration: 0 };
  }

  // Skip motion during quiet state
  if (isQuietState) {
    return { ...params, duration: 0 };
  }

  // Apply fatigue reduction
  if (params.duration && typeof params.duration === 'number') {
    const adjustedDuration = applyFatigueReduction(params.duration, elapsedMinutes);
    return { ...params, duration: adjustedDuration };
  }

  return params;
}

/**
 * Micro-Interaction Validator
 * 
 * Prevents "micro-noise" - animations too brief to be useful
 * Minimum duration: 150ms (below perception threshold)
 */
export function validateMotionTiming(duration: number): boolean {
  const MIN_DURATION = 150;
  if (duration < MIN_DURATION && duration !== 0) {
    console.warn(`Motion duration ${duration}ms is below perception threshold (${MIN_DURATION}ms). Increase duration or remove animation.`);
    return false;
  }
  return true;
}

/**
 * Export configuration and utilities
 */
export const CognitiveMotion = {
  config: DEFAULT_COGNITIVE_CONFIG,
  animateProgressiveDisclosure,
  animateSequentialDisclosure,
  animateFocusDimming,
  animateErrorPreventionCue,
  animateSequentialAttention,
  enterQuietState,
  applyFatigueReduction,
  shouldReduceMotion,
  cognitiveMotionGuard,
  validateMotionTiming
};

export default CognitiveMotion;
