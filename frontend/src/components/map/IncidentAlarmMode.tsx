import React, { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import { useIncidentStore } from '../../store/useIncidentStore';
import L from 'leaflet';

/**
 * Incident Alarm Mode for Map
 * Transforms map into emergency decision surface
 * - Auto-centers on most severe incident
 * - Emphasizes affected locations
 * - De-emphasizes normal areas
 */

export const IncidentAlarmMode: React.FC = () => {
  const map = useMap();
  const { systemState, focusedIncidentId } = useIncidentStore();
  const hasAlarmedRef = useRef(false);
  
  useEffect(() => {
    if (systemState.mode === 'normal') {
      hasAlarmedRef.current = false;
      return;
    }
    
    // Focus on most severe incident (only once when entering alarm mode)
    if (!hasAlarmedRef.current && systemState.summary.mostSevere) {
      const incident = systemState.summary.mostSevere;
      if (incident.coordinates) {
        map.flyTo(incident.coordinates, 14, {
          duration: 1.5,
          easeLinearity: 0.25
        });
        hasAlarmedRef.current = true;
      }
    }
    
    // Re-focus if operator selects different incident
    if (focusedIncidentId) {
      const incident = systemState.activeIncidents.find(i => i.id === focusedIncidentId);
      if (incident?.coordinates) {
        map.flyTo(incident.coordinates, 15, {
          duration: 1.0
        });
      }
    }
  }, [systemState.mode, systemState.summary.mostSevere, focusedIncidentId, map]);
  
  // Add pulsing effect to incident locations
  useEffect(() => {
    if (systemState.mode === 'normal') return;
    
    const style = document.createElement('style');
    style.innerHTML = `
      .incident-marker-pulse {
        animation: incident-pulse 2s ease-in-out infinite;
      }
      
      @keyframes incident-pulse {
        0%, 100% {
          box-shadow: 0 0 0 0 rgba(220, 38, 38, 0.7);
        }
        50% {
          box-shadow: 0 0 0 15px rgba(220, 38, 38, 0);
        }
      }
      
      .incident-marker-glow {
        filter: drop-shadow(0 0 8px rgba(220, 38, 38, 0.8));
      }
    `;
    document.head.appendChild(style);
    
    return () => {
      document.head.removeChild(style);
    };
  }, [systemState.mode]);
  
  return null;
};

/**
 * Enhanced Device Marker for Incident Mode
 * Adds visual emphasis during emergencies
 */

interface EmergencyMarkerProps {
  position: [number, number];
  severity: 'normal' | 'degraded' | 'critical' | 'emergency';
  deviceName: string;
  hasIncident: boolean;
}

export const EmergencyMarker: React.FC<EmergencyMarkerProps> = ({
  position,
  severity,
  deviceName,
  hasIncident
}) => {
  const map = useMap();
  const markerRef = useRef<L.Marker | null>(null);
  
  useEffect(() => {
    if (!map) return;
    
    const getMarkerIcon = () => {
      const colors = {
        emergency: '#7f1d1d',
        critical: '#dc2626',
        degraded: '#f59e0b',
        normal: '#10b981'
      };
      
      const color = colors[severity];
      const pulseClass = hasIncident && (severity === 'critical' || severity === 'emergency') 
        ? 'incident-marker-pulse incident-marker-glow' 
        : '';
      
      return L.divIcon({
        html: `
          <div class="${pulseClass}" style="
            width: ${hasIncident ? '24px' : '16px'};
            height: ${hasIncident ? '24px' : '16px'};
            background-color: ${color};
            border: ${hasIncident ? '3px' : '2px'} solid white;
            border-radius: 50%;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
            transition: all 0.3s;
          "></div>
        `,
        className: '',
        iconSize: [hasIncident ? 24 : 16, hasIncident ? 24 : 16],
        iconAnchor: [hasIncident ? 12 : 8, hasIncident ? 12 : 8]
      });
    };
    
    const marker = L.marker(position, {
      icon: getMarkerIcon(),
      zIndexOffset: hasIncident ? 1000 : 0
    }).addTo(map);
    
    marker.bindPopup(`
      <div style="font-family: system-ui, sans-serif;">
        <strong style="font-size: 14px;">${deviceName}</strong><br/>
        <span style="font-size: 12px; color: ${severity === 'normal' ? '#10b981' : '#dc2626'};">
          ${severity.toUpperCase()}
        </span>
      </div>
    `);
    
    markerRef.current = marker;
    
    return () => {
      map.removeLayer(marker);
    };
  }, [map, position, severity, deviceName, hasIncident]);
  
  return null;
};
