/**
 * Focus Dimming Component
 * 
 * Container for focus-aware elements
 * Dims non-focused elements to guide attention
 */

import React from 'react';
import { useFocusManagement } from '../../services/motion/useCognitiveMotion';
import '../../styles/cognitiveMotion.css';

interface FocusDimmingProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Focus Dimming Container
 * 
 * Wraps elements that should participate in focus dimming
 * 
 * Usage:
 * ```tsx
 * <FocusDimmingContainer>
 *   <IncidentCard data-focus-id="inc-1" onClick={() => setFocus('inc-1')} />
 *   <IncidentCard data-focus-id="inc-2" onClick={() => setFocus('inc-2')} />
 * </FocusDimmingContainer>
 * ```
 */
export const FocusDimmingContainer: React.FC<FocusDimmingProps> = ({
  children,
  className = ''
}) => {
  const { focusedId, setFocus, clearFocus } = useFocusManagement();

  // Provide context to children
  const contextValue = React.useMemo(() => ({
    focusedId,
    setFocus,
    clearFocus
  }), [focusedId, setFocus, clearFocus]);

  return (
    <FocusContext.Provider value={contextValue}>
      <div className={`focus-dimming-container ${className}`} data-cognitive-motion>
        {children}
      </div>
    </FocusContext.Provider>
  );
};

/**
 * Focus Context for sharing focus state
 */
interface FocusContextValue {
  focusedId: string | null;
  setFocus: (id: string) => void;
  clearFocus: () => void;
}

const FocusContext = React.createContext<FocusContextValue>({
  focusedId: null,
  setFocus: () => {},
  clearFocus: () => {}
});

/**
 * Hook to use focus context
 */
export function useFocusContext() {
  return React.useContext(FocusContext);
}

/**
 * Focusable Card Component
 * 
 * Card that can be focused/dimmed
 */
interface FocusableCardProps {
  focusId: string;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  autoFocus?: boolean; // Focus when clicked
}

export const FocusableCard: React.FC<FocusableCardProps> = ({
  focusId,
  children,
  className = '',
  onClick,
  autoFocus = true
}) => {
  const { focusedId, setFocus, clearFocus } = useFocusContext();
  const isFocused = focusedId === focusId;

  const handleClick = () => {
    if (autoFocus) {
      if (isFocused) {
        clearFocus(); // Toggle off if already focused
      } else {
        setFocus(focusId);
      }
    }
    onClick?.();
  };

  return (
    <div
      data-focus-id={focusId}
      className={`focusable-card ${isFocused ? 'focused' : ''} ${className}`}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      aria-pressed={isFocused}
      onKeyPress={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          handleClick();
        }
      }}
    >
      {children}
      {isFocused && (
        <div className="focus-indicator" aria-hidden="true">
          <span className="focus-label">Active</span>
        </div>
      )}
    </div>
  );
};

/**
 * Focus Clear Button
 * 
 * Button to clear all focus (return to overview)
 */
interface FocusClearButtonProps {
  label?: string;
  className?: string;
}

export const FocusClearButton: React.FC<FocusClearButtonProps> = ({
  label = 'Clear Focus',
  className = ''
}) => {
  const { focusedId, clearFocus } = useFocusContext();

  if (!focusedId) return null; // Only show when something is focused

  return (
    <button
      className={`focus-clear-button ${className}`}
      onClick={clearFocus}
      aria-label={label}
    >
      <span className="clear-icon">✕</span>
      <span className="clear-label">{label}</span>
    </button>
  );
};

export default FocusDimmingContainer;
