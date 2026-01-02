/**
 * Global Motion Coordinator
 * 
 * Single orchestration layer for all motion systems to prevent conflicts,
 * enforce priorities, and maintain calm-by-default principles.
 * 
 * Design Principles:
 * - Only ONE dominant attention-directing animation at a time
 * - Severity-based priority queue (emergency > critical > major > minor)
 * - Performance budgeting (max animations based on device capability)
 * - Mode-aware scaling (Wall mode = slower, Incident mode = focused)
 * - Reduced-motion enforcement (global accessibility control)
 * 
 * Integration:
 * - All motion hooks MUST register with coordinator
 * - Coordinator grants/denies animation permission
 * - Automatic conflict resolution
 */

import anime from 'animejs';
import create from 'zustand';

// Animation priority levels
export type AnimationPriority = 'emergency' | 'critical' | 'attention' | 'informational' | 'aesthetic';

// Animation categories
export type AnimationCategory = 
  | 'severity'      // Alert pulsing, escalation
  | 'spatial'       // Map focus, spotlight
  | 'trust'         // Confidence degradation
  | 'navigation'    // Page transitions
  | 'cognitive'     // Focus management
  | 'psychological' // Emotional state
  | 'wall'          // Passive viewing
  | 'resilience';   // Degradation handling

// Platform modes
export type PlatformMode = 'normal' | 'incident' | 'wall' | 'low_bandwidth' | 'emergency';

// Animation request
export interface AnimationRequest {
  id: string;
  category: AnimationCategory;
  priority: AnimationPriority;
  targetElement: HTMLElement | null;
  duration: number;
  respectReducedMotion: boolean;
  mode?: PlatformMode;
  onComplete?: () => void;
  onDenied?: () => void;
}

// Active animation tracking
interface ActiveAnimation {
  id: string;
  category: AnimationCategory;
  priority: AnimationPriority;
  startedAt: number;
  expectedEnd: number;
  animeInstance?: anime.AnimeInstance;
}

// Performance budget
interface PerformanceBudget {
  maxSimultaneousAnimations: number;
  maxDominantAnimations: number; // Attention-directing
  maxBackgroundAnimations: number; // Aesthetic
  reservedForEmergency: number; // Always available for critical
}

// Mode-specific configuration
interface ModeConfig {
  performanceBudget: PerformanceBudget;
  motionScale: number; // 0-1, scales durations
  enableAesthetic: boolean;
  priorityThreshold: AnimationPriority; // Minimum priority to animate
}

const MODE_CONFIGS: Record<PlatformMode, ModeConfig> = {
  normal: {
    performanceBudget: {
      maxSimultaneousAnimations: 12,
      maxDominantAnimations: 2,
      maxBackgroundAnimations: 6,
      reservedForEmergency: 3
    },
    motionScale: 1.0,
    enableAesthetic: true,
    priorityThreshold: 'aesthetic'
  },
  incident: {
    performanceBudget: {
      maxSimultaneousAnimations: 6,
      maxDominantAnimations: 1, // ONLY the active incident
      maxBackgroundAnimations: 2,
      reservedForEmergency: 2
    },
    motionScale: 1.0,
    enableAesthetic: false,
    priorityThreshold: 'attention'
  },
  wall: {
    performanceBudget: {
      maxSimultaneousAnimations: 8,
      maxDominantAnimations: 1,
      maxBackgroundAnimations: 4,
      reservedForEmergency: 2
    },
    motionScale: 1.5, // Slower for passive viewing
    enableAesthetic: true,
    priorityThreshold: 'informational'
  },
  low_bandwidth: {
    performanceBudget: {
      maxSimultaneousAnimations: 4,
      maxDominantAnimations: 1,
      maxBackgroundAnimations: 0,
      reservedForEmergency: 1
    },
    motionScale: 0.7, // Faster, minimal
    enableAesthetic: false,
    priorityThreshold: 'critical'
  },
  emergency: {
    performanceBudget: {
      maxSimultaneousAnimations: 3,
      maxDominantAnimations: 1,
      maxBackgroundAnimations: 0,
      reservedForEmergency: 3
    },
    motionScale: 1.0,
    enableAesthetic: false,
    priorityThreshold: 'emergency'
  }
};

// Priority ranking (lower = higher priority)
const PRIORITY_RANK: Record<AnimationPriority, number> = {
  emergency: 0,
  critical: 1,
  attention: 2,
  informational: 3,
  aesthetic: 4
};

// Dominant animation categories (grab attention)
const DOMINANT_CATEGORIES: AnimationCategory[] = ['severity', 'spatial', 'cognitive'];

interface MotionCoordinatorState {
  // Current state
  currentMode: PlatformMode;
  reducedMotionEnabled: boolean;
  activeAnimations: Map<string, ActiveAnimation>;
  
  // Statistics
  stats: {
    totalRequested: number;
    totalGranted: number;
    totalDenied: number;
    denialReasons: Record<string, number>;
  };
  
  // Actions
  requestAnimation: (request: AnimationRequest) => Promise<boolean>;
  completeAnimation: (id: string) => void;
  cancelAnimation: (id: string) => void;
  setMode: (mode: PlatformMode) => void;
  setReducedMotion: (enabled: boolean) => void;
  
  // Queries
  canAnimate: (request: AnimationRequest) => { allowed: boolean; reason?: string };
  getActiveAnimations: () => ActiveAnimation[];
  getDominantAnimation: () => ActiveAnimation | null;
}

/**
 * Global Motion Coordinator Store
 */
export const useMotionCoordinator = create<MotionCoordinatorState>((set, get) => ({
  currentMode: 'normal',
  reducedMotionEnabled: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  activeAnimations: new Map(),
  
  stats: {
    totalRequested: 0,
    totalGranted: 0,
    totalDenied: 0,
    denialReasons: {}
  },
  
  /**
   * Request permission to animate
   */
  requestAnimation: async (request: AnimationRequest): Promise<boolean> => {
    const state = get();
    const check = state.canAnimate(request);
    
    // Update stats
    set((s) => ({
      stats: {
        ...s.stats,
        totalRequested: s.stats.totalRequested + 1,
        totalGranted: check.allowed ? s.stats.totalGranted + 1 : s.stats.totalGranted,
        totalDenied: !check.allowed ? s.stats.totalDenied + 1 : s.stats.totalDenied,
        denialReasons: check.reason ? {
          ...s.stats.denialReasons,
          [check.reason]: (s.stats.denialReasons[check.reason] || 0) + 1
        } : s.stats.denialReasons
      }
    }));
    
    if (!check.allowed) {
      console.log(`[MotionCoordinator] Animation denied: ${request.id}`, check.reason);
      request.onDenied?.();
      return false;
    }
    
    // Register animation
    const animation: ActiveAnimation = {
      id: request.id,
      category: request.category,
      priority: request.priority,
      startedAt: Date.now(),
      expectedEnd: Date.now() + (request.duration * state.getModeConfig().motionScale)
    };
    
    set((s) => ({
      activeAnimations: new Map(s.activeAnimations).set(request.id, animation)
    }));
    
    console.log(`[MotionCoordinator] Animation granted: ${request.id} (${request.category}, ${request.priority})`);
    
    // Auto-complete after duration
    setTimeout(() => {
      state.completeAnimation(request.id);
    }, request.duration * state.getModeConfig().motionScale);
    
    return true;
  },
  
  /**
   * Mark animation as complete
   */
  completeAnimation: (id: string) => {
    set((s) => {
      const newMap = new Map(s.activeAnimations);
      newMap.delete(id);
      return { activeAnimations: newMap };
    });
    console.log(`[MotionCoordinator] Animation completed: ${id}`);
  },
  
  /**
   * Cancel animation early
   */
  cancelAnimation: (id: string) => {
    const state = get();
    const animation = state.activeAnimations.get(id);
    
    if (animation?.animeInstance) {
      anime.remove(animation.animeInstance);
    }
    
    set((s) => {
      const newMap = new Map(s.activeAnimations);
      newMap.delete(id);
      return { activeAnimations: newMap };
    });
    
    console.log(`[MotionCoordinator] Animation canceled: ${id}`);
  },
  
  /**
   * Change platform mode
   */
  setMode: (mode: PlatformMode) => {
    const state = get();
    console.log(`[MotionCoordinator] Mode change: ${state.currentMode} → ${mode}`);
    
    // Cancel low-priority animations during mode transition
    const animations = Array.from(state.activeAnimations.values());
    const newConfig = MODE_CONFIGS[mode];
    
    animations.forEach((anim) => {
      if (PRIORITY_RANK[anim.priority] > PRIORITY_RANK[newConfig.priorityThreshold]) {
        state.cancelAnimation(anim.id);
      }
    });
    
    set({ currentMode: mode });
  },
  
  /**
   * Set reduced motion preference
   */
  setReducedMotion: (enabled: boolean) => {
    console.log(`[MotionCoordinator] Reduced motion: ${enabled}`);
    set({ reducedMotionEnabled: enabled });
    
    // Cancel all aesthetic animations
    if (enabled) {
      const state = get();
      Array.from(state.activeAnimations.values())
        .filter((anim) => anim.priority === 'aesthetic')
        .forEach((anim) => state.cancelAnimation(anim.id));
    }
  },
  
  /**
   * Check if animation is allowed
   */
  canAnimate: (request: AnimationRequest): { allowed: boolean; reason?: string } => {
    const state = get();
    const config = state.getModeConfig();
    
    // 1. Check reduced motion
    if (state.reducedMotionEnabled && request.respectReducedMotion) {
      return { allowed: false, reason: 'reduced_motion_enabled' };
    }
    
    // 2. Check priority threshold for mode
    if (PRIORITY_RANK[request.priority] > PRIORITY_RANK[config.priorityThreshold]) {
      return { allowed: false, reason: `priority_below_threshold_${state.currentMode}` };
    }
    
    // 3. Check aesthetic animations in current mode
    if (request.priority === 'aesthetic' && !config.enableAesthetic) {
      return { allowed: false, reason: 'aesthetic_disabled_in_mode' };
    }
    
    // 4. Check total animation budget
    const activeCount = state.activeAnimations.size;
    if (activeCount >= config.performanceBudget.maxSimultaneousAnimations) {
      // Emergency can preempt
      if (request.priority === 'emergency') {
        // Find lowest priority animation to cancel
        const animations = Array.from(state.activeAnimations.values());
        const lowest = animations.sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority])[0];
        state.cancelAnimation(lowest.id);
      } else {
        return { allowed: false, reason: 'performance_budget_exceeded' };
      }
    }
    
    // 5. Check dominant animation limit
    const isDominant = DOMINANT_CATEGORIES.includes(request.category);
    if (isDominant) {
      const dominantCount = Array.from(state.activeAnimations.values())
        .filter((a) => DOMINANT_CATEGORIES.includes(a.category)).length;
      
      if (dominantCount >= config.performanceBudget.maxDominantAnimations) {
        // Check if this is higher priority
        const existingDominant = Array.from(state.activeAnimations.values())
          .filter((a) => DOMINANT_CATEGORIES.includes(a.category));
        
        const lowestPriority = Math.max(...existingDominant.map((a) => PRIORITY_RANK[a.priority]));
        
        if (PRIORITY_RANK[request.priority] < lowestPriority) {
          // Cancel lowest priority dominant
          const toCancel = existingDominant.find((a) => PRIORITY_RANK[a.priority] === lowestPriority);
          if (toCancel) state.cancelAnimation(toCancel.id);
        } else {
          return { allowed: false, reason: 'dominant_animation_limit' };
        }
      }
    }
    
    // 6. Check for conflicts on same element
    if (request.targetElement) {
      const conflicts = Array.from(state.activeAnimations.values())
        .filter((a) => {
          // Check if animating same element (stored in anime instance)
          return false; // TODO: Implement element tracking
        });
      
      if (conflicts.length > 0) {
        return { allowed: false, reason: 'element_already_animating' };
      }
    }
    
    return { allowed: true };
  },
  
  /**
   * Get active animations
   */
  getActiveAnimations: () => {
    return Array.from(get().activeAnimations.values());
  },
  
  /**
   * Get current dominant animation
   */
  getDominantAnimation: () => {
    const animations = Array.from(get().activeAnimations.values())
      .filter((a) => DOMINANT_CATEGORIES.includes(a.category))
      .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
    
    return animations[0] || null;
  },
  
  /**
   * Get mode configuration
   */
  getModeConfig: (): ModeConfig => {
    return MODE_CONFIGS[get().currentMode];
  }
}));

/**
 * Initialize motion coordinator
 * Call once at app startup
 */
export function initializeMotionCoordinator() {
  // Listen for reduced motion changes
  const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  mediaQuery.addEventListener('change', (e) => {
    useMotionCoordinator.getState().setReducedMotion(e.matches);
  });
  
  // Cleanup stale animations periodically
  setInterval(() => {
    const state = useMotionCoordinator.getState();
    const now = Date.now();
    
    Array.from(state.activeAnimations.values()).forEach((anim) => {
      if (now > anim.expectedEnd + 1000) { // 1s grace period
        console.warn(`[MotionCoordinator] Stale animation detected: ${anim.id}`);
        state.completeAnimation(anim.id);
      }
    });
  }, 5000);
  
  console.log('[MotionCoordinator] Initialized');
}

/**
 * Helper hook for motion systems to request animation
 */
export function useAnimationRequest() {
  const { requestAnimation, completeAnimation, canAnimate } = useMotionCoordinator();
  
  const request = async (request: Omit<AnimationRequest, 'id'>) => {
    const id = `anim_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const fullRequest: AnimationRequest = { ...request, id };
    
    const granted = await requestAnimation(fullRequest);
    
    return {
      granted,
      id,
      complete: () => completeAnimation(id)
    };
  };
  
  return { request, canAnimate };
}

/**
 * Get motion statistics (for debugging/monitoring)
 */
export function getMotionStatistics() {
  const state = useMotionCoordinator.getState();
  return {
    ...state.stats,
    currentMode: state.currentMode,
    activeAnimations: state.getActiveAnimations().length,
    dominantAnimation: state.getDominantAnimation(),
    reducedMotion: state.reducedMotionEnabled
  };
}
