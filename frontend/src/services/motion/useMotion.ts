/**
 * React Hooks for Severity-Driven Motion
 * State-driven animation triggers
 */

import React, { useEffect, useRef, useCallback } from 'react';
import {
  SeverityLevel,
  MotionConfig,
  DEFAULT_MOTION_CONFIG,
  globalPulseManager,
  animateEscalation,
  animateDeescalation,
  animateResolution,
  animateAcknowledgment,
  animateNewIncident
} from './severityMotion';

/**
 * Hook for managing incident severity pulse
 */
export function useSeverityPulse(
  incidentId: string,
  severity: SeverityLevel,
  status: 'active' | 'acknowledged' | 'resolved',
  config: MotionConfig = DEFAULT_MOTION_CONFIG
) {
  const elementRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    
    // Register with pulse manager
    globalPulseManager.registerIncident(incidentId, element, severity, status);
    
    return () => {
      // Cleanup on unmount
      globalPulseManager.stopPulse(incidentId);
    };
  }, [incidentId, severity, status, config]);
  
  return elementRef;
}

/**
 * Hook for severity escalation/de-escalation animation
 */
export function useSeverityTransition(
  severity: SeverityLevel,
  config: MotionConfig = DEFAULT_MOTION_CONFIG
) {
  const elementRef = useRef<HTMLDivElement>(null);
  const previousSeverity = useRef<SeverityLevel>(severity);
  const isFirstRender = useRef(true);
  
  useEffect(() => {
    // Skip animation on first render
    if (isFirstRender.current) {
      isFirstRender.current = false;
      previousSeverity.current = severity;
      return;
    }
    
    const element = elementRef.current;
    if (!element) return;
    
    const prev = previousSeverity.current;
    const current = severity;
    
    // No change
    if (prev === current) return;
    
    // Determine if escalation or de-escalation
    const severityOrder = { minor: 1, major: 2, critical: 3, emergency: 4 };
    const isEscalation = severityOrder[current] > severityOrder[prev];
    
    if (isEscalation) {
      animateEscalation(element, prev, current, config);
    } else {
      animateDeescalation(element, prev, current, config);
    }
    
    previousSeverity.current = current;
  }, [severity, config]);
  
  return elementRef;
}

/**
 * Hook for resolution animation
 */
export function useResolutionAnimation(
  isResolved: boolean,
  onResolutionComplete?: () => void,
  config: MotionConfig = DEFAULT_MOTION_CONFIG
) {
  const elementRef = useRef<HTMLDivElement>(null);
  const previousResolved = useRef(isResolved);
  
  useEffect(() => {
    // Trigger animation when becomes resolved
    if (!previousResolved.current && isResolved) {
      const element = elementRef.current;
      if (element) {
        animateResolution(element, config).then(() => {
          onResolutionComplete?.();
        });
      }
    }
    
    previousResolved.current = isResolved;
  }, [isResolved, config, onResolutionComplete]);
  
  return elementRef;
}

/**
 * Hook for acknowledgment animation
 */
export function useAcknowledgmentAnimation(
  config: MotionConfig = DEFAULT_MOTION_CONFIG
) {
  const elementRef = useRef<HTMLDivElement>(null);
  
  const triggerAcknowledgment = useCallback(() => {
    const element = elementRef.current;
    if (element) {
      return animateAcknowledgment(element, config);
    }
    return Promise.resolve();
  }, [config]);
  
  return { elementRef, triggerAcknowledgment };
}

/**
 * Hook for new incident entrance animation
 */
export function useNewIncidentAnimation(
  severity: SeverityLevel,
  config: MotionConfig = DEFAULT_MOTION_CONFIG
) {
  const elementRef = useRef<HTMLDivElement>(null);
  const hasAnimated = useRef(false);
  
  useEffect(() => {
    // Only animate once on mount
    if (hasAnimated.current) return;
    
    const element = elementRef.current;
    if (element) {
      animateNewIncident(element, severity, config).then(() => {
        hasAnimated.current = true;
      });
    }
  }, [severity, config]);
  
  return elementRef;
}

/**
 * Hook for combined incident motion management
 */
export function useIncidentMotion(
  incidentId: string,
  severity: SeverityLevel,
  status: 'active' | 'acknowledged' | 'resolved',
  isNew: boolean = false,
  config: MotionConfig = DEFAULT_MOTION_CONFIG
) {
  const elementRef = useRef<HTMLDivElement>(null);
  const previousSeverity = useRef<SeverityLevel>(severity);
  const previousStatus = useRef(status);
  const isFirstRender = useRef(true);
  const hasEntryAnimated = useRef(false);
  
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    
    // Entry animation for new incidents
    if (isNew && !hasEntryAnimated.current) {
      animateNewIncident(element, severity, config).then(() => {
        hasEntryAnimated.current = true;
        // Start pulse if needed after entrance
        if (status === 'active') {
          globalPulseManager.registerIncident(incidentId, element, severity, status);
        }
      });
      isFirstRender.current = false;
      previousSeverity.current = severity;
      previousStatus.current = status;
      return;
    }
    
    // Skip other animations on first render
    if (isFirstRender.current) {
      isFirstRender.current = false;
      previousSeverity.current = severity;
      previousStatus.current = status;
      // Still register for pulse
      globalPulseManager.registerIncident(incidentId, element, severity, status);
      return;
    }
    
    // Handle status changes
    if (previousStatus.current !== status) {
      if (status === 'acknowledged') {
        animateAcknowledgment(element, config).then(() => {
          globalPulseManager.stopPulse(incidentId);
        });
      } else if (status === 'resolved') {
        globalPulseManager.stopPulse(incidentId);
        // Note: Don't auto-animate resolution here, let parent control when to remove
      } else if (status === 'active' && previousStatus.current === 'acknowledged') {
        // Re-activated, start pulse again
        globalPulseManager.registerIncident(incidentId, element, severity, status);
      }
      previousStatus.current = status;
    }
    
    // Handle severity changes
    if (previousSeverity.current !== severity && status === 'active') {
      const severityOrder = { minor: 1, major: 2, critical: 3, emergency: 4 };
      const isEscalation = severityOrder[severity] > severityOrder[previousSeverity.current];
      
      if (isEscalation) {
        animateEscalation(element, previousSeverity.current, severity, config).then(() => {
          // Update pulse after escalation
          globalPulseManager.registerIncident(incidentId, element, severity, status);
        });
      } else {
        animateDeescalation(element, previousSeverity.current, severity, config).then(() => {
          globalPulseManager.registerIncident(incidentId, element, severity, status);
        });
      }
      
      previousSeverity.current = severity;
    }
    
    // Always ensure pulse state is correct
    globalPulseManager.registerIncident(incidentId, element, severity, status);
    
    return () => {
      globalPulseManager.stopPulse(incidentId);
    };
  }, [incidentId, severity, status, isNew, config]);
  
  return elementRef;
}

/**
 * Hook to get reduced motion preference
 */
export function useReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = React.useState(() => 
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
