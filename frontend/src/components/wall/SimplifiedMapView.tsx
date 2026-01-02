/**
 * Simplified Map View for Wall Mode
 * 
 * Optimized for passive monitoring on large displays
 * - Auto-cycling through affected regions
 * - Emphasis on problem areas only
 * - Restrained visual effects (glow, outline, contrast)
 * - Minimal interaction required
 */

import React, { useEffect, useState } from 'react';
import {
  useWallModeConfig,
  calculateOptimalFontSizes,
  calculateOptimalSpacing
} from '../../utils/wallMode';

interface MapLocation {
  id: string;
  name: string;
  coordinates: { x: number; y: number };
  status: 'normal' | 'warning' | 'critical' | 'offline';
  deviceCount: number;
  activeIncidents: number;
}

interface SimplifiedMapViewProps {
  locations: MapLocation[];
  focusedRegionId?: string;
}

export function SimplifiedMapView({ locations, focusedRegionId }: SimplifiedMapViewProps) {
  const { config } = useWallModeConfig();
  const fonts = calculateOptimalFontSizes(config.viewingDistanceMeters);
  const spacing = calculateOptimalSpacing(config.screenSizeInches);
  
  const [currentRegionIndex, setCurrentRegionIndex] = useState(0);
  
  // Filter to problem locations if configured
  const visibleLocations = config.mapShowOnlyProblems
    ? locations.filter(loc => loc.status !== 'normal')
    : locations;
  
  // Auto-cycle through regions
  useEffect(() => {
    if (config.mapBehavior === 'auto-cycle-regions' && visibleLocations.length > 1) {
      const interval = setInterval(() => {
        setCurrentRegionIndex(prev => (prev + 1) % visibleLocations.length);
      }, config.mapCycleIntervalSeconds * 1000);
      
      return () => clearInterval(interval);
    }
  }, [config.mapBehavior, config.mapCycleIntervalSeconds, visibleLocations.length]);
  
  const getLocationStyle = (location: MapLocation, isFocused: boolean) => {
    const statusConfig = {
      'normal': { 
        color: '#22c55e', 
        bg: 'rgba(34, 197, 94, 0.2)',
        glow: 'none',
        pulseColor: 'rgba(34, 197, 94, 0.5)'
      },
      'warning': { 
        color: '#f59e0b', 
        bg: 'rgba(245, 158, 11, 0.2)',
        glow: '0 0 40px rgba(245, 158, 11, 0.6)',
        pulseColor: 'rgba(245, 158, 11, 0.6)'
      },
      'critical': { 
        color: '#dc2626', 
        bg: 'rgba(220, 38, 38, 0.2)',
        glow: '0 0 60px rgba(220, 38, 38, 0.8)',
        pulseColor: 'rgba(220, 38, 38, 0.8)'
      },
      'offline': { 
        color: '#6b7280', 
        bg: 'rgba(107, 114, 128, 0.2)',
        glow: 'none',
        pulseColor: 'rgba(107, 114, 128, 0.5)'
      }
    }[location.status];
    
    const baseStyle = {
      position: 'absolute' as const,
      left: `${location.coordinates.x}%`,
      top: `${location.coordinates.y}%`,
      transform: 'translate(-50%, -50%)',
      transition: 'all 0.8s ease-in-out'
    };
    
    if (isFocused) {
      return {
        ...baseStyle,
        scale: '1.3',
        zIndex: 10
      };
    }
    
    return baseStyle;
  };
  
  const getHighlightStyle = (location: MapLocation) => {
    const statusConfig = {
      'normal': { color: '#22c55e', size: 60 },
      'warning': { color: '#f59e0b', size: 80 },
      'critical': { color: '#dc2626', size: 100 },
      'offline': { color: '#6b7280', size: 60 }
    }[location.status];
    
    switch (config.mapHighlightStyle) {
      case 'glow':
        return {
          filter: `drop-shadow(0 0 ${statusConfig.size * 0.5}px ${statusConfig.color})`
        };
      
      case 'outline':
        return {
          border: `4px solid ${statusConfig.color}`,
          boxShadow: `0 0 0 8px rgba(255, 255, 255, 0.1)`
        };
      
      case 'contrast':
        return {
          backgroundColor: statusConfig.color,
          color: '#ffffff'
        };
      
      default:
        return {};
    }
  };
  
  // Focus on current region in auto-cycle
  const focusedLocation = focusedRegionId
    ? visibleLocations.find(loc => loc.id === focusedRegionId)
    : visibleLocations[currentRegionIndex];
  
  return (
    <div style={{
      position: 'relative',
      width: '100%',
      height: '100vh',
      backgroundColor: '#0f172a',
      overflow: 'hidden'
    }}>
      {/* Map background (simplified) */}
      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: '90%',
        height: '90%',
        backgroundColor: 'rgba(30, 41, 59, 0.5)',
        borderRadius: '24px',
        border: '2px solid rgba(148, 163, 184, 0.3)'
      }}>
        {/* Grid overlay */}
        <svg
          width="100%"
          height="100%"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            opacity: 0.1
          }}
        >
          <defs>
            <pattern
              id="grid"
              width="100"
              height="100"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 100 0 L 0 0 0 100"
                fill="none"
                stroke="rgba(255, 255, 255, 0.3)"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
        
        {/* Location markers */}
        {visibleLocations.map(location => {
          const isFocused = location.id === focusedLocation?.id;
          const statusConfig = {
            'normal': { color: '#22c55e', size: 60 },
            'warning': { color: '#f59e0b', size: 80 },
            'critical': { color: '#dc2626', size: 100 },
            'offline': { color: '#6b7280', size: 60 }
          }[location.status];
          
          return (
            <div
              key={location.id}
              style={getLocationStyle(location, isFocused)}
            >
              {/* Pulse animation for problem areas */}
              {(location.status === 'warning' || location.status === 'critical') && (
                <div
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: `${statusConfig.size * 2}px`,
                    height: `${statusConfig.size * 2}px`,
                    borderRadius: '50%',
                    backgroundColor: statusConfig.color,
                    opacity: 0.3,
                    animation: 'pulse 2s ease-in-out infinite'
                  }}
                />
              )}
              
              {/* Location marker */}
              <div
                style={{
                  width: `${statusConfig.size}px`,
                  height: `${statusConfig.size}px`,
                  borderRadius: '50%',
                  backgroundColor: statusConfig.color,
                  border: '4px solid rgba(255, 255, 255, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: `${statusConfig.size * 0.4}px`,
                  fontWeight: 900,
                  color: '#ffffff',
                  position: 'relative',
                  zIndex: 1,
                  ...getHighlightStyle(location)
                }}
              >
                {location.activeIncidents || ''}
              </div>
              
              {/* Location label (always shown for focused) */}
              {isFocused && (
                <div
                  style={{
                    position: 'absolute',
                    top: `${statusConfig.size + 20}px`,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    whiteSpace: 'nowrap',
                    textAlign: 'center'
                  }}
                >
                  <div style={{
                    fontSize: `${fonts.secondaryHeader}px`,
                    fontWeight: 700,
                    color: '#ffffff',
                    marginBottom: `${spacing.elementMargin * 0.5}px`,
                    textShadow: '0 2px 8px rgba(0, 0, 0, 0.8)'
                  }}>
                    {location.name}
                  </div>
                  
                  <div style={{
                    fontSize: `${fonts.bodyText}px`,
                    color: 'rgba(255, 255, 255, 0.8)',
                    textShadow: '0 2px 8px rgba(0, 0, 0, 0.8)'
                  }}>
                    {location.deviceCount} Devices • {location.activeIncidents} Incident{location.activeIncidents !== 1 ? 's' : ''}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      
      {/* Status legend */}
      <div style={{
        position: 'absolute',
        bottom: `${spacing.sectionPadding}px`,
        left: `${spacing.sectionPadding}px`,
        display: 'flex',
        gap: `${spacing.cardSpacing}px`,
        padding: `${spacing.elementMargin}px ${spacing.sectionPadding}px`,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        borderRadius: '12px',
        backdropFilter: 'blur(10px)'
      }}>
        {[
          { status: 'Critical', color: '#dc2626', count: visibleLocations.filter(l => l.status === 'critical').length },
          { status: 'Warning', color: '#f59e0b', count: visibleLocations.filter(l => l.status === 'warning').length },
          { status: 'Normal', color: '#22c55e', count: visibleLocations.filter(l => l.status === 'normal').length }
        ].map(item => (
          <div
            key={item.status}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: `${spacing.elementMargin * 0.5}px`
            }}
          >
            <div style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: item.color,
              border: '2px solid rgba(255, 255, 255, 0.3)'
            }} />
            
            <div style={{
              fontSize: `${fonts.bodyText}px`,
              color: '#ffffff',
              fontWeight: 600
            }}>
              {item.status}: {item.count}
            </div>
          </div>
        ))}
      </div>
      
      {/* Auto-cycle indicator */}
      {config.mapBehavior === 'auto-cycle-regions' && visibleLocations.length > 1 && (
        <div style={{
          position: 'absolute',
          top: `${spacing.sectionPadding}px`,
          right: `${spacing.sectionPadding}px`,
          display: 'flex',
          alignItems: 'center',
          gap: `${spacing.elementMargin}px`,
          padding: `${spacing.elementMargin}px ${spacing.sectionPadding}px`,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          borderRadius: '12px',
          backdropFilter: 'blur(10px)'
        }}>
          <div style={{
            width: '12px',
            height: '12px',
            borderRadius: '50%',
            backgroundColor: '#3b82f6',
            animation: 'pulse 1.5s ease-in-out infinite'
          }} />
          
          <div style={{
            fontSize: `${fonts.bodyText}px`,
            color: 'rgba(255, 255, 255, 0.9)'
          }}>
            Auto-cycling regions
          </div>
        </div>
      )}
      
      <style>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 0.3;
            transform: translate(-50%, -50%) scale(1);
          }
          50% {
            opacity: 0;
            transform: translate(-50%, -50%) scale(2);
          }
        }
      `}</style>
    </div>
  );
}
