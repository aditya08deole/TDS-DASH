/**
 * Visual Grammar System
 * 
 * Consistent visual language with FIXED meanings that NEVER change across screens or modes.
 * Operators must never reinterpret what a color, icon, shape, or motion means.
 * 
 * Core Principle: One visual element = One meaning, always.
 */

/**
 * Color Grammar
 * Each color has ONE meaning across the entire system
 */
export const ColorGrammar = {
  // Severity scale (NEVER use these colors for anything else)
  severity: {
    emergency: '#dc2626',   // ONLY for public safety risk requiring immediate action
    critical: '#ef4444',    // ONLY for system failures requiring urgent attention
    high: '#f97316',        // ONLY for important issues requiring response
    medium: '#f59e0b',      // ONLY for situations to monitor
    low: '#3b82f6',         // ONLY for informational notices
    resolved: '#22c55e'     // ONLY for confirmed resolution
  },
  
  // Status scale (NEVER use for severity)
  status: {
    online: '#22c55e',      // ONLY for actively communicating devices
    offline: '#94a3b8',     // ONLY for non-communicating devices
    degraded: '#f59e0b',    // ONLY for partially functional devices
    maintenance: '#8b5cf6', // ONLY for scheduled maintenance
    error: '#ef4444'        // ONLY for device malfunction
  },
  
  // Data confidence scale (NEVER use for status or severity)
  confidence: {
    high: '#22c55e',        // ONLY for reliable, validated data
    medium: '#f59e0b',      // ONLY for questionable data
    low: '#f97316',         // ONLY for unreliable data
    none: '#ef4444'         // ONLY for invalid or missing data
  },
  
  // Action urgency (NEVER use for status)
  urgency: {
    immediate: '#dc2626',   // ONLY for actions needed within 1 minute
    urgent: '#f97316',      // ONLY for actions needed within 15 minutes
    prompt: '#f59e0b',      // ONLY for actions needed within 1 hour
    routine: '#3b82f6'      // ONLY for normal-priority actions
  },
  
  // Neutral colors (safe for general UI)
  neutral: {
    background: '#0f172a',
    surface: '#1e293b',
    border: '#334155',
    text: '#f1f5f9',
    textSecondary: '#cbd5e1',
    disabled: '#64748b'
  }
} as const;

/**
 * Icon Grammar
 * Each icon has ONE meaning across the entire system
 */
export const IconGrammar = {
  // Severity icons (match color grammar)
  severity: {
    emergency: 'alert-octagon',    // 8-sided = highest severity
    critical: 'alert-circle',      // Circle = critical
    high: 'alert-triangle',        // Triangle = warning
    medium: 'info',                // i = informational
    low: 'info'                    // Same as medium but different color
  },
  
  // Status icons
  status: {
    online: 'check-circle',        // Check = working
    offline: 'x-circle',           // X = not working
    degraded: 'alert-triangle',    // Triangle = partial
    maintenance: 'tool',           // Tool = maintenance
    error: 'x-octagon'             // X octagon = malfunction
  },
  
  // Actions (imperative verbs)
  actions: {
    acknowledge: 'check',          // Confirm awareness
    investigate: 'search',         // Look deeper
    escalate: 'arrow-up',          // Move up chain
    resolve: 'check-circle',       // Mark complete
    dismiss: 'x',                  // Remove from view
    contact: 'phone',              // Call someone
    document: 'file-text',         // Create record
    override: 'shield'             // Manual control
  },
  
  // Navigation
  navigation: {
    home: 'home',
    map: 'map',
    list: 'list',
    settings: 'settings',
    help: 'help-circle',
    back: 'arrow-left',
    forward: 'arrow-right',
    up: 'arrow-up',
    down: 'arrow-down'
  },
  
  // Data types
  dataTypes: {
    device: 'cpu',
    location: 'map-pin',
    alert: 'bell',
    incident: 'alert-octagon',
    user: 'user',
    report: 'file-text',
    chart: 'bar-chart-2',
    time: 'clock'
  }
} as const;

/**
 * Shape Grammar
 * Each shape conveys meaning through form
 */
export const ShapeGrammar = {
  severity: {
    emergency: 'diamond',      // Most angular = highest severity
    critical: 'circle',        // Contained but prominent
    high: 'triangle',          // Pointed = warning
    medium: 'square',          // Stable = monitor
    low: 'circle'              // Smooth = low concern
  },
  
  status: {
    online: 'circle',          // Complete = working
    offline: 'circle',         // Same shape, different fill
    degraded: 'triangle',      // Unstable
    maintenance: 'square',     // Solid and planned
    error: 'diamond'           // Broken symmetry
  }
} as const;

/**
 * Motion Grammar
 * Motion ONLY for abnormal conditions (preserves calmness in normal operation)
 */
export const MotionGrammar = {
  // Pulse (slow, gentle breathing)
  pulse: {
    emergency: {
      duration: '2s',          // Fast pulse = urgent
      scale: 1.1,
      opacity: [1, 0.7, 1]
    },
    critical: {
      duration: '3s',          // Medium pulse = important
      scale: 1.05,
      opacity: [1, 0.8, 1]
    },
    // NO pulse for lower severities (stay calm)
  },
  
  // Slide-in (for new alerts)
  slideIn: {
    duration: '400ms',
    easing: 'ease-out',
    from: 'translateX(100%)',
    to: 'translateX(0)'
  },
  
  // Fade (for dismissals)
  fade: {
    duration: '300ms',
    easing: 'ease-in',
    from: 1,
    to: 0
  },
  
  // BANNED motions (never use these)
  banned: {
    flash: 'NEVER - causes panic and eye strain',
    blink: 'NEVER - difficult to read, stressful',
    spin: 'NEVER - distracting, nauseating',
    bounce: 'NEVER - unprofessional, distracting',
    shake: 'NEVER - error-pattern from desktop systems'
  }
} as const;

/**
 * Typography Grammar
 * Font size and weight convey information hierarchy
 */
export const TypographyGrammar = {
  // Hierarchy (operator scans top to bottom)
  hierarchy: {
    critical: {
      size: '2rem',            // 32px - Impossible to miss
      weight: '700',           // Bold
      lineHeight: '1.2',
      letterSpacing: '0.02em'
    },
    primary: {
      size: '1.5rem',          // 24px - Main headings
      weight: '600',           // Semibold
      lineHeight: '1.3',
      letterSpacing: '0.01em'
    },
    secondary: {
      size: '1.125rem',        // 18px - Subheadings
      weight: '500',           // Medium
      lineHeight: '1.4',
      letterSpacing: '0'
    },
    body: {
      size: '1rem',            // 16px - Normal text
      weight: '400',           // Regular
      lineHeight: '1.5',
      letterSpacing: '0'
    },
    caption: {
      size: '0.875rem',        // 14px - Supporting info
      weight: '400',           // Regular
      lineHeight: '1.4',
      letterSpacing: '0'
    }
  },
  
  // Special cases
  numeric: {
    size: '1.25rem',           // 20px - Numbers are harder to read
    weight: '600',             // Medium-bold for clarity
    fontFamily: 'JetBrains Mono, monospace',  // Monospace for scanning
    letterSpacing: '0.05em'    // Extra spacing for digits
  },
  
  // Minimum sizes for readability
  minimums: {
    incident: '1.125rem',      // 18px minimum during incidents
    normal: '0.875rem',        // 14px minimum during normal operation
    legal: '0.75rem'           // 12px absolute minimum (regulatory text only)
  }
} as const;

/**
 * Spacing Grammar
 * White space prevents cognitive overload
 */
export const SpacingGrammar = {
  // Critical information must breathe
  critical: {
    padding: '2rem',           // 32px around emergency content
    margin: '1.5rem',          // 24px between emergency items
    gap: '1rem'                // 16px between elements
  },
  
  // Normal operation can be denser
  normal: {
    padding: '1rem',           // 16px standard padding
    margin: '0.75rem',         // 12px between items
    gap: '0.5rem'              // 8px between elements
  },
  
  // Dense mode (analytical view only)
  dense: {
    padding: '0.5rem',         // 8px compact padding
    margin: '0.5rem',          // 8px between items
    gap: '0.25rem'             // 4px between elements
  }
} as const;

/**
 * Container Grammar
 * Container appearance conveys urgency
 */
export const ContainerGrammar = {
  emergency: {
    background: 'rgba(220, 38, 38, 0.1)',      // Red tint
    border: '2px solid #dc2626',                // Thick red border
    borderRadius: '8px',
    boxShadow: '0 0 20px rgba(220, 38, 38, 0.3)'  // Red glow
  },
  
  critical: {
    background: 'rgba(239, 68, 68, 0.08)',     // Lighter red tint
    border: '2px solid #ef4444',
    borderRadius: '8px',
    boxShadow: '0 4px 12px rgba(239, 68, 68, 0.2)'
  },
  
  warning: {
    background: 'rgba(249, 115, 22, 0.06)',    // Orange tint
    border: '1px solid #f97316',
    borderRadius: '6px',
    boxShadow: 'none'
  },
  
  info: {
    background: 'rgba(59, 130, 246, 0.05)',    // Blue tint
    border: '1px solid #3b82f6',
    borderRadius: '6px',
    boxShadow: 'none'
  },
  
  neutral: {
    background: '#1e293b',                      // Surface color
    border: '1px solid #334155',
    borderRadius: '6px',
    boxShadow: 'none'
  }
} as const;

/**
 * Button Grammar
 * Button appearance conveys action consequence
 */
export const ButtonGrammar = {
  // Destructive actions (data loss, system impact)
  destructive: {
    background: '#dc2626',
    hoverBackground: '#b91c1c',
    color: '#ffffff',
    border: 'none',
    minWidth: '120px',
    height: '44px',              // Large touch target
    fontSize: '1rem',
    fontWeight: '600',
    requiresConfirmation: true,
    confirmationDelay: 3000      // 3 second delay
  },
  
  // High-impact actions (reversible but significant)
  highImpact: {
    background: '#f97316',
    hoverBackground: '#ea580c',
    color: '#ffffff',
    border: 'none',
    minWidth: '100px',
    height: '40px',
    fontSize: '0.875rem',
    fontWeight: '500',
    requiresConfirmation: true,
    confirmationDelay: 2000      // 2 second delay
  },
  
  // Primary actions (safe, common)
  primary: {
    background: '#3b82f6',
    hoverBackground: '#2563eb',
    color: '#ffffff',
    border: 'none',
    minWidth: '80px',
    height: '36px',
    fontSize: '0.875rem',
    fontWeight: '500',
    requiresConfirmation: false,
    confirmationDelay: 0
  },
  
  // Secondary actions (navigation, view changes)
  secondary: {
    background: 'transparent',
    hoverBackground: 'rgba(255, 255, 255, 0.1)',
    color: '#cbd5e1',
    border: '1px solid #475569',
    minWidth: '80px',
    height: '36px',
    fontSize: '0.875rem',
    fontWeight: '400',
    requiresConfirmation: false,
    confirmationDelay: 0
  }
} as const;

/**
 * State Indicator Grammar
 * Visual patterns for different system states
 */
export const StateGrammar = {
  normal: {
    uiTone: 'calm',
    motionEnabled: false,
    colorSaturation: 0.7,        // Muted colors
    contrastRatio: 4.5,          // WCAG AA
    animationDuration: '300ms'
  },
  
  degraded: {
    uiTone: 'alert',
    motionEnabled: true,         // Subtle pulse on warnings
    colorSaturation: 0.9,
    contrastRatio: 7,            // WCAG AAA
    animationDuration: '400ms'
  },
  
  incident: {
    uiTone: 'decisive',
    motionEnabled: true,         // Slow pulse on critical items
    colorSaturation: 1.0,        // Full saturation
    contrastRatio: 7,            // Maximum contrast
    animationDuration: '2000ms'  // Slow, calm motion
  }
} as const;

/**
 * Validation: Enforce consistent usage
 */
export function validateColorUsage(
  color: string,
  context: 'severity' | 'status' | 'confidence' | 'urgency' | 'neutral'
): boolean {
  const validColors = Object.values(ColorGrammar[context]);
  return validColors.includes(color);
}

export function getSemanticColor(
  type: 'severity' | 'status' | 'confidence' | 'urgency',
  value: string
): string {
  return (ColorGrammar[type] as any)[value] || ColorGrammar.neutral.text;
}

export function getSemanticIcon(
  type: 'severity' | 'status' | 'actions' | 'navigation' | 'dataTypes',
  value: string
): string {
  return (IconGrammar[type] as any)[value] || 'help-circle';
}

/**
 * Accessibility Grammar
 * Ensure all visual grammar meets accessibility standards
 */
export const AccessibilityGrammar = {
  // Minimum contrast ratios (WCAG AAA for safety-critical)
  contrast: {
    normalText: 7,          // WCAG AAA
    largeText: 4.5,         // WCAG AA for 18px+
    critical: 10            // Extra high for incidents
  },
  
  // Touch targets (larger during incidents)
  touchTargets: {
    minimum: 44,            // iOS/Android guideline
    incident: 56,           // Extra large during emergencies
    spacing: 8              // Gap between targets
  },
  
  // Focus indicators (always visible)
  focus: {
    outline: '3px solid #3b82f6',
    outlineOffset: '2px',
    borderRadius: '4px'
  },
  
  // Motion preferences
  motion: {
    respectReducedMotion: true,
    fallbackToInstant: true
  }
} as const;
