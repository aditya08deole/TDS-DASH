/**
 * Wall Mode State Management
 * 
 * Dedicated presentation state for large-screen control room displays (55-75")
 * Optimized for passive monitoring from several meters away
 * 
 * Design Principles:
 * - Instant situational awareness
 * - Minimal interaction required
 * - Very large, legible typography
 * - Calm, predictable transitions
 * - Shared visibility for multiple observers
 */

import create from 'zustand';
import { persist } from 'zustand/middleware';

export type WallModeLayout = 
  | 'system-overview'      // Global health + incident summary + map
  | 'incident-focus'       // Large incident cards with details
  | 'map-focus'            // Full-screen map with critical areas
  | 'metrics-dashboard'    // High-signal metrics and trends
  | 'alert-board';         // Recent alerts and responses

export type MapBehavior = 
  | 'static'               // Fixed view
  | 'auto-cycle-regions'   // Rotate through affected regions
  | 'auto-cycle-incidents' // Rotate through incident locations
  | 'smart-focus';         // Focus on most critical area

export type TransitionStyle = 
  | 'fade'
  | 'slide'
  | 'zoom'
  | 'none';

export interface WallModeConfig {
  // Display settings
  enabled: boolean;
  screenSizeInches: number;
  viewingDistanceMeters: number;
  
  // Layout
  currentLayout: WallModeLayout;
  layoutRotation: WallModeLayout[];
  rotationEnabled: boolean;
  rotationIntervalSeconds: number;
  
  // Map behavior
  mapBehavior: MapBehavior;
  mapCycleIntervalSeconds: number;
  mapShowOnlyProblems: boolean;
  mapHighlightStyle: 'glow' | 'outline' | 'contrast';
  
  // Visual settings
  transitionStyle: TransitionStyle;
  transitionDurationMs: number;
  colorScheme: 'light' | 'dark' | 'high-contrast';
  
  // Content filters
  showOnlyCriticalIncidents: boolean;
  hideResolvedIncidents: boolean;
  minimumSeverityLevel: 'warning' | 'minor' | 'major' | 'critical';
  
  // Auto-refresh
  autoRefreshEnabled: boolean;
  refreshIntervalSeconds: number;
  
  // Incident mode integration
  autoSwitchToIncidentFocus: boolean;
  returnToOverviewAfterSeconds?: number;
}

export interface WallModeState {
  config: WallModeConfig;
  
  // Current display state
  isActive: boolean;
  currentView: WallModeLayout;
  lastRotationAt: number;
  lastRefreshAt: number;
  
  // Auto-focus tracking
  focusedIncidentId?: string;
  focusedRegionId?: string;
  autoFocusTriggeredAt?: number;
  
  // Activation control
  enterWallMode: () => void;
  exitWallMode: () => void;
  
  // Configuration
  updateConfig: (config: Partial<WallModeConfig>) => void;
  
  // View control
  setView: (view: WallModeLayout) => void;
  rotateToNextView: () => void;
  
  // Auto-focus
  triggerIncidentFocus: (incidentId: string) => void;
  clearAutoFocus: () => void;
}

const DEFAULT_CONFIG: WallModeConfig = {
  enabled: false,
  screenSizeInches: 65,
  viewingDistanceMeters: 4,
  
  currentLayout: 'system-overview',
  layoutRotation: [
    'system-overview',
    'incident-focus',
    'map-focus',
    'metrics-dashboard'
  ],
  rotationEnabled: true,
  rotationIntervalSeconds: 30,
  
  mapBehavior: 'auto-cycle-regions',
  mapCycleIntervalSeconds: 15,
  mapShowOnlyProblems: true,
  mapHighlightStyle: 'glow',
  
  transitionStyle: 'fade',
  transitionDurationMs: 800,
  colorScheme: 'dark',
  
  showOnlyCriticalIncidents: false,
  hideResolvedIncidents: true,
  minimumSeverityLevel: 'minor',
  
  autoRefreshEnabled: true,
  refreshIntervalSeconds: 10,
  
  autoSwitchToIncidentFocus: true,
  returnToOverviewAfterSeconds: 120
};

export const useWallModeStore = create<WallModeState>()(
  persist(
    (set, get) => ({
      config: DEFAULT_CONFIG,
      isActive: false,
      currentView: 'system-overview',
      lastRotationAt: 0,
      lastRefreshAt: 0,
      
      enterWallMode: () => {
        set({
          isActive: true,
          currentView: get().config.currentLayout,
          lastRotationAt: Date.now(),
          lastRefreshAt: Date.now()
        });
        
        // Set up auto-rotation if enabled
        if (get().config.rotationEnabled) {
          startAutoRotation();
        }
        
        // Set up auto-refresh
        if (get().config.autoRefreshEnabled) {
          startAutoRefresh();
        }
      },
      
      exitWallMode: () => {
        set({
          isActive: false,
          focusedIncidentId: undefined,
          focusedRegionId: undefined,
          autoFocusTriggeredAt: undefined
        });
        
        stopAutoRotation();
        stopAutoRefresh();
      },
      
      updateConfig: (configUpdate) => {
        set({
          config: {
            ...get().config,
            ...configUpdate
          }
        });
      },
      
      setView: (view) => {
        set({
          currentView: view,
          lastRotationAt: Date.now()
        });
      },
      
      rotateToNextView: () => {
        const { config, currentView } = get();
        const currentIndex = config.layoutRotation.indexOf(currentView);
        const nextIndex = (currentIndex + 1) % config.layoutRotation.length;
        const nextView = config.layoutRotation[nextIndex];
        
        set({
          currentView: nextView,
          lastRotationAt: Date.now()
        });
      },
      
      triggerIncidentFocus: (incidentId) => {
        if (get().config.autoSwitchToIncidentFocus) {
          set({
            currentView: 'incident-focus',
            focusedIncidentId: incidentId,
            autoFocusTriggeredAt: Date.now()
          });
          
          // Schedule return to overview
          if (get().config.returnToOverviewAfterSeconds) {
            setTimeout(() => {
              const state = get();
              // Only return if still on the auto-focused incident
              if (state.focusedIncidentId === incidentId) {
                state.clearAutoFocus();
              }
            }, get().config.returnToOverviewAfterSeconds! * 1000);
          }
        }
      },
      
      clearAutoFocus: () => {
        set({
          currentView: 'system-overview',
          focusedIncidentId: undefined,
          autoFocusTriggeredAt: undefined
        });
      }
    }),
    {
      name: 'wall-mode-storage',
      getStorage: () => localStorage
    }
  )
);

// Auto-rotation management
let rotationInterval: NodeJS.Timeout | null = null;

function startAutoRotation() {
  if (rotationInterval) {
    clearInterval(rotationInterval);
  }
  
  const state = useWallModeStore.getState();
  
  rotationInterval = setInterval(() => {
    const currentState = useWallModeStore.getState();
    
    // Don't rotate if auto-focus is active
    if (currentState.autoFocusTriggeredAt) {
      return;
    }
    
    currentState.rotateToNextView();
  }, state.config.rotationIntervalSeconds * 1000);
}

function stopAutoRotation() {
  if (rotationInterval) {
    clearInterval(rotationInterval);
    rotationInterval = null;
  }
}

// Auto-refresh management
let refreshInterval: NodeJS.Timeout | null = null;

function startAutoRefresh() {
  if (refreshInterval) {
    clearInterval(refreshInterval);
  }
  
  const state = useWallModeStore.getState();
  
  refreshInterval = setInterval(() => {
    useWallModeStore.setState({
      lastRefreshAt: Date.now()
    });
  }, state.config.refreshIntervalSeconds * 1000);
}

function stopAutoRefresh() {
  if (refreshInterval) {
    clearInterval(refreshInterval);
    refreshInterval = null;
  }
}

/**
 * Calculate optimal font sizes based on viewing distance
 * 
 * Formula: For every meter of viewing distance, minimum legible text is ~7mm
 * At typical screen DPI (96-110), 1pt ≈ 0.35mm
 * Therefore, minimum pt = (distance_meters * 7) / 0.35
 */
export function calculateOptimalFontSizes(viewingDistanceMeters: number) {
  const baseSize = (viewingDistanceMeters * 7) / 0.35;
  
  return {
    // Primary status text (system health, incident count)
    primaryStatus: Math.round(baseSize * 2.5),
    
    // Secondary headers (location names, severity)
    secondaryHeader: Math.round(baseSize * 1.8),
    
    // Body text (descriptions, timestamps)
    bodyText: Math.round(baseSize * 1.2),
    
    // Small labels (metadata, units)
    smallLabel: Math.round(baseSize * 0.9),
    
    // Minimum safe size
    minimum: Math.round(baseSize)
  };
}

/**
 * Calculate optimal spacing for wall displays
 */
export function calculateOptimalSpacing(screenSizeInches: number) {
  // Larger screens need proportionally larger spacing
  const basePadding = screenSizeInches / 10;
  
  return {
    // Section padding
    sectionPadding: Math.round(basePadding * 1.5),
    
    // Card spacing
    cardSpacing: Math.round(basePadding * 1.2),
    
    // Element margin
    elementMargin: Math.round(basePadding * 0.8),
    
    // Line height multiplier
    lineHeightMultiplier: 1.5
  };
}

// Custom hooks
export function useWallMode() {
  return useWallModeStore(state => ({
    isActive: state.isActive,
    currentView: state.currentView,
    config: state.config,
    enterWallMode: state.enterWallMode,
    exitWallMode: state.exitWallMode
  }));
}

export function useWallModeConfig() {
  return useWallModeStore(state => ({
    config: state.config,
    updateConfig: state.updateConfig
  }));
}

export function useWallModeFocus() {
  return useWallModeStore(state => ({
    focusedIncidentId: state.focusedIncidentId,
    focusedRegionId: state.focusedRegionId,
    triggerIncidentFocus: state.triggerIncidentFocus,
    clearAutoFocus: state.clearAutoFocus
  }));
}
