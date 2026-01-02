/**
 * Motion Map Effect Controller
 * Handles Smart Focus and Spotlight effects
 */

import React, { useEffect } from 'react';
import { useMap } from 'react-leaflet';
import { animateMapFocus, setMapSpotlightMode } from '../../services/motion/mapMotion';

interface MotionMapEffectProps {
  focusTarget?: [number, number] | null;
  focusZoom?: number;
  isSpotlightActive?: boolean;
}

export const MotionMapEffect: React.FC<MotionMapEffectProps> = ({
  focusTarget,
  focusZoom = 15,
  isSpotlightActive = false
}) => {
  const map = useMap();

  // Handle Smart Focus
  useEffect(() => {
    if (focusTarget) {
      animateMapFocus(map, focusTarget, focusZoom);
    }
  }, [focusTarget, focusZoom, map]);

  // Handle Spotlight Mode (Dimming background)
  useEffect(() => {
    const container = map.getContainer();
    setMapSpotlightMode(container, isSpotlightActive);
  }, [isSpotlightActive, map]);

  return null;
};
