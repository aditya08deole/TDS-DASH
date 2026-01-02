/**
 * Incident Mode Animations
 * 
 * Calm, restrained animations for incident mode.
 * Designed to indicate urgency without causing cognitive stress.
 */

export const incidentModeAnimations = `
  /* Slow pulse for critical elements */
  @keyframes pulse-slow {
    0%, 100% {
      opacity: 1;
    }
    50% {
      opacity: 0.7;
    }
  }
  
  .animate-pulse-slow {
    animation: pulse-slow 3s cubic-bezier(0.4, 0, 0.6, 1) infinite;
  }
  
  /* Gentle ripple for location indicators */
  @keyframes ripple {
    0% {
      transform: scale(1);
      opacity: 1;
    }
    100% {
      transform: scale(2);
      opacity: 0;
    }
  }
  
  .animate-ripple {
    animation: ripple 2s cubic-bezier(0, 0, 0.2, 1) infinite;
  }
  
  /* Fade in for panel transitions */
  @keyframes fade-in {
    from {
      opacity: 0;
      transform: translateY(-10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  
  .animate-fade-in {
    animation: fade-in 0.3s ease-out;
  }
  
  /* Slide down for incident mode panel */
  @keyframes slide-down {
    from {
      transform: translateY(-100%);
    }
    to {
      transform: translateY(0);
    }
  }
  
  .animate-slide-down {
    animation: slide-down 0.4s ease-out;
  }
  
  /* Status indicator pulse (minimal) */
  @keyframes status-pulse {
    0%, 100% {
      box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7);
    }
    50% {
      box-shadow: 0 0 0 6px rgba(239, 68, 68, 0);
    }
  }
  
  .animate-status-pulse {
    animation: status-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
  }
  
  /* Incident mode layout states */
  .incident-mode-active {
    /* Reduce motion for accessibility */
    @media (prefers-reduced-motion: reduce) {
      * {
        animation: none !important;
        transition: none !important;
      }
    }
  }
  
  /* Text size scaling for incident mode */
  .text-scale-110 {
    font-size: 110%;
  }
  
  .text-scale-110 h1 {
    font-size: 2.2rem;
  }
  
  .text-scale-110 h2 {
    font-size: 1.8rem;
  }
  
  .text-scale-110 h3 {
    font-size: 1.5rem;
  }
  
  /* Hide secondary UI in incident mode */
  .hide-secondary-ui .secondary-nav,
  .hide-secondary-ui .analytics-panel,
  .hide-secondary-ui .configuration-panel,
  .hide-secondary-ui .non-critical-alert {
    display: none !important;
  }
  
  /* Increased contrast for incident mode */
  .incident-mode-active {
    --text-primary: rgba(255, 255, 255, 1);
    --text-secondary: rgba(229, 231, 235, 1);
    --text-muted: rgba(156, 163, 175, 1);
  }
  
  /* Focus indicators for keyboard navigation */
  .incident-mode-active button:focus-visible,
  .incident-mode-active a:focus-visible,
  .incident-mode-active [tabindex]:focus-visible {
    outline: 3px solid #3b82f6;
    outline-offset: 2px;
  }
  
  /* Emergency color palette (restrained) */
  .emergency-border {
    border-color: #dc2626;
  }
  
  .critical-border {
    border-color: #ea580c;
  }
  
  .emergency-bg {
    background-color: rgba(220, 38, 38, 0.1);
  }
  
  .critical-bg {
    background-color: rgba(234, 88, 12, 0.1);
  }
  
  /* Map focus overlay */
  .map-incident-focus {
    position: relative;
  }
  
  .map-incident-focus::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(
      circle at center,
      transparent 0%,
      transparent 40%,
      rgba(0, 0, 0, 0.6) 100%
    );
    pointer-events: none;
    z-index: 1;
  }
  
  /* Calm notification style (no flashing) */
  .incident-notification {
    border-left: 4px solid #dc2626;
    background: linear-gradient(
      90deg,
      rgba(220, 38, 38, 0.2) 0%,
      rgba(220, 38, 38, 0.05) 100%
    );
  }
  
  /* High contrast mode support */
  @media (prefers-contrast: high) {
    .incident-mode-active {
      --text-primary: #ffffff;
      --text-secondary: #f3f4f6;
      --bg-primary: #000000;
      border-width: 2px;
    }
  }
`;

/**
 * Apply incident mode styles to document
 */
export function applyIncidentModeStyles() {
  const styleId = 'incident-mode-animations';
  
  // Check if already applied
  if (document.getElementById(styleId)) return;
  
  const styleElement = document.createElement('style');
  styleElement.id = styleId;
  styleElement.textContent = incidentModeAnimations;
  document.head.appendChild(styleElement);
}

/**
 * Remove incident mode styles from document
 */
export function removeIncidentModeStyles() {
  const styleElement = document.getElementById('incident-mode-animations');
  if (styleElement) {
    styleElement.remove();
  }
}
