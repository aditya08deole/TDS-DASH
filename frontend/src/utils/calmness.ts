/**
 * Calmness and Decisiveness UI State Manager
 * 
 * Manages interface tone based on system health:
 * - Normal operation: Calm, quiet, stable (minimal motion/emphasis)
 * - Abnormal conditions: Decisive, clear, guiding (strategic emphasis)
 * 
 * Principle: Reserve visual emphasis strictly for situations requiring action
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * UI Tone
 * Defines overall interface behavior and emphasis
 */
export type UITone = 
  | 'calm'        // All systems normal - minimal visual activity
  | 'alert'       // Minor issues detected - subtle emphasis
  | 'decisive'    // Critical situation - strong guidance
  | 'emergency';  // Life safety risk - maximum clarity

/**
 * Visual Emphasis Level
 * Controls how much attention an element demands
 */
export type EmphasisLevel =
  | 'none'        // Blend into background
  | 'subtle'      // Noticeable on close inspection
  | 'moderate'    // Clearly visible during scan
  | 'strong'      // Impossible to miss
  | 'urgent';     // Demands immediate attention

/**
 * Motion Permission
 * Controls which UI elements are allowed to animate
 */
export interface MotionPermission {
  pulse: boolean;           // Slow breathing animation
  slideIn: boolean;         // New item entrance
  transition: boolean;      // State changes
  banner: boolean;          // Top-level alerts
  
  // BANNED - never allowed
  flash: false;             // Always false
  blink: false;             // Always false
  shake: false;             // Always false
  bounce: false;            // Always false
}

/**
 * Calmness State
 */
export interface CalmnessState {
  currentTone: UITone;
  motionPermissions: MotionPermission;
  emphasisBudget: number;        // Max number of strongly emphasized elements (2-3)
  emphasisUsed: number;          // Current count of emphasized elements
  
  // System health indicators
  criticalIncidentCount: number;
  warningCount: number;
  lastIncidentTime: number | null;
  consecutiveHealthyMinutes: number;
  
  // Methods
  setTone: (tone: UITone) => void;
  updateSystemHealth: (critical: number, warnings: number) => void;
  requestEmphasis: (elementId: string, level: EmphasisLevel) => boolean;
  releaseEmphasis: (elementId: string) => void;
  getEmphasisForElement: (elementId: string) => EmphasisLevel;
  canAnimate: (animationType: keyof MotionPermission) => boolean;
}

/**
 * Emphasis Registry
 * Tracks which elements are currently emphasized
 */
interface EmphasisRegistry {
  [elementId: string]: EmphasisLevel;
}

export const useCalmness = create<CalmnessState & { emphasisRegistry: EmphasisRegistry }>()(
  persist(
    (set, get) => ({
      currentTone: 'calm',
      motionPermissions: getMotionPermissionsForTone('calm'),
      emphasisBudget: 3,
      emphasisUsed: 0,
      emphasisRegistry: {},
      
      criticalIncidentCount: 0,
      warningCount: 0,
      lastIncidentTime: null,
      consecutiveHealthyMinutes: 0,
      
      setTone: (tone) => {
        set({
          currentTone: tone,
          motionPermissions: getMotionPermissionsForTone(tone),
          emphasisBudget: getEmphasisBudgetForTone(tone)
        });
      },
      
      updateSystemHealth: (critical, warnings) => {
        const now = Date.now();
        const { lastIncidentTime, consecutiveHealthyMinutes } = get();
        
        // Update counts
        set({
          criticalIncidentCount: critical,
          warningCount: warnings
        });
        
        // Determine tone based on health
        let newTone: UITone;
        if (critical >= 3) {
          newTone = 'emergency';
        } else if (critical >= 1) {
          newTone = 'decisive';
        } else if (warnings >= 5) {
          newTone = 'alert';
        } else if (warnings > 0) {
          newTone = 'alert';
        } else {
          newTone = 'calm';
        }
        
        // Track consecutive healthy time
        if (critical === 0 && warnings === 0) {
          const minutesSince = lastIncidentTime 
            ? (now - lastIncidentTime) / (60 * 1000)
            : 0;
          set({ consecutiveHealthyMinutes: minutesSince });
        } else {
          set({ 
            lastIncidentTime: now,
            consecutiveHealthyMinutes: 0
          });
        }
        
        get().setTone(newTone);
      },
      
      requestEmphasis: (elementId, level) => {
        const { emphasisBudget, emphasisUsed, emphasisRegistry } = get();
        
        // 'urgent' and 'strong' count against budget
        const needsBudget = level === 'urgent' || level === 'strong';
        
        if (needsBudget && emphasisUsed >= emphasisBudget) {
          // Budget exhausted - deny request
          console.warn(`Emphasis budget exhausted (${emphasisUsed}/${emphasisBudget})`);
          return false;
        }
        
        // Grant emphasis
        const newRegistry = { ...emphasisRegistry, [elementId]: level };
        const newUsed = Object.values(newRegistry).filter(l => l === 'urgent' || l === 'strong').length;
        
        set({
          emphasisRegistry: newRegistry,
          emphasisUsed: newUsed
        });
        
        return true;
      },
      
      releaseEmphasis: (elementId) => {
        const { emphasisRegistry } = get();
        const newRegistry = { ...emphasisRegistry };
        delete newRegistry[elementId];
        
        const newUsed = Object.values(newRegistry).filter(l => l === 'urgent' || l === 'strong').length;
        
        set({
          emphasisRegistry: newRegistry,
          emphasisUsed: newUsed
        });
      },
      
      getEmphasisForElement: (elementId) => {
        return get().emphasisRegistry[elementId] || 'none';
      },
      
      canAnimate: (animationType) => {
        const { motionPermissions } = get();
        return motionPermissions[animationType];
      }
    }),
    {
      name: 'calmness-state',
      version: 1,
      partialize: (state) => ({
        currentTone: state.currentTone,
        consecutiveHealthyMinutes: state.consecutiveHealthyMinutes
      })
    }
  )
);

/**
 * Get motion permissions for tone
 */
function getMotionPermissionsForTone(tone: UITone): MotionPermission {
  switch (tone) {
    case 'calm':
      // Minimal motion during normal operation
      return {
        pulse: false,
        slideIn: true,      // Allow new items to slide in
        transition: true,   // Allow smooth transitions
        banner: false,
        flash: false,
        blink: false,
        shake: false,
        bounce: false
      };
    
    case 'alert':
      // Subtle motion for warnings
      return {
        pulse: false,       // No pulse for warnings
        slideIn: true,
        transition: true,
        banner: true,       // Top banner can pulse
        flash: false,
        blink: false,
        shake: false,
        bounce: false
      };
    
    case 'decisive':
      // Strategic motion for critical situations
      return {
        pulse: true,        // Slow pulse on critical items
        slideIn: true,
        transition: true,
        banner: true,
        flash: false,
        blink: false,
        shake: false,
        bounce: false
      };
    
    case 'emergency':
      // Maximum clarity with controlled motion
      return {
        pulse: true,        // Slow pulse on emergency items
        slideIn: true,
        transition: true,
        banner: true,
        flash: false,       // NEVER flash even in emergency
        blink: false,       // NEVER blink
        shake: false,       // NEVER shake
        bounce: false       // NEVER bounce
      };
  }
}

/**
 * Get emphasis budget for tone
 */
function getEmphasisBudgetForTone(tone: UITone): number {
  switch (tone) {
    case 'calm': return 2;      // Very limited emphasis
    case 'alert': return 3;     // Standard budget
    case 'decisive': return 4;  // Allow more emphasis
    case 'emergency': return 5; // Maximum emphasis
  }
}

/**
 * Calm Component Wrapper
 * Automatically applies calmness principles to children
 */
export interface CalmWrapperProps {
  children: React.ReactNode;
  elementId: string;
  requestedEmphasis?: EmphasisLevel;
  animationType?: keyof MotionPermission;
}

export function CalmWrapper({
  children,
  elementId,
  requestedEmphasis = 'none',
  animationType
}: CalmWrapperProps) {
  const { 
    requestEmphasis, 
    releaseEmphasis, 
    getEmphasisForElement,
    canAnimate 
  } = useCalmness();
  
  React.useEffect(() => {
    if (requestedEmphasis !== 'none') {
      const granted = requestEmphasis(elementId, requestedEmphasis);
      
      if (!granted) {
        console.warn(`Emphasis request denied for ${elementId}`);
      }
    }
    
    return () => {
      releaseEmphasis(elementId);
    };
  }, [elementId, requestedEmphasis]);
  
  const actualEmphasis = getEmphasisForElement(elementId);
  const motionAllowed = animationType ? canAnimate(animationType) : false;
  
  // Apply emphasis styling
  const emphasisStyle: React.CSSProperties = {
    opacity: actualEmphasis === 'none' ? 0.7 : 1,
    transform: actualEmphasis === 'urgent' ? 'scale(1.05)' : 'scale(1)',
    transition: 'opacity 300ms ease, transform 300ms ease'
  };
  
  // Apply animation if allowed
  if (motionAllowed && animationType === 'pulse' && actualEmphasis === 'urgent') {
    emphasisStyle.animation = 'calm-pulse 3s ease-in-out infinite';
  }
  
  return (
    <div style={emphasisStyle}>
      {children}
    </div>
  );
}

/**
 * Ambient State Indicator
 * Subtle background indicator of system health
 */
export function AmbientHealthIndicator() {
  const { currentTone, criticalIncidentCount, warningCount, consecutiveHealthyMinutes } = useCalmness();
  
  const colors = {
    calm: 'rgba(34, 197, 94, 0.05)',      // Very subtle green
    alert: 'rgba(245, 158, 11, 0.05)',     // Very subtle orange
    decisive: 'rgba(239, 68, 68, 0.08)',   // Slightly visible red
    emergency: 'rgba(220, 38, 38, 0.12)'   // More visible red
  };
  
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      height: '4px',
      background: colors[currentTone],
      transition: 'background 1000ms ease',
      zIndex: 9999,
      pointerEvents: 'none'
    }} />
  );
}

/**
 * Tone Transition Hook
 * Smooth transitions between tones
 */
export function useToneTransition() {
  const { currentTone } = useCalmness();
  const [isTransitioning, setIsTransitioning] = React.useState(false);
  const prevToneRef = React.useRef(currentTone);
  
  React.useEffect(() => {
    if (prevToneRef.current !== currentTone) {
      setIsTransitioning(true);
      
      // Transition duration
      const timeout = setTimeout(() => {
        setIsTransitioning(false);
      }, 500);
      
      prevToneRef.current = currentTone;
      return () => clearTimeout(timeout);
    }
  }, [currentTone]);
  
  return {
    currentTone,
    isTransitioning,
    fromTone: prevToneRef.current
  };
}

/**
 * Conditional Emphasis Component
 * Only emphasizes when emphasis budget allows
 */
export interface ConditionalEmphasisProps {
  children: React.ReactNode;
  elementId: string;
  condition: boolean;
  level: EmphasisLevel;
}

export function ConditionalEmphasis({
  children,
  elementId,
  condition,
  level
}: ConditionalEmphasisProps) {
  const requestedLevel = condition ? level : 'none';
  
  return (
    <CalmWrapper elementId={elementId} requestedEmphasis={requestedLevel}>
      {children}
    </CalmWrapper>
  );
}

/**
 * Motion-Aware Animation
 * Only animates when motion permissions allow
 */
export interface MotionAwareProps {
  children: React.ReactNode;
  animationType: keyof MotionPermission;
  fallback?: React.ReactNode;
}

export function MotionAware({
  children,
  animationType,
  fallback
}: MotionAwareProps) {
  const { canAnimate } = useCalmness();
  
  const allowed = canAnimate(animationType);
  
  return <>{allowed ? children : (fallback || children)}</>;
}

/**
 * Quiet Mode Indicator
 * Shows when system is in calm state for extended period
 */
export function QuietModeIndicator() {
  const { currentTone, consecutiveHealthyMinutes } = useCalmness();
  
  // Only show after 30+ minutes of health
  if (currentTone !== 'calm' || consecutiveHealthyMinutes < 30) {
    return null;
  }
  
  return (
    <div style={{
      position: 'fixed',
      bottom: '16px',
      right: '16px',
      background: 'rgba(34, 197, 94, 0.1)',
      border: '1px solid rgba(34, 197, 94, 0.3)',
      borderRadius: '6px',
      padding: '8px 12px',
      fontSize: '0.875rem',
      color: 'rgba(34, 197, 94, 1)',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      zIndex: 1000
    }}>
      <span>✓</span>
      <span>All systems normal</span>
      <span style={{ opacity: 0.7 }}>
        ({Math.floor(consecutiveHealthyMinutes)} min)
      </span>
    </div>
  );
}

/**
 * CSS for calm animations
 * Add to global stylesheet
 */
export const CalmAnimationCSS = `
@keyframes calm-pulse {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.85;
    transform: scale(1.02);
  }
}

@media (prefers-reduced-motion: reduce) {
  * {
    animation: none !important;
    transition: none !important;
  }
}
`;

/**
 * Emphasis Priority Hook
 * Automatically handles emphasis based on priority
 */
export function useEmphasisPriority(
  elementId: string,
  priority: 'critical' | 'high' | 'medium' | 'low'
): boolean {
  const { requestEmphasis, releaseEmphasis } = useCalmness();
  
  const levelMap: Record<typeof priority, EmphasisLevel> = {
    critical: 'urgent',
    high: 'strong',
    medium: 'moderate',
    low: 'subtle'
  };
  
  const level = levelMap[priority];
  
  React.useEffect(() => {
    const granted = requestEmphasis(elementId, level);
    
    return () => {
      releaseEmphasis(elementId);
    };
  }, [elementId, level]);
  
  return true; // Always return true, emphasis handled internally
}
