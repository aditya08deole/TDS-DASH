/**
 * Wall Mode Layout Components
 * 
 * Large-scale status displays optimized for 55-75" screens
 * Viewed from several meters away
 * 
 * Design for shared situational awareness:
 * - Instant comprehension
 * - Minimal text density
 * - Strong visual hierarchy
 * - Calm, authoritative presentation
 */

import React, { useEffect, useState } from 'react';
import {
  useWallMode,
  useWallModeConfig,
  calculateOptimalFontSizes,
  calculateOptimalSpacing
} from '../../utils/wallMode';

/**
 * System Status Indicator - Dominates the display
 */
interface GlobalSystemStatusProps {
  healthState: 'healthy' | 'degraded' | 'impaired' | 'critical';
  activeIncidentCount: number;
  criticalIncidentCount: number;
}

export function GlobalSystemStatus({
  healthState,
  activeIncidentCount,
  criticalIncidentCount
}: GlobalSystemStatusProps) {
  const { config } = useWallModeConfig();
  const fonts = calculateOptimalFontSizes(config.viewingDistanceMeters);
  const spacing = calculateOptimalSpacing(config.screenSizeInches);
  
  const statusConfig = {
    'healthy': {
      label: 'SYSTEM OPERATIONAL',
      color: '#22c55e',
      bgColor: 'rgba(34, 197, 94, 0.15)',
      icon: '✓'
    },
    'degraded': {
      label: 'SYSTEM DEGRADED',
      color: '#f59e0b',
      bgColor: 'rgba(245, 158, 11, 0.15)',
      icon: '⚠'
    },
    'impaired': {
      label: 'SYSTEM IMPAIRED',
      color: '#f97316',
      bgColor: 'rgba(249, 115, 22, 0.15)',
      icon: '⚠'
    },
    'critical': {
      label: 'CRITICAL STATUS',
      color: '#dc2626',
      bgColor: 'rgba(220, 38, 38, 0.15)',
      icon: '🔴'
    }
  }[healthState];
  
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: `${spacing.sectionPadding}px`,
      backgroundColor: statusConfig.bgColor,
      border: `4px solid ${statusConfig.color}`,
      borderRadius: '16px',
      marginBottom: `${spacing.cardSpacing}px`
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: `${spacing.elementMargin}px` }}>
        <div style={{
          fontSize: `${fonts.primaryStatus}px`,
          lineHeight: 1
        }}>
          {statusConfig.icon}
        </div>
        
        <div>
          <div style={{
            fontSize: `${fonts.primaryStatus}px`,
            fontWeight: 700,
            color: statusConfig.color,
            lineHeight: 1.2,
            letterSpacing: '0.02em'
          }}>
            {statusConfig.label}
          </div>
          
          {activeIncidentCount > 0 && (
            <div style={{
              fontSize: `${fonts.secondaryHeader}px`,
              color: '#ffffff',
              marginTop: `${spacing.elementMargin * 0.5}px`,
              lineHeight: 1.3
            }}>
              {activeIncidentCount} Active Incident{activeIncidentCount !== 1 ? 's' : ''}
              {criticalIncidentCount > 0 && (
                <span style={{ color: '#dc2626', marginLeft: `${spacing.elementMargin * 0.5}px` }}>
                  • {criticalIncidentCount} Critical
                </span>
              )}
            </div>
          )}
        </div>
      </div>
      
      <div style={{
        fontSize: `${fonts.primaryStatus * 2}px`,
        fontWeight: 900,
        color: statusConfig.color,
        opacity: 0.3,
        lineHeight: 1
      }}>
        {activeIncidentCount}
      </div>
    </div>
  );
}

/**
 * Large Incident Card - Simplified for distance viewing
 */
interface WallIncidentCardProps {
  incidentId: string;
  severity: 'critical' | 'major' | 'minor' | 'warning';
  location: string;
  description: string;
  detectedAt: number;
  status: string;
  isActive: boolean;
}

export function WallIncidentCard({
  incidentId,
  severity,
  location,
  description,
  detectedAt,
  status,
  isActive
}: WallIncidentCardProps) {
  const { config } = useWallModeConfig();
  const fonts = calculateOptimalFontSizes(config.viewingDistanceMeters);
  const spacing = calculateOptimalSpacing(config.screenSizeInches);
  
  const severityConfig = {
    'critical': { color: '#dc2626', bg: 'rgba(220, 38, 38, 0.15)', border: '#dc2626' },
    'major': { color: '#ea580c', bg: 'rgba(234, 88, 12, 0.15)', border: '#ea580c' },
    'minor': { color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)', border: '#f59e0b' },
    'warning': { color: '#eab308', bg: 'rgba(234, 179, 8, 0.15)', border: '#eab308' }
  }[severity];
  
  const hoursAgo = ((Date.now() - detectedAt) / (1000 * 60 * 60)).toFixed(1);
  
  return (
    <div style={{
      backgroundColor: severityConfig.bg,
      border: `4px solid ${severityConfig.border}`,
      borderRadius: '16px',
      padding: `${spacing.sectionPadding}px`,
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Severity indicator bar */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '12px',
        backgroundColor: severityConfig.color
      }} />
      
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'start',
        marginTop: '12px'
      }}>
        <div style={{ flex: 1 }}>
          {/* Location - Most prominent */}
          <div style={{
            fontSize: `${fonts.primaryStatus}px`,
            fontWeight: 700,
            color: '#ffffff',
            lineHeight: 1.2,
            marginBottom: `${spacing.elementMargin}px`
          }}>
            {location}
          </div>
          
          {/* Description */}
          <div style={{
            fontSize: `${fonts.secondaryHeader}px`,
            color: 'rgba(255, 255, 255, 0.9)',
            lineHeight: 1.4,
            marginBottom: `${spacing.elementMargin}px`
          }}>
            {description}
          </div>
          
          {/* Metadata */}
          <div style={{
            fontSize: `${fonts.bodyText}px`,
            color: 'rgba(255, 255, 255, 0.7)',
            display: 'flex',
            gap: `${spacing.elementMargin}px`,
            alignItems: 'center'
          }}>
            <span>{incidentId}</span>
            <span>•</span>
            <span>{hoursAgo}h ago</span>
            <span>•</span>
            <span style={{
              padding: '4px 12px',
              backgroundColor: isActive ? 'rgba(220, 38, 38, 0.3)' : 'rgba(34, 197, 94, 0.3)',
              borderRadius: '8px',
              textTransform: 'uppercase',
              fontWeight: 600,
              fontSize: `${fonts.smallLabel}px`
            }}>
              {status}
            </span>
          </div>
        </div>
        
        {/* Severity badge */}
        <div style={{
          padding: `${spacing.elementMargin}px ${spacing.elementMargin * 1.5}px`,
          backgroundColor: severityConfig.color,
          borderRadius: '12px',
          fontSize: `${fonts.secondaryHeader}px`,
          fontWeight: 700,
          color: '#ffffff',
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}>
          {severity}
        </div>
      </div>
    </div>
  );
}

/**
 * Metrics Summary Panel - High signal, low complexity
 */
interface MetricsSummaryProps {
  metrics: {
    label: string;
    value: string | number;
    trend?: 'up' | 'down' | 'stable';
    status?: 'good' | 'warning' | 'critical';
  }[];
}

export function MetricsSummary({ metrics }: MetricsSummaryProps) {
  const { config } = useWallModeConfig();
  const fonts = calculateOptimalFontSizes(config.viewingDistanceMeters);
  const spacing = calculateOptimalSpacing(config.screenSizeInches);
  
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: `repeat(${Math.min(metrics.length, 4)}, 1fr)`,
      gap: `${spacing.cardSpacing}px`
    }}>
      {metrics.map((metric, index) => {
        const statusColor = 
          metric.status === 'good' ? '#22c55e' :
          metric.status === 'warning' ? '#f59e0b' :
          metric.status === 'critical' ? '#dc2626' :
          '#6b7280';
        
        const trendIcon = 
          metric.trend === 'up' ? '↗' :
          metric.trend === 'down' ? '↘' :
          '→';
        
        return (
          <div
            key={index}
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              border: `3px solid ${statusColor}`,
              borderRadius: '12px',
              padding: `${spacing.sectionPadding}px`,
              textAlign: 'center'
            }}
          >
            <div style={{
              fontSize: `${fonts.smallLabel}px`,
              color: 'rgba(255, 255, 255, 0.6)',
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              marginBottom: `${spacing.elementMargin * 0.5}px`
            }}>
              {metric.label}
            </div>
            
            <div style={{
              fontSize: `${fonts.primaryStatus}px`,
              fontWeight: 900,
              color: statusColor,
              lineHeight: 1,
              marginBottom: `${spacing.elementMargin * 0.5}px`
            }}>
              {metric.value}
            </div>
            
            {metric.trend && (
              <div style={{
                fontSize: `${fonts.bodyText}px`,
                color: 'rgba(255, 255, 255, 0.5)'
              }}>
                {trendIcon}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Location Status Grid - Simplified spatial overview
 */
interface LocationStatusGridProps {
  locations: {
    id: string;
    name: string;
    status: 'normal' | 'warning' | 'critical' | 'offline';
    deviceCount: number;
    activeIncidents: number;
  }[];
}

export function LocationStatusGrid({ locations }: LocationStatusGridProps) {
  const { config } = useWallModeConfig();
  const fonts = calculateOptimalFontSizes(config.viewingDistanceMeters);
  const spacing = calculateOptimalSpacing(config.screenSizeInches);
  
  // Filter to show only problem locations if configured
  const visibleLocations = config.mapShowOnlyProblems
    ? locations.filter(loc => loc.status !== 'normal')
    : locations;
  
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
      gap: `${spacing.cardSpacing}px`
    }}>
      {visibleLocations.map(location => {
        const statusConfig = {
          'normal': { color: '#22c55e', bg: 'rgba(34, 197, 94, 0.1)', glow: 'none' },
          'warning': { color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.1)', glow: '0 0 20px rgba(245, 158, 11, 0.5)' },
          'critical': { color: '#dc2626', bg: 'rgba(220, 38, 38, 0.1)', glow: '0 0 30px rgba(220, 38, 38, 0.6)' },
          'offline': { color: '#6b7280', bg: 'rgba(107, 114, 128, 0.1)', glow: 'none' }
        }[location.status];
        
        return (
          <div
            key={location.id}
            style={{
              backgroundColor: statusConfig.bg,
              border: `3px solid ${statusConfig.color}`,
              borderRadius: '12px',
              padding: `${spacing.sectionPadding * 0.7}px`,
              boxShadow: statusConfig.glow,
              transition: 'all 0.5s ease'
            }}
          >
            <div style={{
              fontSize: `${fonts.secondaryHeader}px`,
              fontWeight: 700,
              color: '#ffffff',
              marginBottom: `${spacing.elementMargin * 0.5}px`,
              lineHeight: 1.2
            }}>
              {location.name}
            </div>
            
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div style={{
                fontSize: `${fonts.bodyText}px`,
                color: 'rgba(255, 255, 255, 0.7)'
              }}>
                {location.deviceCount} Device{location.deviceCount !== 1 ? 's' : ''}
              </div>
              
              {location.activeIncidents > 0 && (
                <div style={{
                  padding: '4px 12px',
                  backgroundColor: statusConfig.color,
                  borderRadius: '8px',
                  fontSize: `${fonts.bodyText}px`,
                  fontWeight: 700,
                  color: '#ffffff'
                }}>
                  {location.activeIncidents}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * System Overview Layout - Primary wall mode view
 */
export function SystemOverviewLayout() {
  const { config } = useWallModeConfig();
  const spacing = calculateOptimalSpacing(config.screenSizeInches);
  
  // Mock data - in production, fetch from stores
  const systemHealth = 'healthy' as const;
  const activeIncidents = 2;
  const criticalIncidents = 0;
  
  const recentIncidents = [
    {
      incidentId: 'INC-2026-001',
      severity: 'major' as const,
      location: 'Downtown Treatment Plant',
      description: 'Chlorine levels elevated above threshold',
      detectedAt: Date.now() - 3600000,
      status: 'Active',
      isActive: true
    },
    {
      incidentId: 'INC-2026-002',
      severity: 'minor' as const,
      location: 'North Reservoir Station',
      description: 'Communication intermittent',
      detectedAt: Date.now() - 7200000,
      status: 'Monitoring',
      isActive: true
    }
  ];
  
  const metrics = [
    { label: 'System Uptime', value: '99.8%', trend: 'stable' as const, status: 'good' as const },
    { label: 'Active Devices', value: '48/50', trend: 'stable' as const, status: 'good' as const },
    { label: 'Data Quality', value: 'HIGH', trend: 'up' as const, status: 'good' as const },
    { label: 'Response Time', value: '12min', trend: 'down' as const, status: 'good' as const }
  ];
  
  const locations = [
    { id: '1', name: 'Downtown Treatment', status: 'critical' as const, deviceCount: 12, activeIncidents: 1 },
    { id: '2', name: 'North Reservoir', status: 'warning' as const, deviceCount: 8, activeIncidents: 1 },
    { id: '3', name: 'East Distribution', status: 'normal' as const, deviceCount: 15, activeIncidents: 0 },
    { id: '4', name: 'West Pump Station', status: 'normal' as const, deviceCount: 10, activeIncidents: 0 }
  ];
  
  return (
    <div style={{
      padding: `${spacing.sectionPadding}px`,
      backgroundColor: '#0f172a',
      minHeight: '100vh',
      color: '#ffffff'
    }}>
      {/* Global Status */}
      <GlobalSystemStatus
        healthState={systemHealth}
        activeIncidentCount={activeIncidents}
        criticalIncidentCount={criticalIncidents}
      />
      
      {/* Metrics Summary */}
      <MetricsSummary metrics={metrics} />
      
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: `${spacing.cardSpacing}px`,
        marginTop: `${spacing.cardSpacing}px`
      }}>
        {/* Recent Incidents */}
        <div>
          <h2 style={{
            fontSize: `${calculateOptimalFontSizes(config.viewingDistanceMeters).secondaryHeader}px`,
            fontWeight: 600,
            color: 'rgba(255, 255, 255, 0.9)',
            marginBottom: `${spacing.elementMargin}px`,
            textTransform: 'uppercase',
            letterSpacing: '0.05em'
          }}>
            Active Incidents
          </h2>
          
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: `${spacing.cardSpacing}px`
          }}>
            {recentIncidents.map(incident => (
              <WallIncidentCard key={incident.incidentId} {...incident} />
            ))}
          </div>
        </div>
        
        {/* Location Status */}
        <div>
          <h2 style={{
            fontSize: `${calculateOptimalFontSizes(config.viewingDistanceMeters).secondaryHeader}px`,
            fontWeight: 600,
            color: 'rgba(255, 255, 255, 0.9)',
            marginBottom: `${spacing.elementMargin}px`,
            textTransform: 'uppercase',
            letterSpacing: '0.05em'
          }}>
            Location Status
          </h2>
          
          <LocationStatusGrid locations={locations} />
        </div>
      </div>
      
      {/* Timestamp footer */}
      <div style={{
        position: 'fixed',
        bottom: `${spacing.elementMargin}px`,
        right: `${spacing.sectionPadding}px`,
        fontSize: `${calculateOptimalFontSizes(config.viewingDistanceMeters).bodyText}px`,
        color: 'rgba(255, 255, 255, 0.4)'
      }}>
        Last Updated: {new Date().toLocaleTimeString()}
      </div>
    </div>
  );
}
