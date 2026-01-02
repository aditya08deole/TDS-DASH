/**
 * Mode Transition Controller
 * 
 * Unified state machine for platform modes with clean transitions,
 * context preservation, and role-based access control.
 * 
 * Modes:
 * - Normal: Full dashboard with all features
 * - Incident: Focused view on active incident
 * - Wall: Large-screen passive viewing
 * - Low-Bandwidth: Reduced data and simplified visuals
 * - Emergency: Incident-only mode (2 AM ready)
 * 
 * Design Principles:
 * - Single source of truth for mode state
 * - No abrupt transitions (preserve context)
 * - RBAC enforcement (not all users can access all modes)
 * - Audit logging for mode changes
 * - Motion system notification on mode change
 */

import create from 'zustand';
import { persist } from 'zustand/middleware';
import { useMotionCoordinator, PlatformMode } from '../services/motion/globalMotionCoordinator';
import { useRBACAdapter } from './rbacAdapter';

export type { PlatformMode };

// Mode transition reasons (for audit)
export type TransitionReason = 
  | 'user_manual'
  | 'incident_detected'
  | 'incident_resolved'
  | 'bandwidth_degraded'
  | 'bandwidth_restored'
  | 'operator_override'
  | 'scheduled_wall_mode'
  | 'emergency_activation';

// Preserved context during mode transitions
interface ModeContext {
  // Map state
  mapViewport?: {
    center: [number, number];
    zoom: number;
  };
  
  // Selected incident
  selectedIncidentId?: string;
  
  // Filters
  activeFilters?: Record<string, any>;
  
  // Time range
  timeRange?: {
    start: Date;
    end: Date;
  };
  
  // Scroll position
  scrollPosition?: {
    x: number;
    y: number;
  };
}

// Mode transition history
interface ModeTransition {
  timestamp: string;
  fromMode: PlatformMode;
  toMode: PlatformMode;
  reason: TransitionReason;
  user?: string;
  success: boolean;
  contextPreserved: boolean;
}

interface ModeControllerState {
  // Current state
  currentMode: PlatformMode;
  previousMode: PlatformMode | null;
  context: ModeContext;
  
  // Transition state
  transitioning: boolean;
  transitionProgress: number; // 0-1
  
  // History
  transitionHistory: ModeTransition[];
  
  // Actions
  transitionToMode: (mode: PlatformMode, reason: TransitionReason) => Promise<boolean>;
  restorePreviousMode: () => void;
  updateContext: (context: Partial<ModeContext>) => void;
  
  // Queries
  canTransitionTo: (mode: PlatformMode) => { allowed: boolean; reason?: string };
  getContext: () => ModeContext;
  isInMode: (mode: PlatformMode) => boolean;
}

/**
 * Mode transition requirements (RBAC + system state)
 */
function checkTransitionRequirements(
  targetMode: PlatformMode,
  currentMode: PlatformMode
): { allowed: boolean; reason?: string } {
  
  // Get RBAC context (if available, don't fail if not initialized)
  let hasAdminCapability = false;
  let hasOperatorCapability = false;
  
  try {
    const rbac = useRBACAdapter();
    hasAdminCapability = rbac.hasCapability('modifySettings');
    hasOperatorCapability = rbac.hasCapability('acknowledgeIncidents');
  } catch (e) {
    // RBAC not initialized, allow for now
    console.warn('[ModeController] RBAC not available for transition check');
    return { allowed: true };
  }
  
  switch (targetMode) {
    case 'normal':
      // Anyone can go to normal mode
      return { allowed: true };
      
    case 'incident':
      // Must have operator or admin capability
      if (!hasOperatorCapability && !hasAdminCapability) {
        return { allowed: false, reason: 'Incident mode requires operator permissions' };
      }
      return { allowed: true };
      
    case 'wall':
      // Anyone can view wall mode (public display)
      return { allowed: true };
      
    case 'low_bandwidth':
      // Automatic based on network, or manual by anyone
      return { allowed: true };
      
    case 'emergency':
      // Must have operator capability (critical incident response)
      if (!hasOperatorCapability && !hasAdminCapability) {
        return { allowed: false, reason: 'Emergency mode requires operator permissions' };
      }
      return { allowed: true };
      
    default:
      return { allowed: false, reason: 'Unknown mode' };
  }
}

/**
 * Mode Controller Store
 */
export const useModeController = create<ModeControllerState>()(
  persist(
    (set, get) => ({
      currentMode: 'normal',
      previousMode: null,
      context: {},
      transitioning: false,
      transitionProgress: 0,
      transitionHistory: [],
      
      /**
       * Transition to new mode
       */
      transitionToMode: async (mode: PlatformMode, reason: TransitionReason): Promise<boolean> => {
        const state = get();
        
        // Already in this mode
        if (state.currentMode === mode && !state.transitioning) {
          console.log(`[ModeController] Already in ${mode} mode`);
          return true;
        }
        
        // Check if transition is allowed
        const check = state.canTransitionTo(mode);
        if (!check.allowed) {
          console.warn(`[ModeController] Transition denied: ${check.reason}`);
          
          // Log failed transition
          const transition: ModeTransition = {
            timestamp: new Date().toISOString(),
            fromMode: state.currentMode,
            toMode: mode,
            reason,
            success: false,
            contextPreserved: false
          };
          
          set((s) => ({
            transitionHistory: [...s.transitionHistory, transition].slice(-50) // Keep last 50
          }));
          
          return false;
        }
        
        console.log(`[ModeController] Transitioning: ${state.currentMode} → ${mode} (${reason})`);
        
        // Start transition
        set({ transitioning: true, transitionProgress: 0 });
        
        try {
          // Phase 1: Preserve context (100ms)
          await new Promise((resolve) => setTimeout(resolve, 100));
          set({ transitionProgress: 0.25 });
          
          const preservedContext = { ...state.context };
          
          // Phase 2: Notify motion system (200ms)
          const motionCoordinator = useMotionCoordinator.getState();
          motionCoordinator.setMode(mode);
          await new Promise((resolve) => setTimeout(resolve, 200));
          set({ transitionProgress: 0.5 });
          
          // Phase 3: Update mode (100ms)
          await new Promise((resolve) => setTimeout(resolve, 100));
          set({ 
            currentMode: mode,
            previousMode: state.currentMode,
            transitionProgress: 0.75 
          });
          
          // Phase 4: Apply mode-specific layout (200ms)
          await new Promise((resolve) => setTimeout(resolve, 200));
          set({ transitionProgress: 1.0 });
          
          // Complete transition
          set({ transitioning: false, transitionProgress: 0 });
          
          // Log successful transition
          const transition: ModeTransition = {
            timestamp: new Date().toISOString(),
            fromMode: state.previousMode || state.currentMode,
            toMode: mode,
            reason,
            success: true,
            contextPreserved: Object.keys(preservedContext).length > 0
          };
          
          set((s) => ({
            transitionHistory: [...s.transitionHistory, transition].slice(-50)
          }));
          
          console.log(`[ModeController] Transition complete: ${mode}`);
          return true;
          
        } catch (error) {
          console.error('[ModeController] Transition failed:', error);
          set({ transitioning: false, transitionProgress: 0 });
          
          // Log failed transition
          const transition: ModeTransition = {
            timestamp: new Date().toISOString(),
            fromMode: state.currentMode,
            toMode: mode,
            reason,
            success: false,
            contextPreserved: false
          };
          
          set((s) => ({
            transitionHistory: [...s.transitionHistory, transition].slice(-50)
          }));
          
          return false;
        }
      },
      
      /**
       * Restore previous mode
       */
      restorePreviousMode: () => {
        const state = get();
        if (state.previousMode) {
          state.transitionToMode(state.previousMode, 'user_manual');
        }
      },
      
      /**
       * Update preserved context
       */
      updateContext: (context: Partial<ModeContext>) => {
        set((s) => ({
          context: { ...s.context, ...context }
        }));
      },
      
      /**
       * Check if can transition to mode
       */
      canTransitionTo: (mode: PlatformMode): { allowed: boolean; reason?: string } => {
        const state = get();
        
        // Can't transition while already transitioning
        if (state.transitioning) {
          return { allowed: false, reason: 'Transition already in progress' };
        }
        
        // Check RBAC and system requirements
        return checkTransitionRequirements(mode, state.currentMode);
      },
      
      /**
       * Get preserved context
       */
      getContext: () => {
        return get().context;
      },
      
      /**
       * Check if in specific mode
       */
      isInMode: (mode: PlatformMode): boolean => {
        return get().currentMode === mode;
      }
    }),
    {
      name: 'mode-controller-storage',
      partialize: (state) => ({
        currentMode: state.currentMode,
        context: state.context
      })
    }
  )
);

/**
 * React hook for mode-specific behavior
 */
export function useMode() {
  const { 
    currentMode, 
    previousMode, 
    transitioning, 
    transitionProgress,
    transitionToMode,
    restorePreviousMode,
    updateContext,
    canTransitionTo,
    getContext,
    isInMode
  } = useModeController();
  
  return {
    currentMode,
    previousMode,
    transitioning,
    transitionProgress,
    
    // Actions
    goToNormalMode: () => transitionToMode('normal', 'user_manual'),
    goToIncidentMode: () => transitionToMode('incident', 'user_manual'),
    goToWallMode: () => transitionToMode('wall', 'user_manual'),
    goToLowBandwidthMode: () => transitionToMode('low_bandwidth', 'bandwidth_degraded'),
    goToEmergencyMode: () => transitionToMode('emergency', 'emergency_activation'),
    
    transitionToMode,
    restorePreviousMode,
    updateContext,
    
    // Queries
    canTransitionTo,
    getContext,
    isInMode,
    
    // Helpers
    isNormal: isInMode('normal'),
    isIncident: isInMode('incident'),
    isWall: isInMode('wall'),
    isLowBandwidth: isInMode('low_bandwidth'),
    isEmergency: isInMode('emergency')
  };
}

/**
 * Hook for mode-specific layout configuration
 */
export function useModeLayout() {
  const { currentMode } = useModeController();
  
  const layouts = {
    normal: {
      showSidebar: true,
      showHeader: true,
      showFooter: true,
      mainPadding: '1.5rem',
      gridGap: '1.5rem',
      fontSize: '16px',
      maxWidth: '100%'
    },
    incident: {
      showSidebar: false,
      showHeader: true,
      showFooter: false,
      mainPadding: '1rem',
      gridGap: '1rem',
      fontSize: '16px',
      maxWidth: '1400px'
    },
    wall: {
      showSidebar: false,
      showHeader: false,
      showFooter: false,
      mainPadding: '2rem',
      gridGap: '2rem',
      fontSize: '24px', // Large for distance viewing
      maxWidth: '100%'
    },
    low_bandwidth: {
      showSidebar: true,
      showHeader: true,
      showFooter: true,
      mainPadding: '1rem',
      gridGap: '1rem',
      fontSize: '16px',
      maxWidth: '100%'
    },
    emergency: {
      showSidebar: false,
      showHeader: true,
      showFooter: false,
      mainPadding: '0.5rem',
      gridGap: '0.5rem',
      fontSize: '18px',
      maxWidth: '100%'
    }
  };
  
  return layouts[currentMode];
}

/**
 * Initialize mode controller
 */
export function initializeModeController() {
  // Listen for network quality changes
  if ('connection' in navigator) {
    const connection = (navigator as any).connection;
    
    connection.addEventListener('change', () => {
      const effectiveType = connection.effectiveType;
      const modeController = useModeController.getState();
      
      // Auto-switch to low bandwidth mode if connection is slow
      if ((effectiveType === 'slow-2g' || effectiveType === '2g') && 
          modeController.currentMode === 'normal') {
        console.log('[ModeController] Slow connection detected, switching to low-bandwidth mode');
        modeController.transitionToMode('low_bandwidth', 'bandwidth_degraded');
      }
      
      // Restore normal mode when connection improves
      if ((effectiveType === '4g') && 
          modeController.currentMode === 'low_bandwidth') {
        console.log('[ModeController] Connection improved, restoring normal mode');
        modeController.transitionToMode('normal', 'bandwidth_restored');
      }
    });
  }
  
  console.log('[ModeController] Initialized');
}

/**
 * Get mode transition history (for debugging/audit)
 */
export function getModeTransitionHistory(): ModeTransition[] {
  return useModeController.getState().transitionHistory;
}
