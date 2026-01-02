/**
 * Resolution Animation Component
 * 
 * Reassurance motion for incident resolution
 * Provides emotional closure and reinforces trust
 */

import React from 'react';
import { useResolutionAnimation, useIncidentLifecycle } from '../../services/motion/usePsychologicalMotion';
import '../../styles/psychologicalMotion.css';

interface ResolutionAnimationProps {
  children: React.ReactNode;
  onResolutionComplete?: () => void;
  className?: string;
}

/**
 * Resolution Animation Wrapper
 * 
 * Triggers reassurance motion when content resolves
 * Calm withdrawal of emphasis with emotional closure
 * 
 * Usage:
 * ```tsx
 * const { triggerResolution } = useResolutionControl();
 * 
 * <ResolutionAnimation onResolutionComplete={() => removeIncident()}>
 *   <IncidentCard incident={incident} />
 * </ResolutionAnimation>
 * ```
 */
export const ResolutionAnimation: React.FC<ResolutionAnimationProps> = ({
  children,
  onResolutionComplete,
  className = ''
}) => {
  const { elementRef, resolutionState } = useResolutionAnimation();

  React.useEffect(() => {
    if (resolutionState === 'resolved' && onResolutionComplete) {
      onResolutionComplete();
    }
  }, [resolutionState, onResolutionComplete]);

  return (
    <div
      ref={elementRef}
      className={`resolution-animation state-${resolutionState} ${className}`}
      data-psychological-motion
      data-resolution-state={resolutionState}
    >
      {children}
    </div>
  );
};

/**
 * Incident Lifecycle Card
 * 
 * Complete incident card with acknowledge/resolve workflow
 */
interface IncidentLifecycleCardProps {
  incident: {
    id: string;
    title: string;
    severity: string;
    location: string;
    timestamp: string;
    description?: string;
  };
  onAcknowledge?: (id: string) => void;
  onResolve?: (id: string) => void;
  className?: string;
}

export const IncidentLifecycleCard: React.FC<IncidentLifecycleCardProps> = ({
  incident,
  onAcknowledge,
  onResolve,
  className = ''
}) => {
  const {
    incidentRef,
    acknowledge,
    resolve,
    state,
    isActive,
    isAcknowledged,
    isResolving,
    isResolved
  } = useIncidentLifecycle(incident.id);

  const handleAcknowledge = () => {
    acknowledge();
    onAcknowledge?.(incident.id);
  };

  const handleResolve = () => {
    resolve();
    onResolve?.(incident.id);
  };

  return (
    <div
      ref={incidentRef}
      className={`incident-lifecycle-card lifecycle-${state} ${className}`}
      data-psychological-motion
      data-incident-state={state}
    >
      {/* Incident Header */}
      <div className="incident-header">
        <div className="incident-title-section">
          <h3 className="incident-title">{incident.title}</h3>
          <span className="incident-id">#{incident.id}</span>
        </div>
        <span className={`severity-badge severity-${incident.severity.toLowerCase()}`}>
          {incident.severity}
        </span>
      </div>

      {/* Incident Details */}
      <div className="incident-details">
        <div className="detail-row">
          <span className="detail-label">Location:</span>
          <span className="detail-value">{incident.location}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Time:</span>
          <span className="detail-value">{incident.timestamp}</span>
        </div>
        {incident.description && (
          <div className="incident-description">
            {incident.description}
          </div>
        )}
      </div>

      {/* Lifecycle State Indicator */}
      <div className="lifecycle-state">
        {isActive && <span className="state-label">Active - Requires Response</span>}
        {isAcknowledged && <span className="state-label">Acknowledged</span>}
        {isResolving && <span className="state-label">Resolving...</span>}
        {isResolved && <span className="state-label state-success">✓ Resolved</span>}
      </div>

      {/* Actions */}
      {!isResolved && (
        <div className="incident-actions">
          {isActive && (
            <button
              onClick={handleAcknowledge}
              className="action-button acknowledge-button"
              disabled={isResolving}
            >
              Acknowledge
            </button>
          )}
          <button
            onClick={handleResolve}
            className="action-button resolve-button"
            disabled={isResolving}
          >
            {isResolving ? 'Resolving...' : 'Resolve'}
          </button>
        </div>
      )}
    </div>
  );
};

/**
 * Resolution Confirmation Toast
 * 
 * Brief reassurance message after resolution
 */
interface ResolutionToastProps {
  message: string;
  visible: boolean;
  onDismiss?: () => void;
}

export const ResolutionToast: React.FC<ResolutionToastProps> = ({
  message,
  visible,
  onDismiss
}) => {
  const { elementRef } = useResolutionAnimation();

  React.useEffect(() => {
    if (visible && onDismiss) {
      const timer = setTimeout(() => {
        onDismiss();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [visible, onDismiss]);

  if (!visible) return null;

  return (
    <div
      ref={elementRef}
      className="resolution-toast"
      data-psychological-motion
      role="status"
      aria-live="polite"
    >
      <span className="toast-icon">✓</span>
      <span className="toast-message">{message}</span>
    </div>
  );
};

export default ResolutionAnimation;
