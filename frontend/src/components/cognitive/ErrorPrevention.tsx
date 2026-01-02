/**
 * Error Prevention and Confirmation System
 * 
 * Prevents destructive or high-impact actions through:
 * - Mandatory confirmation delays
 * - Consequence visualization
 * - Clear labeling of irreversible actions
 * - Context-aware control disabling
 * 
 * Principle: Make mistakes impossible, not just difficult
 */

import React, { useState, useEffect } from 'react';
import { ColorGrammar, ButtonGrammar, TypographyGrammar, SpacingGrammar } from '../utils/visualGrammar';
import { useCognitiveLoad } from '../utils/cognitiveLoad';

/**
 * Action Impact Level
 */
export type ActionImpact = 
  | 'reversible'      // Can be undone easily
  | 'significant'     // Important but reversible
  | 'irreversible'    // Cannot be undone
  | 'destructive';    // Data loss or safety impact

/**
 * Action Confirmation Props
 */
export interface ActionConfirmationProps {
  actionLabel: string;
  impact: ActionImpact;
  consequences: string[];
  affectedItems?: {
    count: number;
    type: string;
    examples?: string[];
  };
  onConfirm: () => void;
  onCancel: () => void;
  requireTypedConfirmation?: boolean;
  confirmationPhrase?: string;
}

/**
 * Confirmation Dialog with Delay
 * Forces operator to read consequences before acting
 */
export function ActionConfirmation({
  actionLabel,
  impact,
  consequences,
  affectedItems,
  onConfirm,
  onCancel,
  requireTypedConfirmation = false,
  confirmationPhrase = 'CONFIRM'
}: ActionConfirmationProps) {
  const [countdown, setCountdown] = useState(getDelayForImpact(impact));
  const [typedText, setTypedText] = useState('');
  const { confirmationDelayMs } = useCognitiveLoad();
  
  const canConfirm = countdown === 0 && 
    (!requireTypedConfirmation || typedText.toUpperCase() === confirmationPhrase);
  
  // Countdown timer
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);
  
  const impactColor = {
    reversible: ColorGrammar.neutral.text,
    significant: ColorGrammar.severity.medium,
    irreversible: ColorGrammar.severity.high,
    destructive: ColorGrammar.severity.critical
  }[impact];
  
  const impactIcon = {
    reversible: '↩️',
    significant: '⚠️',
    irreversible: '🚫',
    destructive: '💀'
  }[impact];
  
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.7)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1050,
      padding: SpacingGrammar.critical.padding
    }}>
      <div style={{
        background: ColorGrammar.neutral.background,
        border: `2px solid ${impactColor}`,
        borderRadius: '8px',
        padding: SpacingGrammar.critical.padding,
        maxWidth: '600px',
        width: '100%'
      }}>
        {/* Header */}
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: SpacingGrammar.normal.gap,
          marginBottom: SpacingGrammar.critical.margin
        }}>
          <span style={{ fontSize: '2rem' }}>{impactIcon}</span>
          <div>
            <h2 style={{
              fontSize: TypographyGrammar.hierarchy.primary.size,
              fontWeight: TypographyGrammar.hierarchy.primary.weight,
              color: impactColor,
              margin: 0
            }}>
              Confirm Action
            </h2>
            <p style={{
              fontSize: TypographyGrammar.hierarchy.body.size,
              color: ColorGrammar.neutral.textSecondary,
              margin: 0
            }}>
              {actionLabel}
            </p>
          </div>
        </div>
        
        {/* Impact warning */}
        <div style={{
          background: `${impactColor}20`,
          border: `1px solid ${impactColor}`,
          borderRadius: '6px',
          padding: SpacingGrammar.normal.padding,
          marginBottom: SpacingGrammar.normal.margin
        }}>
          <div style={{
            fontSize: TypographyGrammar.hierarchy.secondary.size,
            fontWeight: TypographyGrammar.hierarchy.secondary.weight,
            color: impactColor,
            marginBottom: SpacingGrammar.normal.gap
          }}>
            {impact === 'destructive' && '⚠️ DESTRUCTIVE ACTION - DATA LOSS'}
            {impact === 'irreversible' && '⚠️ IRREVERSIBLE ACTION'}
            {impact === 'significant' && 'ℹ️ SIGNIFICANT IMPACT'}
            {impact === 'reversible' && 'ℹ️ REVERSIBLE ACTION'}
          </div>
          
          {/* Affected items */}
          {affectedItems && (
            <div style={{
              fontSize: TypographyGrammar.hierarchy.body.size,
              color: ColorGrammar.neutral.text,
              marginBottom: SpacingGrammar.normal.gap
            }}>
              This will affect <strong>{affectedItems.count} {affectedItems.type}</strong>
              {affectedItems.examples && affectedItems.examples.length > 0 && (
                <div style={{
                  marginTop: SpacingGrammar.normal.gap,
                  fontSize: TypographyGrammar.hierarchy.caption.size,
                  color: ColorGrammar.neutral.textSecondary
                }}>
                  Examples: {affectedItems.examples.slice(0, 3).join(', ')}
                  {affectedItems.examples.length > 3 && ` and ${affectedItems.examples.length - 3} more...`}
                </div>
              )}
            </div>
          )}
        </div>
        
        {/* Consequences */}
        <div style={{
          marginBottom: SpacingGrammar.critical.margin
        }}>
          <div style={{
            fontSize: TypographyGrammar.hierarchy.secondary.size,
            fontWeight: TypographyGrammar.hierarchy.secondary.weight,
            color: ColorGrammar.neutral.text,
            marginBottom: SpacingGrammar.normal.gap
          }}>
            Consequences:
          </div>
          <ul style={{
            margin: 0,
            paddingLeft: '1.5rem',
            listStyle: 'disc'
          }}>
            {consequences.map((consequence, index) => (
              <li key={index} style={{
                fontSize: TypographyGrammar.hierarchy.body.size,
                color: ColorGrammar.neutral.text,
                marginBottom: SpacingGrammar.normal.gap
              }}>
                {consequence}
              </li>
            ))}
          </ul>
        </div>
        
        {/* Typed confirmation (for destructive actions) */}
        {requireTypedConfirmation && (
          <div style={{ marginBottom: SpacingGrammar.critical.margin }}>
            <label style={{
              display: 'block',
              fontSize: TypographyGrammar.hierarchy.body.size,
              color: ColorGrammar.neutral.text,
              marginBottom: SpacingGrammar.normal.gap
            }}>
              Type <strong>{confirmationPhrase}</strong> to confirm:
            </label>
            <input
              type="text"
              value={typedText}
              onChange={(e) => setTypedText(e.target.value)}
              placeholder={confirmationPhrase}
              autoFocus
              style={{
                width: '100%',
                padding: SpacingGrammar.normal.padding,
                fontSize: TypographyGrammar.hierarchy.body.size,
                fontFamily: TypographyGrammar.numeric.fontFamily,
                background: ColorGrammar.neutral.surface,
                border: `1px solid ${ColorGrammar.neutral.border}`,
                borderRadius: '4px',
                color: ColorGrammar.neutral.text
              }}
            />
          </div>
        )}
        
        {/* Countdown */}
        {countdown > 0 && (
          <div style={{
            textAlign: 'center',
            fontSize: TypographyGrammar.hierarchy.primary.size,
            fontWeight: TypographyGrammar.hierarchy.primary.weight,
            color: ColorGrammar.neutral.text,
            marginBottom: SpacingGrammar.normal.margin,
            fontFamily: TypographyGrammar.numeric.fontFamily
          }}>
            Please wait {countdown} second{countdown !== 1 ? 's' : ''}...
          </div>
        )}
        
        {/* Action buttons */}
        <div style={{ 
          display: 'flex', 
          gap: SpacingGrammar.normal.gap,
          justifyContent: 'flex-end'
        }}>
          <button
            onClick={onCancel}
            style={{
              ...ButtonGrammar.secondary,
              background: ButtonGrammar.secondary.background,
              border: ButtonGrammar.secondary.border,
              color: ButtonGrammar.secondary.color,
              padding: '12px 24px',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: TypographyGrammar.hierarchy.body.size,
              fontWeight: TypographyGrammar.hierarchy.body.weight
            }}
          >
            Cancel
          </button>
          
          <button
            onClick={onConfirm}
            disabled={!canConfirm}
            style={{
              background: canConfirm 
                ? (impact === 'destructive' || impact === 'irreversible' ? ButtonGrammar.destructive.background : ButtonGrammar.highImpact.background)
                : ColorGrammar.neutral.disabled,
              color: '#ffffff',
              border: 'none',
              padding: '12px 24px',
              borderRadius: '6px',
              cursor: canConfirm ? 'pointer' : 'not-allowed',
              fontSize: TypographyGrammar.hierarchy.body.size,
              fontWeight: TypographyGrammar.hierarchy.secondary.weight,
              opacity: canConfirm ? 1 : 0.5
            }}
          >
            {impact === 'destructive' ? '💀 ' : impact === 'irreversible' ? '🚫 ' : ''}
            {actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Get delay based on impact level
 */
function getDelayForImpact(impact: ActionImpact): number {
  switch (impact) {
    case 'destructive': return 5;  // 5 seconds for destructive
    case 'irreversible': return 3; // 3 seconds for irreversible
    case 'significant': return 2;  // 2 seconds for significant
    case 'reversible': return 0;   // No delay for reversible
  }
}

/**
 * Guarded Button Component
 * Button with built-in confirmation for high-impact actions
 */
export interface GuardedButtonProps {
  label: string;
  impact: ActionImpact;
  consequences: string[];
  affectedItems?: {
    count: number;
    type: string;
    examples?: string[];
  };
  onClick: () => void;
  disabled?: boolean;
  icon?: string;
  requireTypedConfirmation?: boolean;
  confirmationPhrase?: string;
}

export function GuardedButton({
  label,
  impact,
  consequences,
  affectedItems,
  onClick,
  disabled = false,
  icon,
  requireTypedConfirmation = false,
  confirmationPhrase = 'CONFIRM'
}: GuardedButtonProps) {
  const [showConfirmation, setShowConfirmation] = useState(false);
  
  const handleClick = () => {
    if (impact === 'reversible') {
      // No confirmation needed for reversible actions
      onClick();
    } else {
      // Show confirmation dialog
      setShowConfirmation(true);
    }
  };
  
  const handleConfirm = () => {
    setShowConfirmation(false);
    onClick();
  };
  
  const handleCancel = () => {
    setShowConfirmation(false);
  };
  
  const buttonStyle = impact === 'destructive' || impact === 'irreversible'
    ? ButtonGrammar.destructive
    : impact === 'significant'
    ? ButtonGrammar.highImpact
    : ButtonGrammar.primary;
  
  return (
    <>
      <button
        onClick={handleClick}
        disabled={disabled}
        style={{
          background: disabled ? ColorGrammar.neutral.disabled : buttonStyle.background,
          color: buttonStyle.color,
          border: buttonStyle.border,
          padding: '10px 20px',
          borderRadius: '6px',
          cursor: disabled ? 'not-allowed' : 'pointer',
          fontSize: TypographyGrammar.hierarchy.body.size,
          fontWeight: buttonStyle.fontWeight,
          display: 'flex',
          alignItems: 'center',
          gap: SpacingGrammar.normal.gap,
          minHeight: '44px'  // Accessible touch target
        }}
      >
        {icon && <span>{icon}</span>}
        {impact === 'destructive' && '💀 '}
        {impact === 'irreversible' && '🚫 '}
        {label}
      </button>
      
      {showConfirmation && (
        <ActionConfirmation
          actionLabel={label}
          impact={impact}
          consequences={consequences}
          affectedItems={affectedItems}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
          requireTypedConfirmation={requireTypedConfirmation}
          confirmationPhrase={confirmationPhrase}
        />
      )}
    </>
  );
}

/**
 * Contextual Control Disabling
 * Disables irrelevant controls during specific modes to prevent mistakes
 */
export interface ContextualControlsProps {
  children: React.ReactNode;
  disabledDuringIncident?: boolean;
  disabledWhenFatigued?: boolean;
  requiredPermission?: string;
  enabledInModes?: string[];
}

export function ContextualControls({
  children,
  disabledDuringIncident = false,
  disabledWhenFatigued = false,
  requiredPermission,
  enabledInModes
}: ContextualControlsProps) {
  const { isIncidentActive, isFatigued } = useCognitiveLoad();
  
  // Determine if controls should be disabled
  const shouldDisable = 
    (disabledDuringIncident && isIncidentActive) ||
    (disabledWhenFatigued && isFatigued);
  
  if (shouldDisable) {
    return (
      <div style={{
        opacity: 0.4,
        pointerEvents: 'none',
        userSelect: 'none',
        position: 'relative'
      }}>
        {children}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          background: ColorGrammar.neutral.background,
          border: `1px solid ${ColorGrammar.neutral.border}`,
          borderRadius: '6px',
          padding: SpacingGrammar.normal.padding,
          fontSize: TypographyGrammar.hierarchy.caption.size,
          color: ColorGrammar.neutral.textSecondary,
          whiteSpace: 'nowrap'
        }}>
          {disabledDuringIncident && isIncidentActive && 'Disabled during incident'}
          {disabledWhenFatigued && isFatigued && 'Disabled during fatigue period'}
        </div>
      </div>
    );
  }
  
  return <>{children}</>;
}

/**
 * Error Prevention Hook
 * Validates actions before execution
 */
export interface ActionValidation {
  isValid: boolean;
  errorMessage?: string;
  warnings?: string[];
}

export function useActionValidation(
  action: () => void,
  validators: Array<() => ActionValidation>
): {
  execute: () => void;
  isValid: boolean;
  errors: string[];
  warnings: string[];
} {
  const [errors, setErrors] = useState<string[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  
  const execute = () => {
    const results = validators.map(validator => validator());
    
    const allErrors = results
      .filter(r => !r.isValid && r.errorMessage)
      .map(r => r.errorMessage!);
    
    const allWarnings = results
      .flatMap(r => r.warnings || []);
    
    setErrors(allErrors);
    setWarnings(allWarnings);
    
    if (allErrors.length === 0) {
      action();
    }
  };
  
  return {
    execute,
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Consequence Preview Component
 * Shows what will happen BEFORE action is taken
 */
export interface ConsequencePreviewProps {
  action: string;
  consequences: Array<{
    type: 'data' | 'system' | 'notification' | 'regulatory';
    description: string;
    severity: 'info' | 'warning' | 'critical';
  }>;
}

export function ConsequencePreview({ action, consequences }: ConsequencePreviewProps) {
  return (
    <div style={{
      background: ColorGrammar.neutral.surface,
      border: `1px solid ${ColorGrammar.neutral.border}`,
      borderRadius: '6px',
      padding: SpacingGrammar.normal.padding,
      marginBottom: SpacingGrammar.normal.margin
    }}>
      <div style={{
        fontSize: TypographyGrammar.hierarchy.secondary.size,
        fontWeight: TypographyGrammar.hierarchy.secondary.weight,
        color: ColorGrammar.neutral.text,
        marginBottom: SpacingGrammar.normal.gap
      }}>
        If you {action}, the following will happen:
      </div>
      
      <ul style={{
        margin: 0,
        paddingLeft: '1.5rem',
        listStyle: 'none'
      }}>
        {consequences.map((consequence, index) => {
          const icon = consequence.severity === 'critical' ? '🔴' : consequence.severity === 'warning' ? '⚠️' : 'ℹ️';
          const color = consequence.severity === 'critical' ? ColorGrammar.severity.critical : 
                       consequence.severity === 'warning' ? ColorGrammar.severity.medium : 
                       ColorGrammar.neutral.text;
          
          return (
            <li key={index} style={{
              fontSize: TypographyGrammar.hierarchy.body.size,
              color: color,
              marginBottom: SpacingGrammar.normal.gap,
              display: 'flex',
              alignItems: 'flex-start',
              gap: SpacingGrammar.normal.gap
            }}>
              <span>{icon}</span>
              <div>
                <strong style={{ textTransform: 'uppercase', fontSize: '0.75rem' }}>
                  {consequence.type}:
                </strong>{' '}
                {consequence.description}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
