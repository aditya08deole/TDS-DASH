/**
 * Wall Mode Container and Router
 * 
 * Main container that orchestrates wall mode display
 * Handles auto-rotation, transitions, and mode switching
 */

import React, { useEffect } from 'react';
import { useWallMode, useWallModeConfig, useWallModeFocus } from '../../utils/wallMode';
import { SystemOverviewLayout } from './WallModeLayouts';

/**
 * Transition Wrapper - Smooth fades between views
 */
interface TransitionWrapperProps {
  children: React.ReactNode;
  transitionKey: string;
  transitionDurationMs: number;
  transitionStyle: 'fade' | 'slide' | 'zoom' | 'none';
}

function TransitionWrapper({
  children,
  transitionKey,
  transitionDurationMs,
  transitionStyle
}: TransitionWrapperProps) {
  const [isVisible, setIsVisible] = React.useState(true);
  const [currentKey, setCurrentKey] = React.useState(transitionKey);
  
  useEffect(() => {
    if (transitionKey !== currentKey) {
      // Fade out
      setIsVisible(false);
      
      // Wait for transition, then swap content and fade in
      setTimeout(() => {
        setCurrentKey(transitionKey);
        setIsVisible(true);
      }, transitionDurationMs);
    }
  }, [transitionKey, currentKey, transitionDurationMs]);
  
  if (transitionStyle === 'none') {
    return <>{children}</>;
  }
  
  const getTransitionStyle = () => {
    const baseStyle = {
      transition: `all ${transitionDurationMs}ms ease-in-out`,
      width: '100%',
      height: '100%'
    };
    
    switch (transitionStyle) {
      case 'fade':
        return {
          ...baseStyle,
          opacity: isVisible ? 1 : 0
        };
      
      case 'slide':
        return {
          ...baseStyle,
          transform: isVisible ? 'translateX(0)' : 'translateX(100%)',
          opacity: isVisible ? 1 : 0
        };
      
      case 'zoom':
        return {
          ...baseStyle,
          transform: isVisible ? 'scale(1)' : 'scale(0.95)',
          opacity: isVisible ? 1 : 0
        };
      
      default:
        return baseStyle;
    }
  };
  
  return (
    <div style={getTransitionStyle()}>
      {children}
    </div>
  );
}

/**
 * Main Wall Mode Container
 */
export function WallModeContainer() {
  const { isActive, currentView, config, exitWallMode } = useWallMode();
  const { focusedIncidentId } = useWallModeFocus();
  
  // Exit wall mode on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isActive) {
        exitWallMode();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, exitWallMode]);
  
  if (!isActive) {
    return null;
  }
  
  // Render current view
  const renderView = () => {
    switch (currentView) {
      case 'system-overview':
        return <SystemOverviewLayout />;
      
      case 'incident-focus':
        return <div>Incident Focus View (TODO)</div>;
      
      case 'map-focus':
        return <div>Map Focus View (TODO)</div>;
      
      case 'metrics-dashboard':
        return <div>Metrics Dashboard View (TODO)</div>;
      
      case 'alert-board':
        return <div>Alert Board View (TODO)</div>;
      
      default:
        return <SystemOverviewLayout />;
    }
  };
  
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 9999,
        backgroundColor: config.colorScheme === 'dark' ? '#0f172a' : '#ffffff',
        overflow: 'hidden'
      }}
    >
      <TransitionWrapper
        transitionKey={currentView + (focusedIncidentId || '')}
        transitionDurationMs={config.transitionDurationMs}
        transitionStyle={config.transitionStyle}
      >
        {renderView()}
      </TransitionWrapper>
      
      {/* Exit hint (only shown briefly on activation) */}
      <div
        style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          padding: '12px 20px',
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          color: '#ffffff',
          borderRadius: '8px',
          fontSize: '16px',
          opacity: 0,
          animation: 'fadeInOut 4s ease-in-out'
        }}
      >
        Press ESC to exit Wall Mode
      </div>
      
      <style>{`
        @keyframes fadeInOut {
          0% { opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { opacity: 0; }
        }
      `}</style>
    </div>
  );
}

/**
 * Wall Mode Activation Button
 */
export function WallModeActivator() {
  const { isActive, enterWallMode, exitWallMode } = useWallMode();
  
  return (
    <button
      onClick={() => isActive ? exitWallMode() : enterWallMode()}
      style={{
        padding: '10px 20px',
        backgroundColor: isActive ? '#dc2626' : '#3b82f6',
        color: '#ffffff',
        border: 'none',
        borderRadius: '8px',
        fontSize: '14px',
        fontWeight: 600,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        transition: 'all 0.2s'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = isActive ? '#b91c1c' : '#2563eb';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = isActive ? '#dc2626' : '#3b82f6';
      }}
    >
      <span style={{ fontSize: '18px' }}>{isActive ? '⏹' : '🖥'}</span>
      <span>{isActive ? 'Exit Wall Mode' : 'Enter Wall Mode'}</span>
    </button>
  );
}
