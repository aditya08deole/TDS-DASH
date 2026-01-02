/**
 * Data Freshness and Confidence Labeling System
 * 
 * Transparent data age and reliability indicators
 * Never misleads operators about data status
 * Clear visual hierarchy for live vs cached vs stale
 * 
 * Design Philosophy:
 * - Every piece of data shows its age and source
 * - Confidence scores visible on critical data
 * - Color-coded freshness states
 * - Operators can trust what they see
 */

import React, { useEffect, useState } from 'react';
import { useCacheStore, CachedDataItem } from '../utils/intelligentCache';
import { useNetworkHealth } from '../utils/networkHealth';

export type FreshnessLevel = 'live' | 'recent' | 'cached' | 'stale' | 'unknown';

export interface DataFreshnessMetadata {
  timestamp: number;
  source: string;
  category: string;
  confidence: number;
  freshnessLevel: FreshnessLevel;
  isFromCache: boolean;
  networkStateAtFetch: string;
}

/**
 * Determine freshness level based on age
 */
export function calculateFreshnessLevel(timestamp: number, category: string): FreshnessLevel {
  const ageSeconds = (Date.now() - timestamp) / 1000;
  
  // Category-specific thresholds
  const thresholds = {
    incidents: { recent: 30, cached: 300, stale: 600 },
    alerts: { recent: 30, cached: 300, stale: 600 },
    systemHealth: { recent: 60, cached: 600, stale: 1200 },
    devices: { recent: 120, cached: 1800, stale: 3600 },
    locations: { recent: 300, cached: 3600, stale: 7200 },
    metrics: { recent: 120, cached: 1800, stale: 3600 },
    history: { recent: 3600, cached: 86400, stale: 172800 }
  };
  
  const categoryThresholds = thresholds[category as keyof typeof thresholds] || thresholds.devices;
  
  if (ageSeconds < categoryThresholds.recent) {
    return 'recent';
  } else if (ageSeconds < categoryThresholds.cached) {
    return 'cached';
  } else if (ageSeconds < categoryThresholds.stale) {
    return 'stale';
  } else {
    return 'stale';
  }
}

/**
 * Format age in human-readable form
 */
export function formatDataAge(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  
  if (seconds < 5) {
    return 'Just now';
  } else if (seconds < 60) {
    return `${seconds}s ago`;
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m ago`;
  } else if (seconds < 86400) {
    const hours = Math.floor(seconds / 3600);
    return `${hours}h ago`;
  } else {
    const days = Math.floor(seconds / 86400);
    return `${days}d ago`;
  }
}

/**
 * Get color for freshness level
 */
export function getFreshnessColor(level: FreshnessLevel): {
  color: string;
  bgColor: string;
  borderColor: string;
} {
  switch (level) {
    case 'live':
      return {
        color: '#22c55e',
        bgColor: 'rgba(34, 197, 94, 0.1)',
        borderColor: '#22c55e'
      };
    
    case 'recent':
      return {
        color: '#3b82f6',
        bgColor: 'rgba(59, 130, 246, 0.1)',
        borderColor: '#3b82f6'
      };
    
    case 'cached':
      return {
        color: '#f59e0b',
        bgColor: 'rgba(245, 158, 11, 0.1)',
        borderColor: '#f59e0b'
      };
    
    case 'stale':
      return {
        color: '#ef4444',
        bgColor: 'rgba(239, 68, 68, 0.1)',
        borderColor: '#ef4444'
      };
    
    case 'unknown':
    default:
      return {
        color: '#6b7280',
        bgColor: 'rgba(107, 114, 128, 0.1)',
        borderColor: '#6b7280'
      };
  }
}

/**
 * Inline Freshness Badge
 * Small, unobtrusive indicator for data age
 */
interface FreshnessBadgeProps {
  metadata: DataFreshnessMetadata;
  variant?: 'minimal' | 'compact' | 'detailed';
  showConfidence?: boolean;
  className?: string;
}

export const FreshnessBadge: React.FC<FreshnessBadgeProps> = ({
  metadata,
  variant = 'compact',
  showConfidence = false,
  className = ''
}) => {
  const [ageText, setAgeText] = useState('');
  
  useEffect(() => {
    const updateAge = () => {
      setAgeText(formatDataAge(metadata.timestamp));
    };
    
    updateAge();
    const interval = setInterval(updateAge, 5000); // Update every 5s
    
    return () => clearInterval(interval);
  }, [metadata.timestamp]);
  
  const colors = getFreshnessColor(metadata.freshnessLevel);
  
  if (variant === 'minimal') {
    return (
      <span
        className={className}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          fontSize: '11px',
          color: colors.color,
          opacity: 0.8
        }}
        title={`Last updated: ${new Date(metadata.timestamp).toLocaleString()}\nSource: ${metadata.source}\nConfidence: ${metadata.confidence}%`}
      >
        <span style={{ fontSize: '8px' }}>●</span>
        {ageText}
      </span>
    );
  }
  
  if (variant === 'compact') {
    return (
      <div
        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded ${className}`}
        style={{
          backgroundColor: colors.bgColor,
          border: `1px solid ${colors.borderColor}`,
          fontSize: '11px'
        }}
        title={`Source: ${metadata.source}\nCategory: ${metadata.category}\nConfidence: ${metadata.confidence}%\nLast updated: ${new Date(metadata.timestamp).toLocaleString()}`}
      >
        <span style={{ color: colors.color, fontSize: '8px' }}>●</span>
        <span style={{ color: colors.color, fontWeight: 600 }}>
          {metadata.freshnessLevel.toUpperCase()}
        </span>
        <span style={{ color: colors.color, opacity: 0.6 }}>·</span>
        <span style={{ color: colors.color, opacity: 0.8 }}>
          {ageText}
        </span>
        {showConfidence && metadata.confidence < 100 && (
          <>
            <span style={{ color: colors.color, opacity: 0.6 }}>·</span>
            <span style={{ color: colors.color, opacity: 0.8 }}>
              {metadata.confidence}%
            </span>
          </>
        )}
      </div>
    );
  }
  
  // Detailed variant
  return (
    <div
      className={`flex flex-col gap-1 p-2 rounded ${className}`}
      style={{
        backgroundColor: colors.bgColor,
        border: `1px solid ${colors.borderColor}`
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <span style={{ color: colors.color, fontSize: '10px' }}>●</span>
        <span style={{ color: colors.color, fontSize: '12px', fontWeight: 700 }}>
          {metadata.freshnessLevel.toUpperCase()}
        </span>
        <span style={{ color: colors.color, fontSize: '11px', opacity: 0.7 }}>
          {ageText}
        </span>
      </div>
      
      <div style={{ fontSize: '10px', color: colors.color, opacity: 0.8 }}>
        <div>Source: {metadata.source}</div>
        <div>Category: {metadata.category}</div>
        {showConfidence && (
          <div>Confidence: {metadata.confidence}%</div>
        )}
        <div>Updated: {new Date(metadata.timestamp).toLocaleString()}</div>
      </div>
    </div>
  );
};

/**
 * Data Section Header with Freshness
 * For entire sections of data (e.g., "Incidents", "Devices")
 */
interface DataSectionHeaderProps {
  title: string;
  metadata: DataFreshnessMetadata;
  itemCount?: number;
  isRefreshing?: boolean;
  onRefresh?: () => void;
  className?: string;
}

export const DataSectionHeader: React.FC<DataSectionHeaderProps> = ({
  title,
  metadata,
  itemCount,
  isRefreshing = false,
  onRefresh,
  className = ''
}) => {
  const { currentState } = useNetworkHealth();
  const colors = getFreshnessColor(metadata.freshnessLevel);
  
  const canRefresh = currentState !== 'offline' && onRefresh && !isRefreshing;
  
  return (
    <div
      className={`flex items-center justify-between p-3 rounded-t-lg ${className}`}
      style={{
        backgroundColor: colors.bgColor,
        borderBottom: `2px solid ${colors.borderColor}`
      }}
    >
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#ffffff', margin: 0 }}>
            {title}
          </h3>
          
          {itemCount !== undefined && (
            <span style={{ 
              fontSize: '14px', 
              color: '#94a3b8',
              fontWeight: 600
            }}>
              ({itemCount})
            </span>
          )}
          
          <FreshnessBadge metadata={metadata} variant="compact" />
        </div>
        
        {metadata.isFromCache && (
          <div style={{ fontSize: '11px', color: colors.color, opacity: 0.8 }}>
            ⚠ Displaying cached data. {currentState === 'offline' ? 'Offline mode active.' : 'Connection degraded.'}
          </div>
        )}
      </div>
      
      {canRefresh && (
        <button
          onClick={onRefresh}
          style={{
            padding: '6px 12px',
            backgroundColor: colors.color,
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'opacity 0.2s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.opacity = '0.8'}
          onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
        >
          Refresh
        </button>
      )}
      
      {isRefreshing && (
        <div style={{ 
          fontSize: '12px', 
          color: colors.color,
          display: 'flex',
          alignItems: 'center',
          gap: '6px'
        }}>
          <span className="animate-spin">⟳</span>
          Refreshing...
        </div>
      )}
    </div>
  );
};

/**
 * Confidence Indicator
 * Visual representation of data confidence level
 */
interface ConfidenceIndicatorProps {
  confidence: number;
  showLabel?: boolean;
  size?: 'small' | 'medium' | 'large';
  className?: string;
}

export const ConfidenceIndicator: React.FC<ConfidenceIndicatorProps> = ({
  confidence,
  showLabel = true,
  size = 'medium',
  className = ''
}) => {
  const getColor = () => {
    if (confidence >= 80) return '#22c55e';
    if (confidence >= 60) return '#3b82f6';
    if (confidence >= 40) return '#f59e0b';
    return '#ef4444';
  };
  
  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return { width: '40px', height: '4px', fontSize: '10px' };
      case 'large':
        return { width: '120px', height: '8px', fontSize: '14px' };
      default:
        return { width: '80px', height: '6px', fontSize: '12px' };
    }
  };
  
  const color = getColor();
  const sizeStyles = getSizeStyles();
  
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div
        style={{
          width: sizeStyles.width,
          height: sizeStyles.height,
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
          borderRadius: sizeStyles.height / 2,
          overflow: 'hidden',
          position: 'relative'
        }}
        title={`Data confidence: ${confidence}%`}
      >
        <div
          style={{
            width: `${confidence}%`,
            height: '100%',
            backgroundColor: color,
            transition: 'width 0.3s ease-out'
          }}
        />
      </div>
      
      {showLabel && (
        <span style={{ fontSize: sizeStyles.fontSize, color, fontWeight: 600 }}>
          {confidence}%
        </span>
      )}
    </div>
  );
};

/**
 * Stale Data Warning Banner
 * Prominent warning when critical data is stale
 */
interface StaleDataWarningProps {
  dataType: string;
  lastUpdate: number;
  onRefresh?: () => void;
  canRefresh: boolean;
  className?: string;
}

export const StaleDataWarning: React.FC<StaleDataWarningProps> = ({
  dataType,
  lastUpdate,
  onRefresh,
  canRefresh,
  className = ''
}) => {
  const ageText = formatDataAge(lastUpdate);
  
  return (
    <div
      className={`flex items-center justify-between p-4 rounded-lg ${className}`}
      style={{
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        border: '2px solid #ef4444',
        borderLeft: '6px solid #ef4444'
      }}
    >
      <div>
        <div style={{ fontSize: '14px', fontWeight: 700, color: '#ef4444', marginBottom: '4px' }}>
          ⚠ Stale Data Warning
        </div>
        <div style={{ fontSize: '12px', color: '#ef4444', opacity: 0.9 }}>
          {dataType} data was last updated {ageText}. This information may no longer be accurate.
        </div>
      </div>
      
      {canRefresh && onRefresh && (
        <button
          onClick={onRefresh}
          style={{
            padding: '8px 16px',
            backgroundColor: '#ef4444',
            color: '#ffffff',
            border: 'none',
            borderRadius: '6px',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'opacity 0.2s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.opacity = '0.8'}
          onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
        >
          Refresh Now
        </button>
      )}
      
      {!canRefresh && (
        <div style={{ 
          fontSize: '11px', 
          color: '#ef4444',
          textAlign: 'right',
          opacity: 0.8
        }}>
          Cannot refresh<br />in current network state
        </div>
      )}
    </div>
  );
};

/**
 * Hook to get metadata for any data
 */
export function useDataFreshness(
  key: string,
  isLive: boolean = false
): DataFreshnessMetadata | null {
  const cache = useCacheStore();
  const { currentState } = useNetworkHealth();
  
  if (isLive) {
    // Live data
    return {
      timestamp: Date.now(),
      source: 'Live API',
      category: 'live',
      confidence: 100,
      freshnessLevel: 'live',
      isFromCache: false,
      networkStateAtFetch: currentState
    };
  }
  
  // Check cache
  const cachedItem = cache.get<any>(key);
  
  if (!cachedItem) {
    return null;
  }
  
  const freshnessLevel = calculateFreshnessLevel(cachedItem.timestamp, cachedItem.category);
  
  return {
    timestamp: cachedItem.timestamp,
    source: cachedItem.source,
    category: cachedItem.category,
    confidence: cachedItem.confidence,
    freshnessLevel,
    isFromCache: true,
    networkStateAtFetch: currentState
  };
}
