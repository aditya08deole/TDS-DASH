/**
 * Professional Map Styling for Dark/Light Themes
 * Infrastructure-grade aesthetics for operations centers
 */

export const getDarkMapTiles = () => ({
  url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
  subdomains: 'abcd',
  maxZoom: 20
});

export const getLightMapTiles = () => ({
  url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
  subdomains: 'abcd',
  maxZoom: 20
});

export const mapContainerStyle = {
  width: '100%',
  height: '100%',
  borderRadius: '16px',
  overflow: 'hidden'
};

export const getMapStyles = (theme: 'dark' | 'light') => {
  const isDark = theme === 'dark';
  
  return {
    container: {
      backgroundColor: isDark ? 'var(--bg-primary)' : 'var(--bg-secondary)',
      border: `1px solid ${isDark ? 'var(--border-default)' : 'var(--border-subtle)'}`,
      boxShadow: 'var(--shadow-lg)',
      borderRadius: '16px',
      overflow: 'hidden'
    },
    controlButton: {
      backgroundColor: isDark ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.95)',
      border: `1px solid ${isDark ? 'var(--border-default)' : 'var(--border-subtle)'}`,
      color: isDark ? 'var(--text-primary)' : 'var(--text-primary)',
      backdropFilter: 'blur(8px)'
    }
  };
};
