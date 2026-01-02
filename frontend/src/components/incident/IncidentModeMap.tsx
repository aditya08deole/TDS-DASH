/**
 * Incident Mode Map View
 * 
 * Specialized map display for incident mode.
 * Auto-focuses on affected locations, hides non-critical information.
 */

import React, { useMemo } from 'react';
import { MapPin, AlertTriangle, Navigation } from 'lucide-react';
import { useIncidentModeStore, useEmergencySummary } from '../../store/useIncidentModeStore';

interface IncidentModeMapProps {
  onLocationFocus?: (locationId: string) => void;
}

export function IncidentModeMap({ onLocationFocus }: IncidentModeMapProps) {
  const { mode, config } = useIncidentModeStore();
  const summary = useEmergencySummary();
  
  if (!mode?.isActive) return null;
  
  const affectedLocation = summary?.whereIsIt;
  
  // Calculate map bounds to show affected area
  const mapBounds = useMemo(() => {
    if (!affectedLocation?.coordinates) return null;
    
    const [lon, lat] = affectedLocation.coordinates;
    const radius = affectedLocation.affectedRadius || 2000; // meters
    
    // Simple bounding box calculation
    const latOffset = (radius / 111000); // ~111km per degree latitude
    const lonOffset = (radius / (111000 * Math.cos(lat * Math.PI / 180)));
    
    return {
      north: lat + latOffset,
      south: lat - latOffset,
      east: lon + lonOffset,
      west: lon - lonOffset,
      center: [lon, lat] as [number, number],
      zoom: 13
    };
  }, [affectedLocation]);
  
  const shouldPulse = config.usePulsing && summary?.howSevere.level === 'emergency';
  
  return (
    <div className="h-full bg-gray-900 relative">
      {/* Map header */}
      <div className="absolute top-0 left-0 right-0 z-10 bg-gray-800/95 px-4 py-3 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-blue-400" />
            <span className="text-white font-medium">
              Incident Location View
            </span>
          </div>
          
          {affectedLocation && (
            <button
              onClick={() => {
                if (affectedLocation.coordinates && onLocationFocus) {
                  // TODO: Implement map focus
                  console.log('Focus on:', affectedLocation.coordinates);
                }
              }}
              className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-sm rounded transition-colors"
            >
              <Navigation className="w-4 h-4" />
              Center on Incident
            </button>
          )}
        </div>
      </div>
      
      {/* Map placeholder with affected area indicator */}
      <div className="h-full pt-14 flex items-center justify-center">
        {affectedLocation ? (
          <div className="text-center">
            {/* Pulsing location indicator */}
            <div className="relative inline-block mb-4">
              <div 
                className={`
                  w-32 h-32 rounded-full flex items-center justify-center
                  ${summary?.howSevere.level === 'emergency' 
                    ? 'bg-red-600/30 border-4 border-red-500' 
                    : 'bg-orange-600/30 border-4 border-orange-500'
                  }
                  ${shouldPulse ? 'animate-pulse-slow' : ''}
                `}
              >
                <AlertTriangle className="w-16 h-16 text-white" />
              </div>
              
              {/* Ripple effect */}
              {shouldPulse && (
                <div className="absolute inset-0 rounded-full border-4 border-red-500/50 animate-ping" />
              )}
            </div>
            
            <div className="text-white space-y-2">
              <div className="text-2xl font-bold">
                {affectedLocation.locationName}
              </div>
              <div className="text-gray-300 text-lg">
                {affectedLocation.physicalContext}
              </div>
              {affectedLocation.affectedRadius && (
                <div className="text-gray-400 text-sm">
                  Affected radius: {Math.round(affectedLocation.affectedRadius / 1000)} km
                </div>
              )}
              {affectedLocation.coordinates && (
                <div className="text-gray-500 text-xs font-mono">
                  {affectedLocation.coordinates[1].toFixed(4)}, {affectedLocation.coordinates[0].toFixed(4)}
                </div>
              )}
            </div>
            
            {/* Integration note */}
            <div className="mt-6 text-gray-400 text-sm">
              Map integration would show affected area on interactive map
            </div>
          </div>
        ) : (
          <div className="text-gray-400 text-center">
            <MapPin className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <div>No location data available</div>
          </div>
        )}
      </div>
      
      {/* Affected devices overlay */}
      {mode.affectedDeviceIds.length > 0 && (
        <div className="absolute bottom-4 left-4 right-4 bg-gray-800/95 rounded-lg p-4 border border-gray-700">
          <div className="text-gray-400 text-xs uppercase tracking-wide font-semibold mb-2">
            Affected Devices ({mode.affectedDeviceIds.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {mode.affectedDeviceIds.slice(0, 10).map((deviceId) => (
              <div 
                key={deviceId}
                className="px-3 py-1 bg-gray-700 rounded text-white text-sm"
              >
                {deviceId}
              </div>
            ))}
            {mode.affectedDeviceIds.length > 10 && (
              <div className="px-3 py-1 bg-gray-700 rounded text-gray-400 text-sm">
                +{mode.affectedDeviceIds.length - 10} more
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Incident Mode Device List
 * 
 * Shows only devices involved in the incident
 */
export function IncidentModeDeviceList() {
  const { mode } = useIncidentModeStore();
  const summary = useEmergencySummary();
  
  if (!mode?.isActive) return null;
  
  // TODO: Get actual device data from store
  const affectedDevices = mode.affectedDeviceIds.map(id => ({
    id,
    name: `Device ${id}`,
    status: 'critical',
    lastValue: 'N/A'
  }));
  
  return (
    <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
      <div className="text-gray-400 text-xs uppercase tracking-wide font-semibold mb-3">
        Incident-Related Devices Only
      </div>
      
      {affectedDevices.length === 0 ? (
        <div className="text-gray-500 text-sm py-4 text-center">
          No specific devices identified for this incident
        </div>
      ) : (
        <div className="space-y-2">
          {affectedDevices.map((device) => (
            <div 
              key={device.id}
              className="flex items-center justify-between p-3 bg-gray-700/50 rounded hover:bg-gray-700 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse-slow" />
                <div>
                  <div className="text-white font-medium">{device.name}</div>
                  <div className="text-gray-400 text-xs">{device.id}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm text-gray-300">{device.lastValue}</div>
                <div className="text-xs text-red-400">{device.status}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
