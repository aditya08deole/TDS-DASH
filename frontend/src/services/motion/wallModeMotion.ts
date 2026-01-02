/**
 * Control-Room / Wall-Mode Motion System
 * "Wall displays communicate state, not interaction"
 */

import anime from 'animejs';

export interface WallModeConfig {
  enableMotion: boolean;
  layoutTransitionDuration: number;
  statusBreathingDuration: number;
  incidentRotationInterval: number; // seconds
  mapFocusDuration: number;
  metricUpdateDuration: number;
  fatigueReductionEnabled: boolean;
}

export const DEFAULT_WALL_MODE_CONFIG: WallModeConfig = {
  enableMotion: true,
  layoutTransitionDuration: 2000,      // 2 seconds for calm reconfiguration
  statusBreathingDuration: 6000,       // 6 second breathing cycle (very slow)
  incidentRotationInterval: 45,        // 45 seconds per incident
  mapFocusDuration: 3000,              // 3 seconds to reframe map
  metricUpdateDuration: 1500,          // 1.5 seconds for number changes
  fatigueReductionEnabled: true
};

export type SystemHealth = 'normal' | 'degraded' | 'critical';

/**
 * Enter Wall Mode
 * Reconfigure layout for distance viewing
 */
export function enterWallMode(
  container: HTMLElement,
  config: WallModeConfig = DEFAULT_WALL_MODE_CONFIG
): Promise<void> {
  if (!config.enableMotion) {
    applyWallModeStyles(container, true);
    return Promise.resolve();
  }

  container.classList.add('wall-mode-entering');

  // Phase 1: Fade out non-essential controls
  const controls = container.querySelectorAll('.wall-hide');
  
  return new Promise((resolve) => {
    anime({
      targets: Array.from(controls),
      opacity: [1, 0],
      duration: 600,
      easing: 'easeOutQuad',
      complete: () => {
        controls.forEach(el => {
          (el as HTMLElement).style.display = 'none';
        });

        // Phase 2: Reconfigure layout
        const contentAreas = container.querySelectorAll('.wall-scale');
        
        anime({
          targets: Array.from(contentAreas),
          scale: [1, 1.15],
          padding: ['16px', '24px'],
          duration: config.layoutTransitionDuration,
          easing: 'easeInOutQuad',
          complete: () => {
            applyWallModeStyles(container, true);
            container.classList.remove('wall-mode-entering');
            container.classList.add('wall-mode-active');
            resolve();
          }
        });
      }
    });
  });
}

/**
 * Exit Wall Mode
 * Return to interactive layout
 */
export function exitWallMode(
  container: HTMLElement,
  config: WallModeConfig = DEFAULT_WALL_MODE_CONFIG
): Promise<void> {
  if (!config.enableMotion) {
    applyWallModeStyles(container, false);
    return Promise.resolve();
  }

  container.classList.remove('wall-mode-active');
  container.classList.add('wall-mode-exiting');

  return new Promise((resolve) => {
    // Phase 1: Restore layout scale
    const contentAreas = container.querySelectorAll('.wall-scale');
    
    anime({
      targets: Array.from(contentAreas),
      scale: [1.15, 1],
      padding: ['24px', '16px'],
      duration: config.layoutTransitionDuration,
      easing: 'easeInOutQuad',
      complete: () => {
        // Phase 2: Restore controls
        const controls = container.querySelectorAll('.wall-hide');
        controls.forEach(el => {
          (el as HTMLElement).style.display = '';
        });
        
        anime({
          targets: Array.from(controls),
          opacity: [0, 1],
          duration: 600,
          easing: 'easeOutQuad',
          complete: () => {
            applyWallModeStyles(container, false);
            container.classList.remove('wall-mode-exiting');
            resolve();
          }
        });
      }
    });
  });
}

/**
 * Apply wall mode CSS classes
 */
function applyWallModeStyles(container: HTMLElement, active: boolean): void {
  if (active) {
    container.classList.add('wall-mode');
    container.classList.add('wall-mode-active');
  } else {
    container.classList.remove('wall-mode');
    container.classList.remove('wall-mode-active');
  }
}

/**
 * Status Breathing Animation
 * Very slow emphasis for degraded/critical states
 */
export function startStatusBreathing(
  element: HTMLElement,
  health: SystemHealth,
  config: WallModeConfig = DEFAULT_WALL_MODE_CONFIG
): anime.AnimeInstance | null {
  if (!config.enableMotion || health === 'normal') return null;

  const colors = {
    degraded: {
      from: 'rgba(255, 152, 0, 0.2)',
      to: 'rgba(255, 152, 0, 0.4)'
    },
    critical: {
      from: 'rgba(244, 67, 54, 0.3)',
      to: 'rgba(244, 67, 54, 0.5)'
    }
  };

  const colorSet = colors[health];

  return anime({
    targets: element,
    backgroundColor: [colorSet.from, colorSet.to, colorSet.from],
    duration: config.statusBreathingDuration, // VERY SLOW (6 seconds)
    loop: true,
    easing: 'easeInOutSine'
  });
}

/**
 * Stop status breathing
 */
export function stopStatusBreathing(animation: anime.AnimeInstance | null): void {
  if (animation) {
    animation.pause();
    anime.remove(animation.animatables[0].target);
  }
}

/**
 * Incident Rotation Manager
 * Handles slow cross-fades between incidents
 */
export class IncidentRotationManager {
  private incidents: Array<{ id: string; element: HTMLElement }> = [];
  private currentIndex: number = 0;
  private rotationTimer: NodeJS.Timeout | null = null;
  private config: WallModeConfig;
  private rotationCount: number = 0;

  constructor(config: WallModeConfig = DEFAULT_WALL_MODE_CONFIG) {
    this.config = config;
  }

  public registerIncidents(incidents: Array<{ id: string; element: HTMLElement }>): void {
    this.incidents = incidents;
    
    // Don't rotate if only one critical incident
    if (this.incidents.length <= 1) {
      this.stopRotation();
      if (this.incidents.length === 1) {
        this.incidents[0].element.style.opacity = '1';
      }
      return;
    }

    // Initialize: show first, hide rest
    this.incidents.forEach((inc, idx) => {
      inc.element.style.opacity = idx === 0 ? '1' : '0';
      inc.element.style.display = 'block';
    });

    this.startRotation();
  }

  private startRotation(): void {
    this.stopRotation();

    const interval = this.config.fatigueReductionEnabled
      ? this.getAdaptiveInterval()
      : this.config.incidentRotationInterval * 1000;

    this.rotationTimer = setInterval(() => {
      this.rotateToNext();
    }, interval);
  }

  private rotateToNext(): void {
    if (this.incidents.length <= 1) return;

    const current = this.incidents[this.currentIndex];
    const nextIndex = (this.currentIndex + 1) % this.incidents.length;
    const next = this.incidents[nextIndex];

    // Cross-fade
    anime({
      targets: current.element,
      opacity: [1, 0],
      duration: 1500,
      easing: 'easeInOutQuad'
    });

    anime({
      targets: next.element,
      opacity: [0, 1],
      duration: 1500,
      easing: 'easeInOutQuad'
    });

    this.currentIndex = nextIndex;
    this.rotationCount++;
  }

  private getAdaptiveInterval(): number {
    // Increase interval over time to reduce fatigue
    // After 10 rotations, double the interval
    const base = this.config.incidentRotationInterval * 1000;
    if (this.rotationCount > 10) {
      return base * 2;
    }
    return base;
  }

  public stopRotation(): void {
    if (this.rotationTimer) {
      clearInterval(this.rotationTimer);
      this.rotationTimer = null;
    }
  }

  public destroy(): void {
    this.stopRotation();
    this.incidents = [];
  }
}

/**
 * Animate Metric Update
 * Gentle numeric interpolation
 */
export function animateMetricUpdate(
  element: HTMLElement,
  fromValue: number,
  toValue: number,
  config: WallModeConfig = DEFAULT_WALL_MODE_CONFIG
): Promise<void> {
  if (!config.enableMotion) {
    element.textContent = toValue.toString();
    return Promise.resolve();
  }

  const obj = { value: fromValue };

  return new Promise((resolve) => {
    anime({
      targets: obj,
      value: [fromValue, toValue],
      duration: config.metricUpdateDuration,
      easing: 'easeOutCubic',
      round: 1,
      update: () => {
        element.textContent = Math.round(obj.value).toString();
      },
      complete: () => resolve()
    });
  });
}

/**
 * Wall Map Focus
 * Slow pan to affected area with de-emphasis
 */
export function animateWallMapFocus(
  mapContainer: HTMLElement,
  focusRegion: HTMLElement,
  allRegions: HTMLElement[],
  config: WallModeConfig = DEFAULT_WALL_MODE_CONFIG
): Promise<void> {
  if (!config.enableMotion) return Promise.resolve();

  return new Promise((resolve) => {
    // De-emphasize other regions
    const otherRegions = allRegions.filter(r => r !== focusRegion);
    
    anime({
      targets: otherRegions,
      opacity: [1, 0.3],
      filter: ['saturate(100%)', 'saturate(50%)'],
      duration: config.mapFocusDuration,
      easing: 'easeInOutQuad'
    });

    // Emphasize focus region
    anime({
      targets: focusRegion,
      opacity: [1, 1],
      scale: [1, 1.05],
      duration: config.mapFocusDuration,
      easing: 'easeOutCubic',
      complete: () => resolve()
    });
  });
}

/**
 * Clear Wall Map Focus
 * Restore all regions to normal
 */
export function clearWallMapFocus(
  allRegions: HTMLElement[],
  config: WallModeConfig = DEFAULT_WALL_MODE_CONFIG
): Promise<void> {
  if (!config.enableMotion) return Promise.resolve();

  return new Promise((resolve) => {
    anime({
      targets: allRegions,
      opacity: 1,
      scale: 1,
      filter: 'saturate(100%)',
      duration: config.mapFocusDuration,
      easing: 'easeInOutQuad',
      complete: () => resolve()
    });
  });
}
