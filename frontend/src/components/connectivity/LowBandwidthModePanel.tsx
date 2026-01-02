/**
 * Low-Bandwidth Mode Dashboard Integration
 * 
 * Main integration component that ties all resilience features together
 * Automatically activates when network conditions degrade
 * Provides clear status, constraints, and recovery guidance
 */

import React, { useEffect } from 'react';
import { useNetworkHealth, startNetworkHealthMonitoring } from '../utils/networkHealth';
import { ConnectivityIndicator, NetworkStateHistoryPanel } from './connectivity/ConnectivityIndicators';
import { useActiveAdaptations } from '../utils/adaptiveDataStrategy';
import { getAllConstraints } from '../utils/degradedModeConstraints';
import { startCacheCleanup } from '../utils/intelligentCache';

interface LowBandwidthModePanelProps {
  variant?: 'banner' | 'sidebar' | 'modal';
  showDetailedMetrics?: boolean;
  showConstraints?: boolean;
  className?: string;
}

export const LowBandwidthModePanel: React.FC<LowBandwidthModePanelProps> = ({
  variant = 'banner',
  showDetailedMetrics = false,
  showConstraints = true,
  className = ''
}) => {
  const { currentState, metrics, healthScore } = useNetworkHealth();
  const adaptations = useActiveAdaptations();
  
  // Start monitoring on mount
  useEffect(() => {
    startNetworkHealthMonitoring();
    startCacheCleanup();
  }, []);
  
  // Don't show panel if online
  if (currentState === 'online' && variant === 'banner') {
    return null;
  }
  
  if (variant === 'banner') {
    return (
      <div className={className}>
        <ConnectivityIndicator 
          variant="banner" 
          showAdaptations={true}
        />
      </div>
    );
  }
  
  if (variant === 'sidebar') {
    return (
      <div 
        className={`p-4 space-y-4 ${className}`}
        style={{
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          borderLeft: '1px solid rgba(148, 163, 184, 0.3)',
          minWidth: '320px',
          maxWidth: '400px',
          height: '100vh',
          overflowY: 'auto'
        }}
      >
        <h2 style={{ 
          fontSize: '18px', 
          fontWeight: 700, 
          color: '#ffffff',
          marginBottom: '16px'
        }}>
          Network & Resilience
        </h2>
        
        <ConnectivityIndicator 
          variant="detailed" 
          showAdaptations={true}
        />
        
        {showDetailedMetrics && (
          <div style={{ marginTop: '16px' }}>
            <NetworkStateHistoryPanel />
          </div>
        )}
        
        {showConstraints && currentState !== 'online' && (
          <ConstraintsSummary />
        )}
      </div>
    );
  }
  
  // Modal variant
  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 ${className}`}
    >
      <div
        style={{
          backgroundColor: '#0f172a',
          border: '2px solid rgba(148, 163, 184, 0.3)',
          borderRadius: '12px',
          padding: '24px',
          maxWidth: '600px',
          width: '90%',
          maxHeight: '80vh',
          overflowY: 'auto'
        }}
      >
        <h2 style={{ 
          fontSize: '20px', 
          fontWeight: 700, 
          color: '#ffffff',
          marginBottom: '20px'
        }}>
          Network Status & Adaptations
        </h2>
        
        <ConnectivityIndicator 
          variant="detailed" 
          showAdaptations={true}
        />
        
        {showConstraints && currentState !== 'online' && (
          <div style={{ marginTop: '20px' }}>
            <ConstraintsSummary />
          </div>
        )}
        
        {showDetailedMetrics && (
          <div style={{ marginTop: '20px' }}>
            <NetworkStateHistoryPanel />
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * Constraints Summary Component
 * Shows what actions are disabled and why
 */
const ConstraintsSummary: React.FC = () => {
  const constraints = getAllConstraints();
  
  if (constraints.disabledCount === 0) {
    return null;
  }
  
  // Group by category
  const byCategory: Record<string, typeof constraints.disabledActions> = {};
  
  constraints.disabledActions.forEach(action => {
    if (!byCategory[action.category]) {
      byCategory[action.category] = [];
    }
    byCategory[action.category].push(action);
  });
  
  return (
    <div
      style={{
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        border: '1px solid #ef4444',
        borderRadius: '8px',
        padding: '16px'
      }}
    >
      <h3 style={{ 
        fontSize: '14px', 
        fontWeight: 700, 
        color: '#ef4444',
        marginBottom: '12px',
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
      }}>
        <span>⚠</span>
        Restricted Actions ({constraints.disabledCount})
      </h3>
      
      <div style={{ fontSize: '12px', color: '#fca5a5', marginBottom: '12px' }}>
        The following actions are disabled in {constraints.networkState} mode:
      </div>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {Object.entries(byCategory).map(([category, actions]) => (
          <div key={category}>
            <div style={{ 
              fontSize: '11px', 
              fontWeight: 600, 
              color: '#fca5a5',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              marginBottom: '6px'
            }}>
              {category.replace('_', ' ')}
            </div>
            
            <ul style={{ 
              margin: 0, 
              paddingLeft: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px'
            }}>
              {actions.map(action => (
                <li 
                  key={action.actionId}
                  style={{ fontSize: '11px', color: '#fca5a5', opacity: 0.9 }}
                  title={action.reason}
                >
                  <span style={{ fontWeight: 600 }}>{action.actionName}</span>
                  {action.alternative && (
                    <span style={{ opacity: 0.7 }}> → {action.alternative}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Recovery Status Component
 * Shows progress when connection is being restored
 */
interface RecoveryStatusProps {
  className?: string;
}

export const RecoveryStatus: React.FC<RecoveryStatusProps> = ({ className = '' }) => {
  const { currentState, metrics } = useNetworkHealth();
  const [showRecovery, setShowRecovery] = React.useState(false);
  const [previousState, setPreviousState] = React.useState(currentState);
  
  useEffect(() => {
    // Show recovery status when transitioning to online
    if (previousState !== 'online' && currentState === 'online') {
      setShowRecovery(true);
      
      // Hide after 10 seconds
      const timer = setTimeout(() => {
        setShowRecovery(false);
      }, 10000);
      
      return () => clearTimeout(timer);
    }
    
    setPreviousState(currentState);
  }, [currentState, previousState]);
  
  if (!showRecovery) {
    return null;
  }
  
  return (
    <div
      className={`p-4 rounded-lg ${className}`}
      style={{
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        border: '2px solid #22c55e',
        borderLeft: '6px solid #22c55e'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span style={{ fontSize: '24px' }}>✓</span>
        
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#22c55e', marginBottom: '4px' }}>
            Connection Restored
          </div>
          <div style={{ fontSize: '12px', color: '#22c55e', opacity: 0.9 }}>
            Live data feed resumed. System is resynchronizing...
          </div>
        </div>
        
        <button
          onClick={() => setShowRecovery(false)}
          style={{
            padding: '4px 8px',
            backgroundColor: 'transparent',
            color: '#22c55e',
            border: '1px solid #22c55e',
            borderRadius: '4px',
            fontSize: '12px',
            cursor: 'pointer'
          }}
        >
          Dismiss
        </button>
      </div>
    </div>
  );
};

/**
 * Compact Status Indicator for Navbar
 */
export const NetworkStatusNavbarItem: React.FC = () => {
  const { currentState, healthScore } = useNetworkHealth();
  
  const getConfig = () => {
    switch (currentState) {
      case 'online':
        return { icon: '●', color: '#22c55e', label: 'Online' };
      case 'degraded':
        return { icon: '◐', color: '#f59e0b', label: 'Degraded' };
      case 'offline':
        return { icon: '○', color: '#6b7280', label: 'Offline' };
      default:
        return { icon: '?', color: '#9ca3af', label: 'Unknown' };
    }
  };
  
  const config = getConfig();
  
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 12px',
        backgroundColor: 'rgba(0, 0, 0, 0.2)',
        borderRadius: '6px',
        cursor: 'help'
      }}
      title={`Network: ${config.label}\nHealth Score: ${healthScore}/100`}
    >
      <span style={{ fontSize: '10px', color: config.color }}>
        {config.icon}
      </span>
      <span style={{ fontSize: '12px', fontWeight: 600, color: config.color }}>
        {config.label}
      </span>
    </div>
  );
};

export default LowBandwidthModePanel;
