/**
 * Control-Room / Wall-Mode Motion System
 * "State, not interaction" - Passive viewing from distance
 */

import anime from 'animejs';

export type SystemHealth = 'normal' | 'degraded' | 'critical';

export interface WallMotionConfig {
  enableMotion: boolean;
  modeTransitionDuration: number;
  rotationDuration: number;
  rotationInterval: number;
  emphasisCycleDuration: number;
  metricUpdateDuration: number;
}

export const DEFAULT_WALL_CONFIG: WallMotionConfig = {
  enableMotion: true,
  modeTransitionDuration: 2000,  // 2s for calm reconfiguration
  rotationDuration: 1500,         // 1.5s gentle cross-fade
  rotationInterval: 15000,        // 15s per incident
  emphasisCycleDuration: 4000,    // 4s slow breathing
  metricUpdateDuration: 800       // 0.8s smooth number changes
};

/**
 * Enter Wall Mode
 * Calm layout reconfiguration
 */
export function enterWallMode(
  container: HTMLElement,
  config: WallMotionConfig = DEFAULT_WALL_CONFIG
): Promise<void> {
  if (!config.enableMotion) {
    applyWallModeStyles(container);
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    // Fade out controls
    const controls = container.querySelectorAll('.wall-hide');
    anime({
      targets: Array.from(controls),
      opacity: [1, 0],
      duration: config.modeTransitionDuration * 0.4,
      easing: 'easeOutQuad',
      complete: () => {
        controls.forEach(el => ((el as HTMLElement).style.display = 'none'));
      }
    });

    // Scale typography and spacing
    anime({
      targets: container.querySelectorAll('.wall-scale-text'),
      fontSize: ['1em', '1.4em'],
      duration: config.modeTransitionDuration,
      easing: 'easeInOutQuad'
    });

    // Recompose layout
    anime({
      targets: container,
      padding: ['20px', '40px'],
      duration: config.modeTransitionDuration,
      easing: 'easeInOutQuad',
      complete: () => {
        applyWallModeStyles(container);
        resolve();
      }
    });
  });
}

/**
 * Exit Wall Mode
 */
export function exitWallMode(
  container: HTMLElement,
  config: WallMotionConfig = DEFAULT_WALL_CONFIG
): Promise<void> {
  if (!config.enableMotion) {
    removeWallModeStyles(container);
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    // Restore controls
    const controls = container.querySelectorAll('.wall-hide');
    controls.forEach(el => ((el as HTMLElement).style.display = ''));
    
    anime({
      targets: Array.from(controls),
      opacity: [0, 1],
      duration: config.modeTransitionDuration * 0.4,
      easing: 'easeInQuad'
    });

    // Restore typography
    anime({
      targets: container.querySelectorAll('.wall-scale-text'),
      fontSize: ['1.4em', '1em'],
      duration: config.modeTransitionDuration,
      easing: 'easeInOutQuad'
    });

    // Restore layout
    anime({
      targets: container,
      padding: ['40px', '20px'],
      duration: config.modeTransitionDuration,
      easing: 'easeInOutQuad',
      complete: () => {
        removeWallModeStyles(container);
        resolve();
      }
    });
  });
}

function applyWallModeStyles(container: HTMLElement): void {
  container.classList.add('wall-mode-active');
}

function removeWallModeStyles(container: HTMLElement): void {
  container.classList.remove('wall-mode-active');
}

/**
 * Health Status Breathing Animation
 * Very slow emphasis for degraded/critical
 */
export function startHealthStatusEmphasis(
  element: HTMLElement,
  health: SystemHealth,
  config: WallMotionConfig = DEFAULT_WALL_CONFIG
): anime.AnimeInstance | null {
  if (!config.enableMotion || health === 'normal') return null;

  anime.remove(element);

  const colors = {
    degraded: {
      from: 'rgba(255, 152, 0, 0.3)',
      to: 'rgba(255, 152, 0, 0.7)'
    },
    critical: {
      from: 'rgba(244, 67, 54, 0.3)',
      to: 'rgba(244, 67, 54, 0.8)'
    }
  };

  const colorScheme = colors[health as 'degraded' | 'critical'];

  return anime({
    targets: element,
    backgroundColor: [colorScheme.from, colorScheme.to, colorScheme.from],
    duration: config.emphasisCycleDuration,
    easing: 'easeInOutQuad',
    loop: true
  });
}

export function stopHealthStatusEmphasis(element: HTMLElement): void {
  anime.remove(element);
  element.style.backgroundColor = '';
}

/**
 * Incident Rotation Manager
 * Slow cross-fade between incidents
 */
export class IncidentRotationManager {
  private incidents: Array<{ id: string; element: HTMLElement }> = [];
  private currentIndex: number = 0;
  private rotationTimer: NodeJS.Timeout | null = null;
  private config: WallMotionConfig;

  constructor(config: WallMotionConfig = DEFAULT_WALL_CONFIG) {
    this.config = config;
  }

  public registerIncidents(incidents: Array<{ id: string; element: HTMLElement }>): void {
    this.incidents = incidents;
    
    // Show first, hide rest
    this.incidents.forEach((inc, idx) => {
      inc.element.style.opacity = idx === 0 ? '1' : '0';
      inc.element.style.display = idx === 0 ? 'block' : 'none';
    });
  }

  public startRotation(): void {
    if (this.incidents.length <= 1) return; // Don't rotate single incidents
    
    this.stopRotation();
    
    this.rotationTimer = setInterval(() => {
      this.rotateToNext();
    }, this.config.rotationInterval);
  }

  public stopRotation(): void {
    if (this.rotationTimer) {
      clearInterval(this.rotationTimer);
      this.rotationTimer = null;
    }
  }

  private rotateToNext(): void {
    if (this.incidents.length <= 1) return;

    const current = this.incidents[this.currentIndex];
    const nextIndex = (this.currentIndex + 1) % this.incidents.length;
    const next = this.incidents[nextIndex];

    // Cross-fade
    if (this.config.enableMotion) {
      // Fade out current
      anime({
        targets: current.element,
        opacity: [1, 0],
        duration: this.config.rotationDuration * 0.5,
        easing: 'easeInQuad',
        complete: () => {
          current.element.style.display = 'none';
        }
      });

      // Fade in next
      next.element.style.display = 'block';
      anime({
        targets: next.element,
        opacity: [0, 1],
        duration: this.config.rotationDuration * 0.5,
        delay: this.config.rotationDuration * 0.3,
        easing: 'easeOutQuad'
      });
    } else {
      current.element.style.display = 'none';
      next.element.style.display = 'block';
    }

    this.currentIndex = nextIndex;
  }

  public cleanup(): void {
    this.stopRotation();
  }
}

/**
 * Animated Metric Counter
 * Gentle numeric interpolation
 */
export function animateMetricUpdate(
  element: HTMLElement,
  fromValue: number,
  toValue: number,
  config: WallMotionConfig = DEFAULT_WALL_CONFIG
): Promise<void> {
  if (!config.enableMotion) {
    element.textContent = toValue.toString();
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const obj = { value: fromValue };
    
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
 * Map Reframe for Wall Display
 * Slow pan to affected area
 */
export function wallMapReframe(
  mapElement: HTMLElement,
  targetPosition: { x: number; y: number; scale: number },
  config: WallMotionConfig = DEFAULT_WALL_CONFIG
): Promise<void> {
  if (!config.enableMotion) return Promise.resolve();

  return new Promise((resolve) => {
    anime({
      targets: mapElement,
      translateX: targetPosition.x,
      translateY: targetPosition.y,
      scale: targetPosition.scale,
      duration: 2500, // Slower for wall viewing
      easing: 'easeInOutQuad',
      complete: () => resolve()
    });
  });
}

/**
 * Background Region De-emphasis
 * Subtle dimming of non-focused areas
 */
export function dimNonFocusedRegions(
  allRegions: HTMLElement[],
  focusedRegion: HTMLElement | null,
  config: WallMotionConfig = DEFAULT_WALL_CONFIG
): void {
  if (!config.enableMotion) return;

  allRegions.forEach(region => {
    if (region === focusedRegion) {
      anime({
        targets: region,
        opacity: [region.style.opacity || 1, 1],
        filter: ['grayscale(0%)', 'grayscale(0%)'],
        duration: config.modeTransitionDuration,
        easing: 'easeOutQuad'
      });
    } else {
      anime({
        targets: region,
        opacity: [region.style.opacity || 1, 0.5],
        filter: ['grayscale(0%)', 'grayscale(60%)'],
        duration: config.modeTransitionDuration,
        easing: 'easeOutQuad'
      });
    }
  });
}

export function restoreAllRegions(
  allRegions: HTMLElement[],
  config: WallMotionConfig = DEFAULT_WALL_CONFIG
): void {
  if (!config.enableMotion) return;

  allRegions.forEach(region => {
    anime({
      targets: region,
      opacity: 1,
      filter: 'grayscale(0%)',
      duration: config.modeTransitionDuration,
      easing: 'easeOutQuad'
    });
  });
}
