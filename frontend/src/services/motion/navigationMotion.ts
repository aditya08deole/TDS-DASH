/**
 * Navigation, View Transition, and Context-Preservation Motion System
 * "Where did I come from, and where am I now?"
 */

import anime from 'animejs';

export interface NavigationMotionConfig {
  enableMotion: boolean;
  transitionDuration: number;
  staggerDelay: number;
  exitDuration: number;
}

export const DEFAULT_NAVIGATION_CONFIG: NavigationMotionConfig = {
  enableMotion: true,
  transitionDuration: 400,
  staggerDelay: 50,
  exitDuration: 300
};

/**
 * Shared Element Transition
 * Animate element from source position to target position
 */
export function animateSharedElement(
  sourceElement: HTMLElement,
  targetElement: HTMLElement,
  config: NavigationMotionConfig = DEFAULT_NAVIGATION_CONFIG
): Promise<void> {
  if (!config.enableMotion) return Promise.resolve();

  // Get source and target positions
  const sourceRect = sourceElement.getBoundingClientRect();
  const targetRect = targetElement.getBoundingClientRect();

  // Calculate deltas
  const deltaX = sourceRect.left - targetRect.left;
  const deltaY = sourceRect.top - targetRect.top;
  const deltaWidth = sourceRect.width / targetRect.width;
  const deltaHeight = sourceRect.height / targetRect.height;

  // Set initial state on target
  targetElement.style.transform = `translate(${deltaX}px, ${deltaY}px) scale(${deltaWidth}, ${deltaHeight})`;
  targetElement.style.opacity = '0.8';

  return new Promise((resolve) => {
    anime({
      targets: targetElement,
      translateX: [deltaX, 0],
      translateY: [deltaY, 0],
      scaleX: [deltaWidth, 1],
      scaleY: [deltaHeight, 1],
      opacity: [0.8, 1],
      duration: config.transitionDuration,
      easing: 'easeOutCubic',
      complete: () => {
        targetElement.style.transform = '';
        resolve();
      }
    });
  });
}

/**
 * Progressive Page Entry
 * Hierarchical content appearance
 */
export interface ProgressiveEntryConfig {
  layers: Array<{
    selector: string;
    priority: number; // 1 = first, 2 = second, etc.
  }>;
}

export function animateProgressiveEntry(
  container: HTMLElement,
  entryConfig: ProgressiveEntryConfig,
  config: NavigationMotionConfig = DEFAULT_NAVIGATION_CONFIG
): Promise<void> {
  if (!config.enableMotion) return Promise.resolve();

  // Sort layers by priority
  const sortedLayers = [...entryConfig.layers].sort((a, b) => a.priority - b.priority);

  return new Promise((resolve) => {
    let completedLayers = 0;

    sortedLayers.forEach((layer, index) => {
      const elements = container.querySelectorAll(layer.selector);
      if (elements.length === 0) {
        completedLayers++;
        if (completedLayers === sortedLayers.length) resolve();
        return;
      }

      // Set initial state
      elements.forEach((el) => {
        (el as HTMLElement).style.opacity = '0';
        (el as HTMLElement).style.transform = 'translateY(10px)';
      });

      // Animate with delay based on priority
      anime({
        targets: Array.from(elements),
        opacity: [0, 1],
        translateY: [10, 0],
        duration: config.transitionDuration,
        delay: index * 100 + anime.stagger(config.staggerDelay),
        easing: 'easeOutCubic',
        complete: () => {
          completedLayers++;
          if (completedLayers === sortedLayers.length) {
            // Cleanup inline styles
            elements.forEach((el) => {
              (el as HTMLElement).style.transform = '';
            });
            resolve();
          }
        }
      });
    });
  });
}

/**
 * Navigation Feedback (Selection Confirmation)
 */
export function animateSelectionFeedback(
  element: HTMLElement,
  config: NavigationMotionConfig = DEFAULT_NAVIGATION_CONFIG
): Promise<void> {
  if (!config.enableMotion) return Promise.resolve();

  return new Promise((resolve) => {
    anime({
      targets: element,
      scale: [1, 1.03, 1],
      backgroundColor: [
        window.getComputedStyle(element).backgroundColor,
        'rgba(33, 150, 243, 0.15)',
        window.getComputedStyle(element).backgroundColor
      ],
      duration: 300,
      easing: 'easeInOutQuad',
      complete: () => resolve()
    });
  });
}

/**
 * Focus Management Motion
 * Dim non-focused, elevate focused
 */
export function setFocusMode(
  focusedElement: HTMLElement,
  allElements: HTMLElement[],
  active: boolean,
  config: NavigationMotionConfig = DEFAULT_NAVIGATION_CONFIG
): void {
  if (!config.enableMotion) return;

  if (active) {
    // Dim non-focused
    allElements.forEach((el) => {
      if (el !== focusedElement) {
        anime({
          targets: el,
          opacity: [1, 0.4],
          scale: [1, 0.98],
          duration: config.transitionDuration,
          easing: 'easeOutQuad'
        });
      }
    });

    // Elevate focused
    anime({
      targets: focusedElement,
      scale: [1, 1.02],
      boxShadow: [
        '0 2px 4px rgba(0,0,0,0.1)',
        '0 8px 16px rgba(0,0,0,0.15)'
      ],
      duration: config.transitionDuration,
      easing: 'easeOutCubic'
    });
  } else {
    // Restore all
    allElements.forEach((el) => {
      anime({
        targets: el,
        opacity: [el === focusedElement ? 1 : 0.4, 1],
        scale: [el === focusedElement ? 1.02 : 0.98, 1],
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        duration: config.transitionDuration,
        easing: 'easeOutQuad'
      });
    });
  }
}

/**
 * Dropdown Expansion/Collapse
 */
export function animateDropdown(
  element: HTMLElement,
  open: boolean,
  config: NavigationMotionConfig = DEFAULT_NAVIGATION_CONFIG
): Promise<void> {
  if (!config.enableMotion) {
    element.style.display = open ? 'block' : 'none';
    return Promise.resolve();
  }

  if (open) {
    element.style.display = 'block';
    element.style.height = '0';
    element.style.opacity = '0';

    const targetHeight = element.scrollHeight;

    return new Promise((resolve) => {
      anime({
        targets: element,
        height: [0, targetHeight],
        opacity: [0, 1],
        duration: 250,
        easing: 'easeOutCubic',
        complete: () => {
          element.style.height = 'auto';
          resolve();
        }
      });
    });
  } else {
    const currentHeight = element.scrollHeight;

    return new Promise((resolve) => {
      anime({
        targets: element,
        height: [currentHeight, 0],
        opacity: [1, 0],
        duration: 200,
        easing: 'easeInCubic',
        complete: () => {
          element.style.display = 'none';
          resolve();
        }
      });
    });
  }
}

/**
 * Exit Transition (for leaving view)
 */
export function animateExit(
  element: HTMLElement,
  direction: 'up' | 'down' | 'left' | 'right' = 'up',
  config: NavigationMotionConfig = DEFAULT_NAVIGATION_CONFIG
): Promise<void> {
  if (!config.enableMotion) return Promise.resolve();

  const transforms = {
    up: 'translateY(-20px)',
    down: 'translateY(20px)',
    left: 'translateX(-20px)',
    right: 'translateX(20px)'
  };

  return new Promise((resolve) => {
    anime({
      targets: element,
      opacity: [1, 0],
      transform: ['translateY(0)', transforms[direction]],
      duration: config.exitDuration,
      easing: 'easeInCubic',
      complete: () => resolve()
    });
  });
}

/**
 * Entry Transition (for entering view)
 */
export function animateEntry(
  element: HTMLElement,
  direction: 'up' | 'down' | 'left' | 'right' = 'down',
  config: NavigationMotionConfig = DEFAULT_NAVIGATION_CONFIG
): Promise<void> {
  if (!config.enableMotion) return Promise.resolve();

  const initialTransforms = {
    up: 'translateY(20px)',
    down: 'translateY(-20px)',
    left: 'translateX(20px)',
    right: 'translateX(-20px)'
  };

  element.style.opacity = '0';
  element.style.transform = initialTransforms[direction];

  return new Promise((resolve) => {
    anime({
      targets: element,
      opacity: [0, 1],
      translateY: direction === 'up' || direction === 'down' ? [direction === 'up' ? 20 : -20, 0] : 0,
      translateX: direction === 'left' || direction === 'right' ? [direction === 'left' ? 20 : -20, 0] : 0,
      duration: config.transitionDuration,
      easing: 'easeOutCubic',
      complete: () => {
        element.style.transform = '';
        resolve();
      }
    });
  });
}

/**
 * Breadcrumb Navigation Highlight
 */
export function animateBreadcrumbHighlight(
  element: HTMLElement,
  config: NavigationMotionConfig = DEFAULT_NAVIGATION_CONFIG
): void {
  if (!config.enableMotion) return;

  anime({
    targets: element,
    backgroundColor: [
      'transparent',
      'rgba(33, 150, 243, 0.1)',
      'transparent'
    ],
    duration: 400,
    easing: 'easeInOutQuad'
  });
}
