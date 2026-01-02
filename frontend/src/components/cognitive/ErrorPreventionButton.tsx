/**
 * Error Prevention Button Component
 * 
 * Wraps high-impact actions with confirmation cues
 * Motion forces deliberate action without fear
 */

import React from 'react';
import { useErrorPrevention } from '../../services/motion/useCognitiveMotion';
import '../../styles/cognitiveMotion.css';

interface ErrorPreventionButtonProps {
  /** Button label */
  children: React.ReactNode;
  
  /** Risk level of the action */
  actionType: 'low-risk' | 'medium-risk' | 'high-risk' | 'critical';
  
  /** Action to execute after confirmation */
  onConfirm: () => void | Promise<void>;
  
  /** IDs of affected elements (will be highlighted) */
  affectedIds?: string[];
  
  /** Additional CSS class */
  className?: string;
  
  /** Disabled state */
  disabled?: boolean;
  
  /** Button style variant */
  variant?: 'primary' | 'danger' | 'warning';
}

/**
 * Error Prevention Button
 * 
 * Usage:
 * ```tsx
 * <ErrorPreventionButton
 *   actionType="high-risk"
 *   onConfirm={() => acknowledgeIncident(incidentId)}
 *   affectedIds={['device-1', 'device-2']}
 *   variant="danger"
 * >
 *   Acknowledge Incident
 * </ErrorPreventionButton>
 * ```
 */
export const ErrorPreventionButton: React.FC<ErrorPreventionButtonProps> = ({
  children,
  actionType,
  onConfirm,
  affectedIds = [],
  className = '',
  disabled = false,
  variant = 'primary'
}) => {
  const { handleAction, isProcessing, buttonRef } = useErrorPrevention({
    actionType,
    onConfirm,
    affectedIds
  });

  const riskClass = `risk-${actionType}`;
  const variantClass = `variant-${variant}`;

  return (
    <button
      ref={buttonRef}
      className={`error-prevention-button ${riskClass} ${variantClass} ${className}`}
      onClick={handleAction}
      disabled={disabled || isProcessing}
      data-cognitive-motion
      aria-busy={isProcessing}
    >
      {isProcessing ? (
        <span className="processing-indicator">
          <span className="spinner" aria-hidden="true" />
          <span>Processing...</span>
        </span>
      ) : (
        <>
          {actionType === 'critical' && (
            <span className="risk-icon" aria-hidden="true">⚠</span>
          )}
          <span className="button-label">{children}</span>
        </>
      )}
    </button>
  );
};

/**
 * Affected Element Wrapper
 * 
 * Marks elements that can be highlighted during error prevention
 */
interface AffectedElementProps {
  affectId: string;
  children: React.ReactNode;
  className?: string;
}

export const AffectedElement: React.FC<AffectedElementProps> = ({
  affectId,
  children,
  className = ''
}) => {
  return (
    <div
      data-affect-id={affectId}
      className={`affected-element ${className}`}
      data-cognitive-motion
    >
      {children}
    </div>
  );
};

/**
 * Confirmation Dialog with Motion
 * 
 * For critical actions requiring explicit confirmation
 */
interface ConfirmationDialogProps {
  isOpen: boolean;
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  actionType: 'high-risk' | 'critical';
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  affectedIds?: string[];
}

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  actionType,
  onConfirm,
  onCancel,
  affectedIds = []
}) => {
  if (!isOpen) return null;

  return (
    <div className="confirmation-dialog-overlay" data-cognitive-motion>
      <div className="confirmation-dialog" role="alertdialog" aria-labelledby="dialog-title">
        <h2 id="dialog-title" className="dialog-title">
          {title}
        </h2>
        
        <div className="dialog-message">
          {message}
        </div>

        {affectedIds.length > 0 && (
          <div className="affected-count">
            <span className="count-label">Affected items:</span>
            <span className="count-value">{affectedIds.length}</span>
          </div>
        )}

        <div className="dialog-actions">
          <button
            className="dialog-cancel"
            onClick={onCancel}
            autoFocus
          >
            {cancelLabel}
          </button>
          
          <ErrorPreventionButton
            actionType={actionType}
            onConfirm={async () => {
              await onConfirm();
              onCancel(); // Close dialog after confirmation
            }}
            affectedIds={affectedIds}
            variant="danger"
          >
            {confirmLabel}
          </ErrorPreventionButton>
        </div>
      </div>
    </div>
  );
};

export default ErrorPreventionButton;
