/**
 * System Health Panel
 * 
 * Comprehensive diagnostics dashboard showing:
 * - Backend service availability
 * - API response latency and error rates
 * - Data freshness indicators
 * - Dependency status (maps, notifications, external APIs)
 * - Last successful heartbeats
 * 
 * Principle: Interpretability over raw metrics
 * Use plain operational language, not engineering jargon
 * Drill-down on intentional interaction only
 */

import React, { useState } from 'react';
import { 
  usePlatformHealthStatus, 
  HEALTH_STATE_DISPLAY,
  useComponentHealth 
} from '../../utils/platformHealth';
import { 
  usePipelineHealth,
  useDependencies,
  useHeartbeats
} from '../../utils/pipelineObservability';

interface SystemHealthPanelProps {
  expanded?: boolean;
  onToggle?: () => void;
}

export function SystemHealthPanel({ expanded = false, onToggle }: SystemHealthPanelProps) {
  const [selectedComponent, setSelectedComponent] = useState<string | null>(null);
  
  const platformHealth = usePlatformHealthStatus();
  const pipelineHealth = usePipelineHealth();
  const unavailableDeps = useDependencies(state => state.getUnavailableDependencies());
  const deadComponents = useHeartbeats(state => state.getDeadComponents());
  
  const healthDisplay = HEALTH_STATE_DISPLAY[platformHealth.state];
  
  if (!expanded) {
    return (
      <div 
        className="system-health-compact"
        onClick={onToggle}
        style={{
          padding: '8px 12px',
          backgroundColor: healthDisplay.color + '20',
          borderLeft: `3px solid ${healthDisplay.color}`,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}
      >
        <span style={{ fontSize: '16px' }}>{healthDisplay.icon}</span>
        <span style={{ fontWeight: 500, color: healthDisplay.color }}>
          {platformHealth.summary}
        </span>
        {platformHealth.criticalIssues.length > 0 && (
          <span style={{ fontSize: '12px', opacity: 0.8 }}>
            ({platformHealth.criticalIssues.length} issue{platformHealth.criticalIssues.length > 1 ? 's' : ''})
          </span>
        )}
      </div>
    );
  }
  
  return (
    <div className="system-health-panel" style={{
      backgroundColor: '#fff',
      border: '1px solid #e5e7eb',
      borderRadius: '8px',
      boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
      maxWidth: '800px',
      margin: '0 auto'
    }}>
      {/* Header */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid #e5e7eb',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <h2 style={{ 
            margin: 0, 
            fontSize: '18px',
            fontWeight: 600 
          }}>
            Platform Health
          </h2>
          <div style={{
            padding: '4px 12px',
            backgroundColor: healthDisplay.color + '20',
            border: `1px solid ${healthDisplay.color}`,
            borderRadius: '12px',
            fontSize: '13px',
            fontWeight: 500,
            color: healthDisplay.color,
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            <span>{healthDisplay.icon}</span>
            <span>{healthDisplay.label}</span>
          </div>
        </div>
        
        {onToggle && (
          <button
            onClick={onToggle}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '20px',
              cursor: 'pointer',
              padding: '4px 8px'
            }}
          >
            ✕
          </button>
        )}
      </div>
      
      {/* Overall Status */}
      <div style={{ padding: '20px' }}>
        <div style={{
          backgroundColor: healthDisplay.color + '10',
          border: `1px solid ${healthDisplay.color}40`,
          borderRadius: '6px',
          padding: '16px',
          marginBottom: '20px'
        }}>
          <div style={{ fontSize: '14px', color: '#6b7280', marginBottom: '8px' }}>
            Status Description
          </div>
          <div style={{ fontSize: '15px', marginBottom: '12px' }}>
            {healthDisplay.description}
          </div>
          
          {healthDisplay.operatorGuidance && (
            <div style={{
              fontSize: '14px',
              color: '#374151',
              fontWeight: 500,
              paddingTop: '12px',
              borderTop: `1px solid ${healthDisplay.color}30`
            }}>
              <span style={{ color: '#6b7280' }}>Recommended action: </span>
              {healthDisplay.operatorGuidance}
            </div>
          )}
        </div>
        
        {/* Critical Issues */}
        {platformHealth.criticalIssues.length > 0 && (
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{
              fontSize: '14px',
              fontWeight: 600,
              color: '#374151',
              marginBottom: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Active Issues
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {platformHealth.criticalIssues.map((issue, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '12px',
                    backgroundColor: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: '4px',
                    fontSize: '14px',
                    color: '#991b1b'
                  }}
                >
                  ⚠ {issue}
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Pipeline Issues */}
        {pipelineHealth.hasIssues && (
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{
              fontSize: '14px',
              fontWeight: 600,
              color: '#374151',
              marginBottom: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Data Pipeline Issues
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {pipelineHealth.issues.map((issue, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '10px 12px',
                    backgroundColor: '#fffbeb',
                    border: '1px solid #fde68a',
                    borderRadius: '4px',
                    fontSize: '14px',
                    color: '#92400e'
                  }}
                >
                  {issue}
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Core Components */}
        <div style={{ marginBottom: '24px' }}>
          <h3 style={{
            fontSize: '14px',
            fontWeight: 600,
            color: '#374151',
            marginBottom: '12px',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            Core Services
          </h3>
          
          <ComponentList 
            category="core"
            onSelect={setSelectedComponent}
            selected={selectedComponent}
          />
        </div>
        
        {/* Feature Components */}
        <div style={{ marginBottom: '24px' }}>
          <h3 style={{
            fontSize: '14px',
            fontWeight: 600,
            color: '#374151',
            marginBottom: '12px',
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            Feature Services
          </h3>
          
          <ComponentList 
            category="feature"
            onSelect={setSelectedComponent}
            selected={selectedComponent}
          />
        </div>
        
        {/* Dependencies */}
        {unavailableDeps.length > 0 && (
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{
              fontSize: '14px',
              fontWeight: 600,
              color: '#374151',
              marginBottom: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              External Dependencies
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {unavailableDeps.map(dep => (
                <div
                  key={dep.name}
                  style={{
                    padding: '12px',
                    backgroundColor: '#fef3c7',
                    border: '1px solid #fde68a',
                    borderRadius: '4px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '14px', marginBottom: '4px' }}>
                      {dep.name}
                    </div>
                    {dep.errorMessage && (
                      <div style={{ fontSize: '13px', color: '#92400e' }}>
                        {dep.errorMessage}
                      </div>
                    )}
                  </div>
                  <div style={{
                    padding: '4px 10px',
                    backgroundColor: '#dc2626',
                    color: '#fff',
                    borderRadius: '4px',
                    fontSize: '12px',
                    fontWeight: 500
                  }}>
                    {dep.status}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Dead Heartbeats */}
        {deadComponents.length > 0 && (
          <div>
            <h3 style={{
              fontSize: '14px',
              fontWeight: 600,
              color: '#374151',
              marginBottom: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Missed Heartbeats
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {deadComponents.map(hb => (
                <div
                  key={hb.component}
                  style={{
                    padding: '12px',
                    backgroundColor: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: '4px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '14px', marginBottom: '4px' }}>
                      {hb.component}
                    </div>
                    <div style={{ fontSize: '13px', color: '#991b1b' }}>
                      {hb.missedHeartbeats} missed heartbeat{hb.missedHeartbeats > 1 ? 's' : ''}
                    </div>
                  </div>
                  <div style={{
                    padding: '4px 10px',
                    backgroundColor: '#dc2626',
                    color: '#fff',
                    borderRadius: '4px',
                    fontSize: '12px',
                    fontWeight: 500
                  }}>
                    DEAD
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      
      {/* Component Detail Modal */}
      {selectedComponent && (
        <ComponentDetailModal
          componentId={selectedComponent}
          onClose={() => setSelectedComponent(null)}
        />
      )}
    </div>
  );
}

/**
 * Component List by Category
 */
interface ComponentListProps {
  category: 'core' | 'feature' | 'optional';
  onSelect: (id: string) => void;
  selected: string | null;
}

function ComponentList({ category, onSelect, selected }: ComponentListProps) {
  const { components } = usePlatformHealthStatus();
  
  const filtered = Array.from(components.values())
    .filter(c => c.category === category);
  
  if (filtered.length === 0) {
    return (
      <div style={{ 
        padding: '12px', 
        fontSize: '14px', 
        color: '#6b7280',
        fontStyle: 'italic' 
      }}>
        No {category} components registered
      </div>
    );
  }
  
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      {filtered.map(component => {
        const statusColors = {
          operational: '#22c55e',
          degraded: '#f59e0b',
          failed: '#ef4444',
          unknown: '#9ca3af'
        };
        
        const statusColor = statusColors[component.status];
        
        return (
          <div
            key={component.id}
            onClick={() => onSelect(component.id)}
            style={{
              padding: '12px',
              backgroundColor: selected === component.id ? '#f3f4f6' : '#fff',
              border: '1px solid #e5e7eb',
              borderRadius: '4px',
              cursor: 'pointer',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              transition: 'all 0.2s'
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ 
                fontWeight: 500, 
                fontSize: '14px', 
                marginBottom: '4px' 
              }}>
                {component.name}
              </div>
              
              {component.statusMessage && (
                <div style={{ 
                  fontSize: '13px', 
                  color: '#6b7280',
                  marginBottom: '6px'
                }}>
                  {component.statusMessage}
                </div>
              )}
              
              {component.metrics && (
                <div style={{ 
                  fontSize: '12px', 
                  color: '#9ca3af',
                  display: 'flex',
                  gap: '12px'
                }}>
                  {component.metrics.latencyMs !== undefined && (
                    <span>Latency: {component.metrics.latencyMs}ms</span>
                  )}
                  {component.metrics.successRate !== undefined && (
                    <span>Success: {component.metrics.successRate.toFixed(1)}%</span>
                  )}
                </div>
              )}
            </div>
            
            <div style={{
              padding: '4px 12px',
              backgroundColor: statusColor + '20',
              border: `1px solid ${statusColor}`,
              borderRadius: '12px',
              fontSize: '12px',
              fontWeight: 500,
              color: statusColor,
              textTransform: 'uppercase'
            }}>
              {component.status}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Component Detail Modal
 */
interface ComponentDetailModalProps {
  componentId: string;
  onClose: () => void;
}

function ComponentDetailModal({ componentId, onClose }: ComponentDetailModalProps) {
  const componentHealth = useComponentHealth(componentId);
  
  if (!componentHealth.component) return null;
  
  const component = componentHealth.component;
  
  const statusColors = {
    operational: '#22c55e',
    degraded: '#f59e0b',
    failed: '#ef4444',
    unknown: '#9ca3af'
  };
  
  const statusColor = statusColors[component.status];
  
  return (
    <div 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000
      }}
      onClick={onClose}
    >
      <div 
        style={{
          backgroundColor: '#fff',
          borderRadius: '8px',
          padding: '24px',
          maxWidth: '500px',
          width: '90%',
          maxHeight: '80vh',
          overflow: 'auto'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '20px'
        }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '18px', marginBottom: '8px' }}>
              {component.name}
            </h3>
            <div style={{
              padding: '4px 12px',
              backgroundColor: statusColor + '20',
              border: `1px solid ${statusColor}`,
              borderRadius: '12px',
              fontSize: '12px',
              fontWeight: 500,
              color: statusColor,
              display: 'inline-block',
              textTransform: 'uppercase'
            }}>
              {component.status}
            </div>
          </div>
          
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '24px',
              cursor: 'pointer',
              padding: 0
            }}
          >
            ✕
          </button>
        </div>
        
        {/* Status Message */}
        {component.statusMessage && (
          <div style={{
            padding: '12px',
            backgroundColor: '#f9fafb',
            border: '1px solid #e5e7eb',
            borderRadius: '4px',
            marginBottom: '16px',
            fontSize: '14px'
          }}>
            {component.statusMessage}
          </div>
        )}
        
        {/* Metrics */}
        {component.metrics && Object.keys(component.metrics).length > 0 && (
          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ 
              fontSize: '13px', 
              fontWeight: 600, 
              color: '#6b7280',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              marginBottom: '10px'
            }}>
              Metrics
            </h4>
            
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '12px'
            }}>
              {component.metrics.latencyMs !== undefined && (
                <MetricCard
                  label="Latency"
                  value={`${component.metrics.latencyMs}ms`}
                  status={component.metrics.latencyMs > 1000 ? 'warning' : 'normal'}
                />
              )}
              
              {component.metrics.errorRate !== undefined && (
                <MetricCard
                  label="Error Rate"
                  value={`${component.metrics.errorRate.toFixed(1)}%`}
                  status={component.metrics.errorRate > 5 ? 'critical' : 'normal'}
                />
              )}
              
              {component.metrics.successRate !== undefined && (
                <MetricCard
                  label="Success Rate"
                  value={`${component.metrics.successRate.toFixed(1)}%`}
                  status={component.metrics.successRate < 95 ? 'warning' : 'normal'}
                />
              )}
              
              {component.metrics.throughput !== undefined && (
                <MetricCard
                  label="Throughput"
                  value={`${component.metrics.throughput}/min`}
                  status="normal"
                />
              )}
            </div>
          </div>
        )}
        
        {/* Timestamps */}
        <div>
          <h4 style={{ 
            fontSize: '13px', 
            fontWeight: 600, 
            color: '#6b7280',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            marginBottom: '10px'
          }}>
            Timestamps
          </h4>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
              <span style={{ color: '#6b7280' }}>Last Checked:</span>
              <span style={{ fontWeight: 500 }}>
                {new Date(component.lastChecked).toLocaleTimeString()}
              </span>
            </div>
            
            {component.lastHealthy && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                <span style={{ color: '#6b7280' }}>Last Healthy:</span>
                <span style={{ fontWeight: 500 }}>
                  {new Date(component.lastHealthy).toLocaleTimeString()}
                </span>
              </div>
            )}
          </div>
        </div>
        
        {/* Dependencies */}
        {component.dependencies && component.dependencies.length > 0 && (
          <div style={{ marginTop: '16px' }}>
            <h4 style={{ 
              fontSize: '13px', 
              fontWeight: 600, 
              color: '#6b7280',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              marginBottom: '10px'
            }}>
              Dependencies
            </h4>
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {component.dependencies.map(dep => (
                <div
                  key={dep}
                  style={{
                    padding: '4px 10px',
                    backgroundColor: '#f3f4f6',
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    fontSize: '13px'
                  }}
                >
                  {dep}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Metric Card Component
 */
interface MetricCardProps {
  label: string;
  value: string;
  status: 'normal' | 'warning' | 'critical';
}

function MetricCard({ label, value, status }: MetricCardProps) {
  const statusColors = {
    normal: '#22c55e',
    warning: '#f59e0b',
    critical: '#ef4444'
  };
  
  const color = statusColors[status];
  
  return (
    <div style={{
      padding: '12px',
      backgroundColor: color + '10',
      border: `1px solid ${color}40`,
      borderRadius: '4px'
    }}>
      <div style={{ 
        fontSize: '12px', 
        color: '#6b7280',
        marginBottom: '4px',
        textTransform: 'uppercase',
        letterSpacing: '0.5px'
      }}>
        {label}
      </div>
      <div style={{ 
        fontSize: '18px', 
        fontWeight: 600,
        color: color,
        fontFamily: 'monospace'
      }}>
        {value}
      </div>
    </div>
  );
}
