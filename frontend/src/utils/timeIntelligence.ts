/**
 * Time Intelligence Utilities
 * Professional time formatting and freshness indicators for operations
 */

export interface DataFreshness {
  isStale: boolean;
  staleness: 'fresh' | 'recent' | 'stale' | 'critical';
  minutesAgo: number;
  label: string;
  color: string;
}

/**
 * Format duration in human-readable form
 */
export function formatDuration(minutes: number): string {
  if (minutes < 1) return 'Just now';
  if (minutes === 1) return '1 minute';
  if (minutes < 60) return `${minutes} minutes`;
  
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours < 24) {
    return mins > 0 ? `${hours}h ${mins}m` : `${hours} hour${hours !== 1 ? 's' : ''}`;
  }
  
  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  
  if (remainingHours > 0) {
    return `${days}d ${remainingHours}h`;
  }
  return `${days} day${days !== 1 ? 's' : ''}`;
}

/**
 * Format elapsed time (ongoing duration)
 */
export function formatElapsedTime(startTime: Date | string): string {
  const start = typeof startTime === 'string' ? new Date(startTime) : startTime;
  const now = new Date();
  const diffMs = now.getTime() - start.getTime();
  const minutes = Math.floor(diffMs / 60000);
  
  return `ongoing for ${formatDuration(minutes)}`;
}

/**
 * Format relative time (time ago)
 */
export function formatRelativeTime(timestamp: Date | string): string {
  const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (seconds < 30) return 'Just now';
  if (seconds < 60) return `${seconds} seconds ago`;
  if (minutes === 1) return '1 minute ago';
  if (minutes < 60) return `${minutes} minutes ago`;
  if (hours === 1) return '1 hour ago';
  if (hours < 24) return `${hours} hours ago`;
  if (days === 1) return '1 day ago';
  return `${days} days ago`;
}

/**
 * Assess data freshness
 */
export function assessDataFreshness(timestamp: Date | string, thresholds = {
  recent: 2,    // minutes
  stale: 10,    // minutes
  critical: 30  // minutes
}): DataFreshness {
  const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const minutesAgo = Math.floor(diffMs / 60000);
  
  let staleness: DataFreshness['staleness'];
  let label: string;
  let color: string;
  let isStale: boolean;
  
  if (minutesAgo <= thresholds.recent) {
    staleness = 'fresh';
    label = 'Live';
    color = '#10b981';
    isStale = false;
  } else if (minutesAgo <= thresholds.stale) {
    staleness = 'recent';
    label = formatRelativeTime(date);
    color = '#3b82f6';
    isStale = false;
  } else if (minutesAgo <= thresholds.critical) {
    staleness = 'stale';
    label = `Stale (${formatRelativeTime(date)})`;
    color = '#f59e0b';
    isStale = true;
  } else {
    staleness = 'critical';
    label = `Critical staleness (${formatRelativeTime(date)})`;
    color = '#dc2626';
    isStale = true;
  }
  
  return {
    isStale,
    staleness,
    minutesAgo,
    label,
    color
  };
}

/**
 * Format timestamp for display
 */
export function formatTimestamp(timestamp: Date | string, format: 'full' | 'time' | 'date' = 'full'): string {
  const date = typeof timestamp === 'string' ? new Date(timestamp) : timestamp;
  
  if (format === 'time') {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  }
  
  if (format === 'date') {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }
  
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
}

/**
 * Get time zone offset string
 */
export function getTimeZoneOffset(): string {
  const offset = -new Date().getTimezoneOffset();
  const hours = Math.floor(Math.abs(offset) / 60);
  const minutes = Math.abs(offset) % 60;
  const sign = offset >= 0 ? '+' : '-';
  return `UTC${sign}${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

/**
 * Calculate trend from time series data
 */
export function calculateTrend(values: Array<{ timestamp: Date | string; value: number }>, windowMinutes: number = 15): 'improving' | 'worsening' | 'stable' {
  if (values.length < 2) return 'stable';
  
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowMinutes * 60000);
  
  const recentValues = values
    .filter(v => {
      const date = typeof v.timestamp === 'string' ? new Date(v.timestamp) : v.timestamp;
      return date >= cutoff;
    })
    .sort((a, b) => {
      const dateA = typeof a.timestamp === 'string' ? new Date(a.timestamp) : a.timestamp;
      const dateB = typeof b.timestamp === 'string' ? new Date(b.timestamp) : b.timestamp;
      return dateA.getTime() - dateB.getTime();
    });
  
  if (recentValues.length < 2) return 'stable';
  
  const firstHalf = recentValues.slice(0, Math.floor(recentValues.length / 2));
  const secondHalf = recentValues.slice(Math.floor(recentValues.length / 2));
  
  const firstAvg = firstHalf.reduce((sum, v) => sum + v.value, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((sum, v) => sum + v.value, 0) / secondHalf.length;
  
  const change = ((secondAvg - firstAvg) / firstAvg) * 100;
  
  if (Math.abs(change) < 5) return 'stable';
  return change > 0 ? 'worsening' : 'improving';
}

/**
 * Check if data is arriving on time
 */
export function checkDataLatency(
  lastTimestamp: Date | string,
  expectedIntervalSeconds: number
): { isLate: boolean; delaySeconds: number; status: 'on-time' | 'delayed' | 'missing' } {
  const last = typeof lastTimestamp === 'string' ? new Date(lastTimestamp) : lastTimestamp;
  const now = new Date();
  const diffSeconds = Math.floor((now.getTime() - last.getTime()) / 1000);
  const delaySeconds = Math.max(0, diffSeconds - expectedIntervalSeconds);
  
  let status: 'on-time' | 'delayed' | 'missing';
  if (diffSeconds <= expectedIntervalSeconds * 1.5) {
    status = 'on-time';
  } else if (diffSeconds <= expectedIntervalSeconds * 3) {
    status = 'delayed';
  } else {
    status = 'missing';
  }
  
  return {
    isLate: status !== 'on-time',
    delaySeconds,
    status
  };
}

/**
 * Format elapsed time from timestamp with "ongoing" text
 */
export function formatElapsedTime(timestamp: Date | string | number): string {
  const minutes = calculateElapsedMinutes(timestamp);
  const duration = formatDuration(minutes);
  return `ongoing for ${duration}`;
}
