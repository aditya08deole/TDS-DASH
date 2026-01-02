/**
 * Wall Mode Layout Component
 * Optimized for distance viewing with Anime.js motion system
 */

import React from 'react';
import { useWallMode, useHealthStatusEmphasis, useFatigueReduction } from '../../services/motion/useWallMotion';
import type { SystemHealth } from '../../services/motion/wallMotion';
import '../../styles/wallMotion.css';

interface WallModeLayoutProps {
  children: React.ReactNode;
  systemHealth: SystemHealth;
  showControls?: boolean;
}

export const WallModeLayout: React.FC<WallModeLayoutProps> = ({
  children,
  systemHealth,
  showControls = true
}) => {
  const { isWallMode, setIsWallMode } = useWallMode();
  const containerRef = React.useRef<HTMLDivElement>(null);
  const statusRef = useHealthStatusEmphasis(systemHealth);
  const { elapsedMinutes, reductionMultiplier } = useFatigueReduction();

  return (
    <div ref={containerRef} className="wall-mode-container">
      {/* Wall Mode Toggle (hidden in wall mode) */}
      {showControls && (
        <div className="wall-hide wall-mode-controls">
          <button() => setIsWallMode(!isWallMode)}
            className="wall-mode-toggle"
            aria-label={isWallMode ? 'Exit Wall Mode' : 'Enter Wall Mode'}
          >
            {isWallMode ? '🖥️ Exit Wall Mode' : '📺 Enter Wall Mode'}
          </button>
          {isWallMode && elapsedMinutes > 0 && (
            <span className="wall-mode-duration">
              Display Time: {elapsedMinutes}m
              {reductionMultiplier < 1 && ` • Motion Reduced ${Math.round(reductionMultiplier * 100)}%`
              {shouldReduceMotion && ' • Reduced Motion Active'}
            </span>
          )}
        </div>
      )}

      {/* System Health Indicator */}
      <div
        ref={statusRef}
        className={`wall-system-health wall-scale health-${systemHealth}`}
        data-health={systemHealth}
      >
        <div className="health-label">System Status</div>
        <div className="health-value">{systemHealth.toUpperCase()}</div>
      </div>

      {/* Main Content */}
      <div className="wall-content wall-scale">
        {children}
      </div>

      {/* Wall Mode Indicator */}
      {isWallMode && (
        <div className="wall-mode-indicator">
          WALL MODE
        </div>
      )}
    </div>
  );
};

export default WallModeLayout;
