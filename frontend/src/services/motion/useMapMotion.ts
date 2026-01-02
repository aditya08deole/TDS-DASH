/**
 * React Hooks for Map Motion
 */

import { useState, useCallback } from 'react';
import L from 'leaflet';
import { animateMapFocus, animateMapToBounds } from './mapMotion';

/**
 * Hook for managing map focus state
 */
export function useMapFocus() {
  const [focusTarget, setFocusTarget] = useState<[number, number] | null>(null);
  const [focusZoom, setFocusZoom] = useState<number>(15);

  const focusOnLocation = useCallback((position: [number, number], zoom: number = 15) => {
    setFocusTarget(position);
    setFocusZoom(zoom);
  }, []);

  const clearFocus = useCallback(() => {
    setFocusTarget(null);
  }, []);

  return { focusTarget, focusZoom, focusOnLocation, clearFocus };
}

/**
 * Hook for managing map selection state
 */
export function useMapSelection() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isSpotlightActive, setIsSpotlightActive] = useState(false);

  const selectItem = useCallback((id: string, enableSpotlight: boolean = true) => {
    setSelectedId(id);
    setIsSpotlightActive(enableSpotlight);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedId(null);
    setIsSpotlightActive(false);
  }, []);

  return { selectedId, isSpotlightActive, selectItem, clearSelection };
}

/**
 * Hook for automatic incident focus
 */
export function useIncidentFocus(
  incidents: Array<{ id: string; severity: string; position: [number, number] }>,
  autoFocusCritical: boolean = true
) {
  const { focusTarget, focusZoom, focusOnLocation } = useMapFocus();
  const { selectedId, isSpotlightActive, selectItem, clearSelection } = useMapSelection();

  const handleIncidentClick = useCallback((incidentId: string) => {
    const incident = incidents.find(i => i.id === incidentId);
    if (incident) {
      focusOnLocation(incident.position, 16);
      selectItem(incidentId, incident.severity === 'critical' || incident.severity === 'emergency');
    }
  }, [incidents, focusOnLocation, selectItem]);

  // Auto-focus on new critical incidents
  const focusOnCriticalIncident = useCallback((incidentId: string) => {
    const incident = incidents.find(i => i.id === incidentId);
    if (incident && (incident.severity === 'critical' || incident.severity === 'emergency')) {
      focusOnLocation(incident.position, 16);
      selectItem(incidentId, true);
    }
  }, [incidents, focusOnLocation, selectItem]);

  return {
    focusTarget,
    focusZoom,
    selectedId,
    isSpotlightActive,
    handleIncidentClick,
    focusOnCriticalIncident,
    clearSelection
  };
}
