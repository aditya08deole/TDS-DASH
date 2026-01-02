/**
 * React Hooks for Navigation Motion
 */

import { useEffect, useRef, useCallback, useState } from 'react';
import {
  NavigationMotionConfig,
  DEFAULT_NAVIGATION_CONFIG,
  animateProgressiveEntry,
  animateEntry,
  animateExit,
  setFocusMode,
  ProgressiveEntryConfig
} from './navigationMotion';

/**
 * Hook for progressive page entry
 */
export function useProgressiveEntry(
  entryConfig: ProgressiveEntryConfig,
  config: NavigationMotionConfig = DEFAULT_NAVIGATION_CONFIG
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hasEntered = useRef(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || hasEntered.current) return;

    hasEntered.current = true;
    animateProgressiveEntry(container, entryConfig, config);
  }, [entryConfig, config]);

  return containerRef;
}

/**
 * Hook for view transitions
 */
export function useViewTransition(
  isEntering: boolean,
  direction: 'up' | 'down' | 'left' | 'right' = 'down',
  config: NavigationMotionConfig = DEFAULT_NAVIGATION_CONFIG
) {
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    if (isEntering) {
      animateEntry(element, direction, config);
    } else {
      animateExit(element, direction === 'down' ? 'up' : 'down', config);
    }
  }, [isEntering, direction, config]);

  return elementRef;
}

/**
 * Hook for focus management
 */
export function useFocusManagement(
  config: NavigationMotionConfig = DEFAULT_NAVIGATION_CONFIG
) {
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const elementsRef = useRef<Map<string, HTMLElement>>(new Map());

  const registerElement = useCallback((id: string, element: HTMLElement | null) => {
    if (element) {
      elementsRef.current.set(id, element);
    } else {
      elementsRef.current.delete(id);
    }
  }, []);

  const setFocus = useCallback((id: string | null) => {
    setFocusedId(id);

    if (id && elementsRef.current.has(id)) {
      const focusedElement = elementsRef.current.get(id)!;
      const allElements = Array.from(elementsRef.current.values());
      setFocusMode(focusedElement, allElements, true, config);
    } else {
      const allElements = Array.from(elementsRef.current.values());
      if (allElements.length > 0) {
        setFocusMode(allElements[0], allElements, false, config);
      }
    }
  }, [config]);

  const clearFocus = useCallback(() => {
    setFocus(null);
  }, [setFocus]);

  return {
    focusedId,
    registerElement,
    setFocus,
    clearFocus
  };
}

/**
 * Hook for dropdown animation
 */
export function useDropdownAnimation(
  isOpen: boolean,
  config: NavigationMotionConfig = DEFAULT_NAVIGATION_CONFIG
) {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const previousOpen = useRef(isOpen);

  useEffect(() => {
    const dropdown = dropdownRef.current;
    if (!dropdown || previousOpen.current === isOpen) return;

    previousOpen.current = isOpen;

    // Import dynamically to avoid circular dependency
    import('./navigationMotion').then(({ animateDropdown }) => {
      animateDropdown(dropdown, isOpen, config);
    });
  }, [isOpen, config]);

  return dropdownRef;
}

/**
 * Hook to detect reduced motion preference
 */
export function useReducedMotionPreference(): boolean {
  const [prefersReduced, setPrefersReduced] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const handleChange = (e: MediaQueryListEvent) => {
      setPrefersReduced(e.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return prefersReduced;
}

/**
 * Hook for navigation history tracking
 */
export function useNavigationHistory() {
  const [history, setHistory] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);

  const push = useCallback((path: string) => {
    setHistory(prev => [...prev.slice(0, currentIndex + 1), path]);
    setCurrentIndex(prev => prev + 1);
  }, [currentIndex]);

  const back = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      return history[currentIndex - 1];
    }
    return null;
  }, [currentIndex, history]);

  const forward = useCallback(() => {
    if (currentIndex < history.length - 1) {
      setCurrentIndex(prev => prev + 1);
      return history[currentIndex + 1];
    }
    return null;
  }, [currentIndex, history]);

  const canGoBack = currentIndex > 0;
  const canGoForward = currentIndex < history.length - 1;

  return {
    history,
    currentPath: history[currentIndex],
    push,
    back,
    forward,
    canGoBack,
    canGoForward
  };
}
