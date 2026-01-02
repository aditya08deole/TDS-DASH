/**
 * Emotional State Container Component
 * 
 * Wraps content with psychological motion based on system health
 * Enforces calm-by-default behavior
 */

import React from 'react';
import { useEmotionalTransition, useSystemHealth } from '../../services/motion/usePsychologicalMotion';
import type { SystemHealth } from '../../services/motion/psychologicalMotion';
import '../../styles/psychologicalMotion.css';

interface EmotionalStateContainerProps {
  children: React.ReactNode;
  systemHealth: SystemHealth;
  className?: string;
}

/**
 * Emotional State Container
 * 
 * Automatically applies emotional gradient transitions
 * Maintains calm state when system is healthy
 * 
 * Usage:
 * ```tsx
 * <EmotionalStateContainer systemHealth={systemHealth}>
 *   <StatusIndicator />
 *   <IncidentList />
 * </EmotionalStateContainer>
 * ```
 */
export const EmotionalStateContainer: React.FC<EmotionalStateContainerProps> = ({
  children,
  systemHealth,
  className = ''
}) => {
  const containerRef = useEmotionalTransition(systemHealth);

  return (
    <div
      ref={containerRef}
      className={`emotional-state-container health-${systemHealth} ${className}`}
      data-psychological-motion
      data-health-state={systemHealth}
    >
      {children}
    </div>
  );
};

/**
 * System Health Badge
 * 
 * Visual indicator with emotional motion
 */
interface SystemHealthBadgeProps {
  systemHealth: SystemHealth;
  showLabel?: boolean;
  className?: string;
}

export const SystemHealthBadge: React.FC<SystemHealthBadgeProps> = ({
  systemHealth,
  showLabel = true,
  className = ''
}) => {
  const badgeRef = useEmotionalTransition(systemHealth);

  const healthLabels: Record<SystemHealth, string> = {
    normal: 'All Systems Normal',
    degraded: 'Degraded Performance',
    critical: 'Critical Alert',
    emergency: 'Emergency'
  };

  const healthIcons: Record<SystemHealth, string> = {
    normal: '✓',
    degraded: '⚠',
    critical: '⚠',
    emergency: '⚠'
  };

  return (
    <div
      ref={badgeRef}
      className={`system-health-badge health-${systemHealth} ${className}`}
      data-psychological-motion
      role="status"
      aria-live="polite"
    >
      <span className="health-icon" aria-hidden="true">
        {healthIcons[systemHealth]}
      </span>
      {showLabel && (
        <span className="health-label">
          {healthLabels[systemHealth]}
        </span>
      )}
    </div>
  );
};

export default EmotionalStateContainer;
