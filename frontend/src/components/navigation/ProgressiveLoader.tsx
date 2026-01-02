/**
 * Progressive Loader Component
 * Hierarchical content appearance
 */

import React from 'react';
import { useProgressiveEntry } from '../../services/motion/useNavigationMotion';
import { ProgressiveEntryConfig } from '../../services/motion/navigationMotion';

interface ProgressiveLoaderProps {
  children: React.ReactNode;
  config: ProgressiveEntryConfig;
}

export const ProgressiveLoader: React.FC<ProgressiveLoaderProps> = ({
  children,
  config
}) => {
  const containerRef = useProgressiveEntry(config);

  return (
    <div ref={containerRef} className="progressive-loader-container">
      {children}
    </div>
  );
};

/**
 * Default progressive entry configurations
 */
export const DASHBOARD_ENTRY_CONFIG: ProgressiveEntryConfig = {
  layers: [
    { selector: '.primary-identifier', priority: 1 },
    { selector: '.status-summary', priority: 2 },
    { selector: '.spatial-context', priority: 3 },
    { selector: '.detailed-analytics', priority: 4 }
  ]
};

export const DEVICE_DETAIL_ENTRY_CONFIG: ProgressiveEntryConfig = {
  layers: [
    { selector: '.device-header', priority: 1 },
    { selector: '.device-status', priority: 2 },
    { selector: '.device-metrics', priority: 3 },
    { selector: '.device-history', priority: 4 }
  ]
};

export const LOCATION_ENTRY_CONFIG: ProgressiveEntryConfig = {
  layers: [
    { selector: '.location-name', priority: 1 },
    { selector: '.incident-count', priority: 2 },
    { selector: '.location-map', priority: 3 },
    { selector: '.device-list', priority: 4 }
  ]
};
