/**
 * Platform Health Indicator UI
 * 
 * Always-visible platform health status
 * Displays in header/navigation bar for constant operator awareness
 * 
 * Compact mode: Single line with icon and status
 * Expanded mode: Detailed health panel
 * 
 * Principle: Platform health must be continuously visible, never hidden
 * Operators should never wonder "Is the monitoring system working?"
 */

import React, { useState, useEffect } from 'react';
import { 
  usePlatformHealthStatus, 
  HEALTH_STATE_DISPLAY 
} from '../../utils/platformHealth';
import { useDegradationMode } from '../../utils/gracefulDegradation';
import { useActiveIncidentsSummary } from '../../utils/incidentTypeDistinction';
import { useSelfTestStatus, useHeartbeatStatus } from '../../utils/selfTest';
import { SystemHealthPanel } from '../platform/SystemHealthPanel';

/**
 * Compact Platform Health Indicator
 * For header/navigation bar
 */
export function CompactPlatformHealthIndicator() {
  const [expanded, setExpanded] = useState(false);
  const platformHealth = usePlatformHealthStatus();
  const degradationMode = useDegradationMode();
  const selfTestStatus = useSelfTestStatus();
  const heartbeatStatus = useHeartbeatStatus();
  
  const healthDisplay = HEALTH_STATE_DISPLAY[platformHealth.state];
  
  // Show warning if any issues detected
  const showWarning = 
    !platformHealth.isHealthy || 
    !degradationMode.isFullMode ||
    selfTestStatus.hasFailures ||
    heartbeatStatus.hasMissedHeartbeats;
  
  return (
    <>
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 12px',
          backgroundColor: showWarning ? healthDisplay.color + '20' : '#f3f4f6',
          border: `2px solid ${showWarning ? healthDisplay.color : '#e5e7eb'}`,
          borderRadius: '6px',
          cursor: 'pointer',
          transition: 'all 0.2s',
          fontSize: '14px',
          fontWeight: 500,
          minWidth: '180px',
          justifyContent: 'space-between'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '16px' }}>{healthDisplay.icon}</span>
          <span style={{ color: showWarning ? healthDisplay.color : '#374151' }}>
            {platformHealth.isHealthy && degradationMode.isFullMode 
              ? 'Platform Healthy' 
              : platformHealth.summary}
          </span>
        </div>
        
        {showWarning && (
          <span style={{ 
            fontSize: '12px',
            padding: '2px 6px',
            backgroundColor: healthDisplay.color,
            color: '#fff',
            borderRadius: '10px',
            fontWeight: 600
          }}>
            {platformHealth.criticalIssues.length}
          </span>
        )}
      </div>
      
      {/* Expanded Panel */}
      {expanded && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          zIndex: 9999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}
        onClick={() => setExpanded(false)}
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            style={{ 
              maxWidth: '900px', 
              width: '100%',
              maxHeight: '90vh',
              overflow: 'auto'
            }}
          >
            <SystemHealthPanel 
              expanded={true}
              onToggle={() => setExpanded(false)}
            />
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Detailed Platform Health Indicator
 * For dedicated health dashboard page
 */
export function DetailedPlatformHealthIndicator() {
  const platformHealth = usePlatformHealthStatus();
  const degradationMode = useDegradationMode();
  const incidentsSummary = useActiveIncidentsSummary();
  const selfTestStatus = useSelfTestStatus();
  const heartbeatStatus = useHeartbeatStatus();
  
  const healthDisplay = HEALTH_STATE_DISPLAY[platformHealth.state];
  
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '20px'
    }}>
      {/* Overall Status Card */}
      <div style={{
        backgroundColor: '#fff',
        border: `3px solid ${healthDisplay.color}`,
        borderRadius: '12px',
        padding: '24px',
        boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
          <div style={{
            fontSize: '48px',
            width: '64px',
            height: '64px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: healthDisplay.color + '20',
            borderRadius: '50%'
          }}>
            {healthDisplay.icon}
          </div>
          
          <div style={{ flex: 1 }}>
            <h1 style={{
              margin: 0,
              fontSize: '32px',
              fontWeight: 700,
              color: healthDisplay.color,
              marginBottom: '8px'
            }}>
              {healthDisplay.label}
            </h1>
            <p style={{
              margin: 0,
              fontSize: '18px',
              color: '#6b7280'
            }}>
              {healthDisplay.description}
            </p>
          </div>
        </div>
        
        {/* Operator Guidance */}
        {healthDisplay.operatorGuidance && (
          <div style={{
            padding: '16px',
            backgroundColor: healthDisplay.color + '10',
            borderLeft: `4px solid ${healthDisplay.color}`,
            borderRadius: '4px',
            marginTop: '16px'
          }}>
            <div style={{
              fontSize: '13px',
              fontWeight: 600,
              color: '#374151',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              marginBottom: '8px'
            }}>
              Recommended Action
            </div>
            <div style={{
              fontSize: '15px',
              color: '#1f2937'
            }}>
              {healthDisplay.operatorGuidance}
            </div>
          </div>
        )}
      </div>
      
      {/* Quick Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px'
      }}>
        {/* Degradation Mode */}
        <StatCard
          label="Operating Mode"
          value={degradationMode.display.label}
          color={degradationMode.display.color}
          icon={degradationMode.display.icon}
          subtext={degradationMode.summary}
        />
        
        {/* Environmental Incidents */}
        <StatCard
          label="Environmental Incidents"
          value={incidentsSummary.environmental.total.toString()}
          color={incidentsSummary.hasEnvironmentalCritical ? '#dc2626' : '#22c55e'}
          icon={incidentsSummary.hasEnvironmentalCritical ? '🔴' : '✓'}
          subtext={incidentsSummary.environmental.critical > 0 
            ? `${incidentsSummary.environmental.critical} critical` 
            : 'No critical incidents'}
        />
        
        {/* Platform Issues */}
        <StatCard
          label="Platform Issues"
          value={incidentsSummary.platform.total.toString()}
          color={incidentsSummary.hasPlatformCritical ? '#7c3aed' : '#22c55e'}
          icon={incidentsSummary.hasPlatformCritical ? '🔧' : '✓'}
          subtext={incidentsSummary.platform.critical > 0 
            ? `${incidentsSummary.platform.critical} critical` 
            : 'No platform issues'}
        />
        
        {/* Self-Tests */}
        <StatCard
          label="Self-Tests"
          value={selfTestStatus.allPassing ? 'Passing' : `${selfTestStatus.failedCount} Failed`}
          color={selfTestStatus.allPassing ? '#22c55e' : '#f59e0b'}
          icon={selfTestStatus.allPassing ? '✓' : '⚠'}
          subtext={`${selfTestStatus.totalTests} total tests`}
        />
        
        {/* Heartbeats */}
        <StatCard
          label="Heartbeats"
          value={heartbeatStatus.hasMissedHeartbeats ? `${heartbeatStatus.missedCount} Missed` : 'All Active'}
          color={heartbeatStatus.hasMissedHeartbeats ? '#dc2626' : '#22c55e'}
          icon={heartbeatStatus.hasMissedHeartbeats ? '✕' : '✓'}
          subtext={heartbeatStatus.hasMissedHeartbeats ? 'Components unresponsive' : 'All components responding'}
        />
      </div>
      
      {/* Detailed System Health Panel */}
      <SystemHealthPanel expanded={true} />
    </div>
  );
}

/**
 * Stat Card Component
 */
interface StatCardProps {
  label: string;
  value: string;
  color: string;
  icon: string;
  subtext: string;
}

function StatCard({ label, value, color, icon, subtext }: StatCardProps) {
  return (
    <div style={{
      backgroundColor: '#fff',
      border: '1px solid #e5e7eb',
      borderRadius: '8px',
      padding: '20px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
    }}>
      <div style={{
        fontSize: '13px',
        fontWeight: 600,
        color: '#6b7280',
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
        marginBottom: '12px'
      }}>
        {label}
      </div>
      
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        marginBottom: '8px'
      }}>
        <span style={{ fontSize: '28px' }}>{icon}</span>
        <div style={{
          fontSize: '24px',
          fontWeight: 700,
          color: color
        }}>
          {value}
        </div>
      </div>
      
      <div style={{
        fontSize: '13px',
        color: '#9ca3af'
      }}>
        {subtext}
      </div>
    </div>
  );
}

/**
 * Platform Health Status Banner
 * For top of page warnings
 */
export function PlatformHealthBanner() {
  const [dismissed, setDismissed] = useState(false);
  const platformHealth = usePlatformHealthStatus();
  const degradationMode = useDegradationMode();
  
  // Only show banner if not healthy or not in full mode
  if (platformHealth.isHealthy && degradationMode.isFullMode) {
    return null;
  }
  
  if (dismissed) {
    return null;
  }
  
  const healthDisplay = HEALTH_STATE_DISPLAY[platformHealth.state];
  
  return (
    <div style={{
      backgroundColor: healthDisplay.color + '15',
      border: `2px solid ${healthDisplay.color}`,
      borderRadius: '8px',
      padding: '16px 20px',
      marginBottom: '20px',
      display: 'flex',
      alignItems: 'flex-start',
      gap: '16px'
    }}>
      <div style={{ fontSize: '24px', flexShrink: 0 }}>
        {healthDisplay.icon}
      </div>
      
      <div style={{ flex: 1 }}>
        <div style={{
          fontSize: '16px',
          fontWeight: 600,
          color: healthDisplay.color,
          marginBottom: '8px'
        }}>
          {healthDisplay.label}: {platformHealth.summary}
        </div>
        
        {platformHealth.criticalIssues.length > 0 && (
          <ul style={{
            margin: '8px 0',
            paddingLeft: '20px',
            fontSize: '14px',
            color: '#374151'
          }}>
            {platformHealth.criticalIssues.map((issue, idx) => (
              <li key={idx}>{issue}</li>
            ))}
          </ul>
        )}
        
        {healthDisplay.operatorGuidance && (
          <div style={{
            fontSize: '14px',
            color: '#6b7280',
            marginTop: '8px',
            fontStyle: 'italic'
          }}>
            → {healthDisplay.operatorGuidance}
          </div>
        )}
        
        {!degradationMode.isFullMode && (
          <div style={{
            fontSize: '14px',
            color: '#92400e',
            marginTop: '8px',
            padding: '8px 12px',
            backgroundColor: '#fef3c7',
            border: '1px solid #fde68a',
            borderRadius: '4px'
          }}>
            ⚠ {degradationMode.summary}
          </div>
        )}
      </div>
      
      <button
        onClick={() => setDismissed(true)}
        style={{
          background: 'none',
          border: 'none',
          fontSize: '20px',
          cursor: 'pointer',
          padding: '4px 8px',
          color: '#9ca3af',
          flexShrink: 0
        }}
      >
        ✕
      </button>
    </div>
  );
}

/**
 * Ambient Health Pulse
 * Subtle always-visible indicator (for bottom corner or sidebar)
 */
export function AmbientHealthPulse() {
  const [showTooltip, setShowTooltip] = useState(false);
  const platformHealth = usePlatformHealthStatus();
  
  const healthDisplay = HEALTH_STATE_DISPLAY[platformHealth.state];
  
  // Pulse animation only if not healthy
  const shouldPulse = !platformHealth.isHealthy;
  
  return (
    <div
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
      style={{
        position: 'relative',
        width: '12px',
        height: '12px',
        backgroundColor: healthDisplay.color,
        borderRadius: '50%',
        cursor: 'pointer',
        animation: shouldPulse ? 'pulse 2s ease-in-out infinite' : 'none'
      }}
    >
      {showTooltip && (
        <div style={{
          position: 'absolute',
          bottom: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: '#1f2937',
          color: '#fff',
          padding: '8px 12px',
          borderRadius: '6px',
          fontSize: '13px',
          whiteSpace: 'nowrap',
          zIndex: 1000,
          boxShadow: '0 4px 6px rgba(0,0,0,0.3)'
        }}>
          {platformHealth.summary}
        </div>
      )}
      
      <style>
        {`
          @keyframes pulse {
            0%, 100% {
              opacity: 1;
              transform: scale(1);
            }
            50% {
              opacity: 0.7;
              transform: scale(1.1);
            }
          }
        `}
      </style>
    </div>
  );
}

/**
 * Auto-refresh Hook
 * Periodically check platform health
 */
export function usePlatformHealthAutoRefresh(intervalMs: number = 30000) {
  useEffect(() => {
    // In real implementation, would trigger health checks here
    const interval = setInterval(() => {
      // Trigger self-tests, heartbeat checks, etc.
      console.log('Auto-refreshing platform health...');
    }, intervalMs);
    
    return () => clearInterval(interval);
  }, [intervalMs]);
}
