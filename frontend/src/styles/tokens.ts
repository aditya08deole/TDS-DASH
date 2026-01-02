/**
 * Design Token System
 * 
 * Centralized design tokens for long-term maintainability and theming.
 * Supports technology evolution (CSS variables, Tailwind, CSS-in-JS, etc.)
 */

/**
 * Color Tokens
 */
export const ColorTokens = {
  // Primary palette
  primary: {
    50: '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#3b82f6',
    600: '#2563eb',
    700: '#1d4ed8',
    800: '#1e40af',
    900: '#1e3a8a',
    950: '#172554'
  },
  
  // Secondary palette
  secondary: {
    50: '#f8fafc',
    100: '#f1f5f9',
    200: '#e2e8f0',
    300: '#cbd5e1',
    400: '#94a3b8',
    500: '#64748b',
    600: '#475569',
    700: '#334155',
    800: '#1e293b',
    900: '#0f172a',
    950: '#020617'
  },
  
  // Semantic colors
  success: {
    light: '#86efac',
    DEFAULT: '#22c55e',
    dark: '#15803d'
  },
  
  warning: {
    light: '#fcd34d',
    DEFAULT: '#f59e0b',
    dark: '#b45309'
  },
  
  error: {
    light: '#fca5a5',
    DEFAULT: '#ef4444',
    dark: '#b91c1c'
  },
  
  info: {
    light: '#93c5fd',
    DEFAULT: '#3b82f6',
    dark: '#1e40af'
  },
  
  // Severity colors (for alerts)
  severity: {
    low: '#10b981',
    medium: '#f59e0b',
    high: '#f97316',
    critical: '#ef4444',
    emergency: '#dc2626'
  },
  
  // Data confidence colors
  confidence: {
    high: '#22c55e',
    medium: '#f59e0b',
    low: '#f97316',
    none: '#ef4444'
  },
  
  // Chart colors (accessible palette)
  chart: {
    1: '#3b82f6',
    2: '#10b981',
    3: '#f59e0b',
    4: '#8b5cf6',
    5: '#ef4444',
    6: '#06b6d4',
    7: '#f97316',
    8: '#ec4899',
    9: '#14b8a6',
    10: '#eab308'
  }
} as const;

/**
 * Spacing Tokens
 */
export const SpacingTokens = {
  0: '0px',
  1: '0.25rem',   // 4px
  2: '0.5rem',    // 8px
  3: '0.75rem',   // 12px
  4: '1rem',      // 16px
  5: '1.25rem',   // 20px
  6: '1.5rem',    // 24px
  8: '2rem',      // 32px
  10: '2.5rem',   // 40px
  12: '3rem',     // 48px
  16: '4rem',     // 64px
  20: '5rem',     // 80px
  24: '6rem'      // 96px
} as const;

/**
 * Typography Tokens
 */
export const TypographyTokens = {
  fontFamily: {
    sans: 'Inter, system-ui, -apple-system, sans-serif',
    mono: 'JetBrains Mono, Consolas, monospace'
  },
  
  fontSize: {
    xs: '0.75rem',      // 12px
    sm: '0.875rem',     // 14px
    base: '1rem',       // 16px
    lg: '1.125rem',     // 18px
    xl: '1.25rem',      // 20px
    '2xl': '1.5rem',    // 24px
    '3xl': '1.875rem',  // 30px
    '4xl': '2.25rem',   // 36px
    '5xl': '3rem'       // 48px
  },
  
  fontWeight: {
    light: '300',
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700'
  },
  
  lineHeight: {
    tight: '1.25',
    normal: '1.5',
    relaxed: '1.75'
  },
  
  letterSpacing: {
    tight: '-0.025em',
    normal: '0',
    wide: '0.025em',
    wider: '0.05em',
    widest: '0.1em'
  }
} as const;

/**
 * Border Tokens
 */
export const BorderTokens = {
  width: {
    0: '0px',
    1: '1px',
    2: '2px',
    4: '4px',
    8: '8px'
  },
  
  radius: {
    none: '0',
    sm: '0.125rem',    // 2px
    DEFAULT: '0.25rem', // 4px
    md: '0.375rem',    // 6px
    lg: '0.5rem',      // 8px
    xl: '0.75rem',     // 12px
    '2xl': '1rem',     // 16px
    full: '9999px'
  }
} as const;

/**
 * Shadow Tokens
 */
export const ShadowTokens = {
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
  DEFAULT: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  '2xl': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
  inner: 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)',
  none: 'none'
} as const;

/**
 * Animation Tokens
 */
export const AnimationTokens = {
  duration: {
    fast: '150ms',
    DEFAULT: '300ms',
    slow: '500ms',
    slower: '1000ms'
  },
  
  timing: {
    linear: 'linear',
    easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
    easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
    easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)'
  }
} as const;

/**
 * Breakpoint Tokens
 */
export const BreakpointTokens = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px'
} as const;

/**
 * Z-Index Tokens
 */
export const ZIndexTokens = {
  dropdown: 1000,
  sticky: 1020,
  fixed: 1030,
  modalBackdrop: 1040,
  modal: 1050,
  popover: 1060,
  tooltip: 1070
} as const;

/**
 * Theme Definition
 */
export interface Theme {
  name: string;
  colors: typeof ColorTokens;
  spacing: typeof SpacingTokens;
  typography: typeof TypographyTokens;
  borders: typeof BorderTokens;
  shadows: typeof ShadowTokens;
  animations: typeof AnimationTokens;
  breakpoints: typeof BreakpointTokens;
  zIndex: typeof ZIndexTokens;
}

/**
 * Default (Dark) Theme
 */
export const DarkTheme: Theme = {
  name: 'dark',
  colors: ColorTokens,
  spacing: SpacingTokens,
  typography: TypographyTokens,
  borders: BorderTokens,
  shadows: ShadowTokens,
  animations: AnimationTokens,
  breakpoints: BreakpointTokens,
  zIndex: ZIndexTokens
};

/**
 * Light Theme
 */
export const LightTheme: Theme = {
  name: 'light',
  colors: {
    ...ColorTokens,
    // Override for light theme
    secondary: {
      50: '#0f172a',
      100: '#1e293b',
      200: '#334155',
      300: '#475569',
      400: '#64748b',
      500: '#94a3b8',
      600: '#cbd5e1',
      700: '#e2e8f0',
      800: '#f1f5f9',
      900: '#f8fafc',
      950: '#ffffff'
    }
  },
  spacing: SpacingTokens,
  typography: TypographyTokens,
  borders: BorderTokens,
  shadows: ShadowTokens,
  animations: AnimationTokens,
  breakpoints: BreakpointTokens,
  zIndex: ZIndexTokens
};

/**
 * Apply theme to document
 */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  
  // Apply color tokens
  Object.entries(theme.colors.primary).forEach(([key, value]) => {
    root.style.setProperty(`--color-primary-${key}`, value);
  });
  
  Object.entries(theme.colors.secondary).forEach(([key, value]) => {
    root.style.setProperty(`--color-secondary-${key}`, value);
  });
  
  // Apply spacing tokens
  Object.entries(theme.spacing).forEach(([key, value]) => {
    root.style.setProperty(`--spacing-${key}`, value);
  });
  
  // Apply typography tokens
  root.style.setProperty('--font-sans', theme.typography.fontFamily.sans);
  root.style.setProperty('--font-mono', theme.typography.fontFamily.mono);
  
  Object.entries(theme.typography.fontSize).forEach(([key, value]) => {
    root.style.setProperty(`--text-${key}`, value);
  });
  
  // Apply border tokens
  Object.entries(theme.borders.radius).forEach(([key, value]) => {
    root.style.setProperty(`--radius-${key}`, value);
  });
  
  // Apply shadow tokens
  Object.entries(theme.shadows).forEach(([key, value]) => {
    root.style.setProperty(`--shadow-${key}`, value);
  });
  
  // Apply animation tokens
  Object.entries(theme.animations.duration).forEach(([key, value]) => {
    root.style.setProperty(`--duration-${key}`, value);
  });
  
  // Apply z-index tokens
  Object.entries(theme.zIndex).forEach(([key, value]) => {
    root.style.setProperty(`--z-${key}`, String(value));
  });
  
  console.log(`Theme applied: ${theme.name}`);
}

/**
 * Get CSS variable value
 */
export function getCSSVariable(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

/**
 * Set CSS variable value
 */
export function setCSSVariable(name: string, value: string) {
  document.documentElement.style.setProperty(name, value);
}

/**
 * Theme Hook
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ThemeStore {
  currentTheme: Theme;
  themeName: 'dark' | 'light' | 'auto';
  
  setTheme: (name: 'dark' | 'light' | 'auto') => void;
  customizeTheme: (overrides: Partial<Theme>) => void;
}

export const useTheme = create<ThemeStore>()(
  persist(
    (set, get) => ({
      currentTheme: DarkTheme,
      themeName: 'dark',
      
      setTheme: (name) => {
        let theme: Theme;
        
        if (name === 'auto') {
          // Use system preference
          const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
          theme = prefersDark ? DarkTheme : LightTheme;
        } else {
          theme = name === 'dark' ? DarkTheme : LightTheme;
        }
        
        applyTheme(theme);
        set({ currentTheme: theme, themeName: name });
      },
      
      customizeTheme: (overrides) => {
        const current = get().currentTheme;
        const customized = {
          ...current,
          ...overrides
        };
        
        applyTheme(customized);
        set({ currentTheme: customized });
      }
    }),
    {
      name: 'theme-preference',
      version: 1
    }
  )
);

/**
 * Initialize theme on app load
 */
export function initializeTheme() {
  const store = useTheme.getState();
  applyTheme(store.currentTheme);
  
  // Listen for system theme changes
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (store.themeName === 'auto') {
      store.setTheme('auto');
    }
  });
}

/**
 * Component-specific design tokens
 */
export const ComponentTokens = {
  button: {
    height: {
      sm: '2rem',
      md: '2.5rem',
      lg: '3rem'
    },
    padding: {
      sm: '0.5rem 1rem',
      md: '0.75rem 1.5rem',
      lg: '1rem 2rem'
    }
  },
  
  input: {
    height: {
      sm: '2rem',
      md: '2.5rem',
      lg: '3rem'
    },
    padding: '0.5rem 0.75rem'
  },
  
  card: {
    padding: '1.5rem',
    radius: '0.5rem',
    shadow: ShadowTokens.md
  },
  
  modal: {
    maxWidth: {
      sm: '28rem',
      md: '40rem',
      lg: '56rem',
      xl: '72rem'
    },
    backdrop: 'rgba(0, 0, 0, 0.5)'
  },
  
  table: {
    rowHeight: '3rem',
    headerHeight: '3.5rem',
    cellPadding: '0.75rem 1rem'
  },
  
  sidebar: {
    widthCollapsed: '4rem',
    widthExpanded: '16rem',
    transition: '300ms ease-in-out'
  }
} as const;

/**
 * Accessibility tokens
 */
export const A11yTokens = {
  focus: {
    ring: '2px solid var(--color-primary-500)',
    offset: '2px'
  },
  
  contrast: {
    minimum: 4.5, // WCAG AA
    enhanced: 7    // WCAG AAA
  },
  
  touch: {
    minTarget: '44px' // iOS and Android guidelines
  },
  
  motion: {
    reducedMotion: '@media (prefers-reduced-motion: reduce)'
  }
} as const;
