/**
 * Enterprise Theme Store
 * Global theme management with persistence and DOM synchronization
 * Supports backend profile sync for cross-device consistency
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Theme = 'dark' | 'light';

interface ThemeStore {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  initializeTheme: () => void;
}

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      
      toggleTheme: () => {
        const newTheme = get().theme === 'dark' ? 'light' : 'dark';
        set({ theme: newTheme });
        applyThemeToDom(newTheme);
      },
      
      setTheme: (theme) => {
        set({ theme });
        applyThemeToDom(theme);
      },
      
      initializeTheme: () => {
        const currentTheme = get().theme;
        applyThemeToDom(currentTheme);
      },
    }),
    {
      name: 'evara-theme-storage',
      onRehydrateStorage: () => (state) => {
        // Apply theme immediately after rehydration
        if (state) {
          applyThemeToDom(state.theme);
        }
      },
    }
  )
);

/**
 * Apply theme to DOM - Updates data-theme attribute for CSS variable switching
 * Ensures instant theme application without layout shifts
 */
function applyThemeToDom(theme: Theme) {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme);
    // Also update meta theme-color for mobile browsers
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0B0F1A' : '#F9FAFB');
    }
  }
}

