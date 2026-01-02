/**
 * Urgency Indicator Component
 * 
 * Urgency-on-demand emphasis for elements requiring attention
 * Restrained, slow, controlled motion
 */

import React from 'react';
import { useUrgencyEmphasis } from '../../services/motion/usePsychologicalMotion';
import type { SystemHealth } from '../../services/motion/psychologicalMotion';
import '../../styles/psychologicalMotion.css';

interface UrgencyIndicatorProps {
  children: React.ReactNode;
  systemHealth: SystemHealth;
  shouldEmphasize: boolean;
  urgencyLevel?: 'low' | 'medium' | 'high';
  className?: string;
}

/**
 * Urgency Indicator
 * 
 * Selectively enables motion ONLY when attention required
 * "If it moves, it matters"
 * 
 * Usage:
 * ```tsx
 * <UrgencyIndicator
 *   systemHealth={systemHealth}
 *   shouldEmphasize={incident.unacknowledged}
 *   urgencyLevel="high"
 * >
 *   <IncidentCard incident={incident} />
 * </UrgencyIndicator>
 * ```
 */
export const UrgencyIndicator: React.FC<UrgencyIndicatorProps> = ({
  children,
  systemHealth,
  shouldEmphasize,
  urgencyLevel = 'medium',
  className = ''
}) => {
  const { elementRef, isEmphasized } = useUrgencyEmphasis({
    systemHealth,
    shouldEmphasize
  });

  return (
    <div
      ref={elementRef}
      className={`urgency-indicator urgency-${urgencyLevel} ${isEmphasized ? 'emphasized' : ''} ${className}`}
      data-psychological-motion
      data-urgency-level={urgencyLevel}
      aria-live={isEmphasized ? 'assertive' : 'off'}
    >
      {children}
    </div>
  );
};

/**
 * Attention Badge
 * 
 * Small visual indicator for items requiring attention
 */
interface AttentionBadgeProps {
  count: number;
  systemHealth: SystemHealth;
  label?: string;
  className?: string;
}

export const AttentionBadge: React.FC<AttentionBadgeProps> = ({
  count,
  systemHealth,
  label = 'Requires Attention',
  className = ''
}) => {
  const { elementRef, isEmphasized } = useUrgencyEmphasis({
    systemHealth,
    shouldEmphasize: count > 0
  });

  if (count === 0) return null;

  return (
    <div
      ref={elementRef}
      className={`attention-badge ${className}`}
      data-psychological-motion
      role="status"
      aria-label={`${count} ${label}`}
    >
      <span className="badge-count">{count}</span>
      <span className="badge-label">{label}</span>
    </div>
  );
};

/**
 * Controlled Breathing Banner
 * 
 * Slow rhythmic emphasis for sustained conditions
 */
interface BreathingBannerProps {
  message: React.ReactNode;
  intensity: 'calm' | 'alert' | 'serious' | 'urgent';
  enabled: boolean;
  className?: string;
}

export const BreathingBanner: React.FC<BreathingBannerProps> = ({
  message,
  intensity,
  enabled,
  className = ''
}) => {
  const { useControlledBreathing } = require('../../services/motion/usePsychologicalMotion');
  const bannerRef = useControlledBreathing({ intensity, enabled });

  if (!enabled) return null;

  return (
    <div
      ref={bannerRef}
      className={`breathing-banner intensity-${intensity} ${className}`}
      data-psychological-motion
      role="alert"
      aria-live="polite"
    >
      {message}
    </div>
  );
};

export default UrgencyIndicator;
