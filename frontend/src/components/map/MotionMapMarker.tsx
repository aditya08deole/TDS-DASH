/**
 * Motion-Enhanced Map Marker
 * Uses React-Leaflet and Anime.js
 */

import React, { useEffect, useRef } from 'react';
import { Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { 
  animateMarkerSelection, 
  animateMarkerDeselection, 
  startCriticalMarkerPulse, 
  stopMarkerPulse 
} from '../../services/motion/mapMotion';
import { SeverityLevel } from '../../services/motion/severityMotion';

interface MotionMapMarkerProps {
  position: [number, number];
  id: string;
  severity?: SeverityLevel;
  isSelected?: boolean;
  onClick?: () => void;
  iconUrl?: string; // Optional custom icon
}

export const MotionMapMarker: React.FC<MotionMapMarkerProps> = ({
  position,
  id,
  severity = 'minor',
  isSelected = false,
  onClick,
  iconUrl
}) => {
  const markerRef = useRef<L.Marker>(null);
  const map = useMap();

  // Create a custom DivIcon to allow CSS/Anime.js manipulation
  // We use a stable ref for the icon to prevent re-creation on every render
  const iconRef = useRef(
    L.divIcon({
      className: `motion-marker-icon marker-${id}`,
      html: `<div class="marker-inner severity-${severity}"></div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    })
  );

  // Update icon class when severity changes
  useEffect(() => {
    if (markerRef.current) {
      const el = markerRef.current.getElement();
      if (el) {
        const inner = el.querySelector('.marker-inner');
        if (inner) {
          inner.className = `marker-inner severity-${severity}`;
        }
      }
    }
  }, [severity]);

  // Handle Selection Animation
  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;

    const el = marker.getElement();
    if (!el) return;

    if (isSelected) {
      animateMarkerSelection(el);
      // Ensure selected marker is on top
      el.style.zIndex = '1000';
    } else {
      animateMarkerDeselection(el);
      el.style.zIndex = '';
    }
  }, [isSelected]);

  // Handle Critical Pulse
  useEffect(() => {
    const marker = markerRef.current;
    if (!marker) return;

    const el = marker.getElement();
    if (!el) return;

    // Only pulse if critical or emergency AND NOT selected (selection has its own state)
    // Or maybe pulse even if selected? The prompt says "Critical locations may use restrained... pulsing"
    // Let's allow pulse, but maybe selection overrides it visually.
    
    if (severity === 'critical' || severity === 'emergency') {
      const innerEl = el.querySelector('.marker-inner') as HTMLElement;
      if (innerEl) {
        startCriticalMarkerPulse(innerEl);
      }
    } else {
      const innerEl = el.querySelector('.marker-inner') as HTMLElement;
      if (innerEl) {
        stopMarkerPulse(innerEl);
      }
    }

    return () => {
      const innerEl = el.querySelector('.marker-inner') as HTMLElement;
      if (innerEl) stopMarkerPulse(innerEl);
    };
  }, [severity]);

  return (
    <Marker
      ref={markerRef}
      position={position}
      icon={iconRef.current}
      eventHandlers={{
        click: (e) => {
          L.DomEvent.stopPropagation(e);
          onClick?.();
        }
      }}
    />
  );
};
