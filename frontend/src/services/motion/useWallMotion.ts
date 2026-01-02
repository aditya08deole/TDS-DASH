/**
 * React Hooks for Wall Mode Motion
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  WallMotionConfig,
  DEFAULT_WALL_CONFIG,
  SystemHealth,
  enterWallMode,
  exitWallMode,
  startHealthStatusEmphasis,
  stopHealthStatusEmphasis,
  IncidentRotationManager,
  animateMetricUpdate
} from './wallMotion';

/**
 * Hook for wall mode toggle
 */
export function useWallMode(
  initialState: boolean = false,
  config: WallMotionConfig = DEFAULT_WALL_CONFIG
) {
  const [isWallMode, setIsWallMode] = useState(initialState);
  const containerRef = useRef<HTMLDivElement>(null);

  const enterMode = useCallback(() => {
    if (containerRef.current && !isWallMode) {
      enterWallMode(containerRef.current, config).then(() => {
        setIsWallMode(true);
      });
    }
  }, [isWallMode, config]);

  const exitMode = useCallback(() => {
    if (containerRef.current && isWallMode) {
      exitWallMode(containerRef.current, config).then(() => {
        setIsWallMode(false);
      });
    }
  }, [isWallMode, config]);

  const toggleMode = useCallback(() => {
    if (isWallMode) {
      exitMode();
    } else {
      enterMode();
    }
  }, [isWallMode, enterMode, exitMode]);

  return { isWallMode, containerRef, enterMode, exitMode, toggleMode };
}

/**
 * Hook for health status emphasis
 */
export function useHealthStatusEmphasis(
  health: SystemHealth,
  config: WallMotionConfig = DEFAULT_WALL_CONFIG
) {
  const elementRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<anime.AnimeInstance | null>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    // Stop previous animation
    if (animationRef.current) {
      stopHealthStatusEmphasis(element);
      animationRef.current = null;
    }

    // Start new animation if needed
    if (health !== 'normal') {
      animationRef.current = startHealthStatusEmphasis(element, health, config);
    }

    return () => {
      if (element) {
        stopHealthStatusEmphasis(element);
      }
    };
  }, [health, config]);

  return elementRef;
}

/**
 * Hook for incident rotation
 */
export function useIncidentRotation(
  incidents: Array<{ id: string; element: HTMLElement | null }>,
  autoRotate: boolean = true,
  config: WallMotionConfig = DEFAULT_WALL_CONFIG
) {
  const managerRef = useRef<IncidentRotationManager | null>(null);

  useEffect(() => {
    // Filter out null elements
    const validIncidents = incidents
      .filter(inc => inc.element !== null)
      .map(inc => ({ id: inc.id, element: inc.element! }));

    if (validIncidents.length === 0) return;

    // Create manager if needed
    if (!managerRef.current) {
      managerRef.current = new IncidentRotationManager(config);
    }

    // Register incidents
    managerRef.current.registerIncidents(validIncidents);

    // Start rotation if enabled and multiple incidents
    if (autoRotate && validIncidents.length > 1) {
      managerRef.current.startRotation();
    } else {
      managerRef.current.stopRotation();
    }

    return () => {
      if (managerRef.current) {
        managerRef.current.cleanup();
      }
    };
  }, [incidents, autoRotate, config]);

  return managerRef;
}

/**
 * Hook for animated metrics
 */
export function useAnimatedMetric(
  value: number,
  config: WallMotionConfig = DEFAULT_WALL_CONFIG
) {
  const elementRef = useRef<HTMLDivElement>(null);
  const previousValue = useRef(value);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    if (previousValue.current !== value) {
      animateMetricUpdate(element, previousValue.current, value, config);
      previousValue.current = value;
    }
  }, [value, config]);

  return elementRef;
}

/**
 * Hook for auto-enter wall mode after timeout
 */
export function useAutoWallMode(
  timeoutMinutes: number = 5,
  config: WallMotionConfig = DEFAULT_WALL_CONFIG
) {
  const { isWallMode, containerRef, enterMode, exitMode } = useWallMode(false, config);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const resetTimeout = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      if (!isWallMode) {
        enterMode();
      }
    }, timeoutMinutes * 60 * 1000);
  }, [timeoutMinutes, isWallMode, enterMode]);

  const handleUserActivity = useCallback(() => {
    if (isWallMode) {
      exitMode();
    }
    resetTimeout();
  }, [isWallMode, exitMode, resetTimeout]);

  useEffect(() => {
    // Start timeout
    resetTimeout();

    // Listen for user activity
    const events = ['mousedown', 'keydown', 'touchstart', 'wheel'];
    events.forEach(event => {
      window.addEventListener(event, handleUserActivity);
    });

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      events.forEach(event => {
        window.removeEventListener(event, handleUserActivity);
      });
    };
  }, [resetTimeout, handleUserActivity]);

  return { isWallMode, containerRef, exitMode: handleUserActivity };
}
