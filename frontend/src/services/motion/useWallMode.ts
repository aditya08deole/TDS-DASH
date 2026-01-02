/**
 * React Hooks for Wall Mode
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import {
  WallModeConfig,
  DEFAULT_WALL_MODE_CONFIG,
  SystemHealth,
  enterWallMode,
  exitWallMode,
  startStatusBreathing,
  stopStatusBreathing,
  IncidentRotationManager,
  animateMetricUpdate
} from './wallModeMotion';

/**
 * Hook for wall mode state management
 */
export function useWallMode(
  config: WallModeConfig = DEFAULT_WALL_MODE_CONFIG
) {
  const [isWallMode, setIsWallMode] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isTransitioning = useRef(false);

  const enable = useCallback(async () => {
    if (isTransitioning.current || isWallMode) return;
    
    isTransitioning.current = true;
    const container = containerRef.current;
    
    if (container) {
      await enterWallMode(container, config);
    }
    
    setIsWallMode(true);
    isTransitioning.current = false;
  }, [isWallMode, config]);

  const disable = useCallback(async () => {
    if (isTransitioning.current || !isWallMode) return;
    
    isTransitioning.current = true;
    const container = containerRef.current;
    
    if (container) {
      await exitWallMode(container, config);
    }
    
    setIsWallMode(false);
    isTransitioning.current = false;
  }, [isWallMode, config]);

  const toggle = useCallback(() => {
    if (isWallMode) {
      disable();
    } else {
      enable();
    }
  }, [isWallMode, enable, disable]);

  return {
    isWallMode,
    containerRef,
    enable,
    disable,
    toggle
  };
}

/**
 * Hook for status breathing animation
 */
export function useStatusBreathing(
  health: SystemHealth,
  config: WallModeConfig = DEFAULT_WALL_MODE_CONFIG
) {
  const elementRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<anime.AnimeInstance | null>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    // Stop existing animation
    if (animationRef.current) {
      stopStatusBreathing(animationRef.current);
      animationRef.current = null;
    }

    // Start breathing if not normal
    if (health !== 'normal') {
      animationRef.current = startStatusBreathing(element, health, config);
    }

    return () => {
      if (animationRef.current) {
        stopStatusBreathing(animationRef.current);
        animationRef.current = null;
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
  config: WallModeConfig = DEFAULT_WALL_MODE_CONFIG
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

    return () => {
      if (managerRef.current) {
        managerRef.current.destroy();
        managerRef.current = null;
      }
    };
  }, [incidents, config]);
}

/**
 * Hook for animated metric updates
 */
export function useAnimatedMetric(
  value: number,
  config: WallModeConfig = DEFAULT_WALL_MODE_CONFIG
) {
  const elementRef = useRef<HTMLSpanElement>(null);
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
 * Hook for wall mode auto-detection
 * Automatically enable wall mode based on screen size or URL param
 */
export function useWallModeAutoDetect() {
  const [shouldEnableWallMode, setShouldEnableWallMode] = useState(false);

  useEffect(() => {
    // Check URL parameter
    const params = new URLSearchParams(window.location.search);
    if (params.get('wallMode') === 'true') {
      setShouldEnableWallMode(true);
      return;
    }

    // Check screen size (consider large screens as potential wall displays)
    const checkScreenSize = () => {
      const isLargeScreen = window.innerWidth >= 1920 && window.innerHeight >= 1080;
      setShouldEnableWallMode(isLargeScreen);
    };

    checkScreenSize();
    window.addEventListener('resize', checkScreenSize);
    
    return () => window.removeEventListener('resize', checkScreenSize);
  }, []);

  return shouldEnableWallMode;
}

/**
 * Hook for fatigue management
 * Tracks time in wall mode and suggests breaks
 */
export function useFatigueManagement(isActive: boolean) {
  const [displayDuration, setDisplayDuration] = useState(0);
  const [shouldReduceMotion, setShouldReduceMotion] = useState(false);

  useEffect(() => {
    if (!isActive) {
      setDisplayDuration(0);
      setShouldReduceMotion(false);
      return;
    }

    const startTime = Date.now();
    const interval = setInterval(() => {
      const duration = Math.floor((Date.now() - startTime) / 1000);
      setDisplayDuration(duration);

      // Reduce motion after 1 hour
      if (duration > 3600) {
        setShouldReduceMotion(true);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive]);

  return {
    displayDuration,
    shouldReduceMotion,
    displayDurationFormatted: formatDuration(displayDuration)
  };
}

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${minutes}m`;
}
