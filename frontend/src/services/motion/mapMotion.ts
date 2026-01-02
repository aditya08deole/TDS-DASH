/**
 * Map Interaction & Spatial Attention Motion System
 * "Where" before "What" - Orientation and Clarity
 */

import anime from 'animejs';
import L from 'leaflet';

export interface MapMotionConfig {
  enableMotion: boolean;
  focusConfig: {
    duration: number;
    easing: string;
    padding: [number, number];
  };
  selectionConfig: {
    rippleDuration: number;
    scaleDuration: number;
  };
  spotlightConfig: {
    opacity: number; // Opacity of non-focused areas
    duration: number;
  };
}

export const DEFAULT_MAP_MOTION_CONFIG: MapMotionConfig = {
  enableMotion: true,
  focusConfig: {
    duration: 1500, // Slower, smoother pan
    easing: 'easeInOutQuad',
    padding: [50, 50]
  },
  selectionConfig: {
    rippleDuration: 800,
    scaleDuration: 300
  },
  spotlightConfig: {
    opacity: 0.4,
    duration: 600
  }
};

/**
 * Animate Map Focus (Smart Focus)
 * Smoothly pans and zooms to target location
 * Note: Leaflet has built-in flyTo, but we can wrap it or enhance it
 */
export function animateMapFocus(
  map: L.Map,
  center: L.LatLngExpression,
  zoom: number,
  config: MapMotionConfig = DEFAULT_MAP_MOTION_CONFIG
): void {
  if (!config.enableMotion) {
    map.setView(center, zoom);
    return;
  }

  // Use Leaflet's native flyTo for best map tile handling, 
  // but configured to match our motion principles
  map.flyTo(center, zoom, {
    animate: true,
    duration: config.focusConfig.duration / 1000, // Leaflet uses seconds
    easeLinearity: 0.25, // Smooth curve
    noMoveStart: false
  });
}

/**
 * Animate Device Selection (Ripple & Elevation)
 * Applies to the marker DOM element
 */
export function animateMarkerSelection(
  element: HTMLElement,
  config: MapMotionConfig = DEFAULT_MAP_MOTION_CONFIG
): void {
  if (!config.enableMotion) return;

  // 1. Elevation/Scale (Brief emphasis)
  anime({
    targets: element,
    scale: [1, 1.2, 1.1], // Slight permanent elevation while selected
    translateY: [0, -5],
    duration: config.selectionConfig.scaleDuration,
    easing: 'easeOutCubic'
  });

  // 2. Ripple Effect (Create temporary element)
  const ripple = document.createElement('div');
  ripple.className = 'map-marker-ripple';
  element.appendChild(ripple);

  anime({
    targets: ripple,
    scale: [0.5, 2.5],
    opacity: [0.8, 0],
    borderWidth: ['2px', '0px'],
    duration: config.selectionConfig.rippleDuration,
    easing: 'easeOutQuad',
    complete: () => {
      if (ripple.parentNode) ripple.parentNode.removeChild(ripple);
    }
  });
}

/**
 * Animate Marker Deselection
 */
export function animateMarkerDeselection(
  element: HTMLElement,
  config: MapMotionConfig = DEFAULT_MAP_MOTION_CONFIG
): void {
  if (!config.enableMotion) return;

  anime({
    targets: element,
    scale: 1,
    translateY: 0,
    duration: 200,
    easing: 'easeOutQuad'
  });
}

/**
 * Apply Spotlight Effect (De-emphasize map context)
 * This usually targets a map pane or overlay
 */
export function setMapSpotlightMode(
  mapContainer: HTMLElement,
  active: boolean,
  config: MapMotionConfig = DEFAULT_MAP_MOTION_CONFIG
): void {
  if (!config.enableMotion) return;

  // We assume there's a backdrop or we manipulate the tile pane opacity
  // A better approach for "spotlight" on a map is often an SVG overlay with a hole,
  // but simple desaturation/dimming of the base map works well for attention.
  
  const tilePane = mapContainer.querySelector('.leaflet-tile-pane') as HTMLElement;
  if (!tilePane) return;

  anime({
    targets: tilePane,
    filter: active ? ['grayscale(0%)', 'grayscale(80%)'] : ['grayscale(80%)', 'grayscale(0%)'],
    opacity: active ? [1, config.spotlightConfig.opacity] : [config.spotlightConfig.opacity, 1],
    duration: config.spotlightConfig.duration,
    easing: 'easeInOutQuad'
  });
}

/**
 * Critical Incident Pulse (State Encoding)
 * Continuous subtle pulse for critical markers
 */
export function startCriticalMarkerPulse(
  element: HTMLElement
): anime.AnimeInstance {
  // Stop any existing animation on this element
  anime.remove(element);

  return anime({
    targets: element,
    boxShadow: [
      '0 0 0 0 rgba(244, 67, 54, 0.4)',
      '0 0 0 10px rgba(244, 67, 54, 0)'
    ],
    duration: 2000,
    loop: true,
    easing: 'easeOutSine'
  });
}

export function stopMarkerPulse(element: HTMLElement): void {
  anime.remove(element);
  // Reset style
  element.style.boxShadow = '';
}

/**
 * Cluster Expansion Animation
 * Smooth transition when markers decluster
 */
export function animateClusterExpansion(
  markers: Array<{ element: HTMLElement; from: L.LatLng; to: L.LatLng }>,
  config: MapMotionConfig = DEFAULT_MAP_MOTION_CONFIG
): void {
  if (!config.enableMotion) return;

  markers.forEach(({ element, from, to }) => {
    // Calculate pixel offset for smooth transition
    const deltaX = (to.lng - from.lng) * 100; // Approximate pixel conversion
    const deltaY = (to.lat - from.lat) * 100;

    // Animate from cluster position to final position
    anime({
      targets: element,
      translateX: [0, deltaX, 0],
      translateY: [0, -deltaY, 0],
      opacity: [0.5, 1],
      scale: [0.8, 1],
      duration: 600,
      easing: 'easeOutCubic',
      delay: anime.stagger(50) // Stagger for visual tracking
    });
  });
}

/**
 * Cluster Collapse Animation
 * Smooth transition when markers cluster
 */
export function animateClusterCollapse(
  markers: Array<{ element: HTMLElement; clusterCenter: L.LatLng }>,
  config: MapMotionConfig = DEFAULT_MAP_MOTION_CONFIG
): void {
  if (!config.enableMotion) return;

  markers.forEach(({ element }) => {
    anime({
      targets: element,
      scale: [1, 0.6],
      opacity: [1, 0],
      duration: 400,
      easing: 'easeInCubic'
    });
  });
}

/**
 * Animate Map Bounds (for multi-incident view)
 */
export function animateMapToBounds(
  map: L.Map,
  bounds: L.LatLngBounds,
  config: MapMotionConfig = DEFAULT_MAP_MOTION_CONFIG
): void {
  if (!config.enableMotion) {
    map.fitBounds(bounds);
    return;
  }

  map.flyToBounds(bounds, {
    animate: true,
    duration: config.focusConfig.duration / 1000,
    padding: config.focusConfig.padding as [number, number],
    maxZoom: 16
  });
}
