/**
 * Data Confidence Assessment Engine
 * 
 * Evaluates data trustworthiness based on timeliness, sensor health,
 * anomaly detection, and historical reliability patterns.
 */

import {
  DataConfidenceState,
  DataConfidenceAssessment,
  DetectedAnomaly,
  AnomalyType,
  SensorReliabilityProfile,
  ConfidenceThresholds,
  DEFAULT_CONFIDENCE_THRESHOLDS,
  SensorHealthStatus
} from '../types/dataConfidence';

/**
 * Main confidence assessment function
 */
export function assessDataConfidence(
  currentValue: number | null,
  lastUpdate: Date | string | null,
  historicalValues: Array<{ value: number; timestamp: Date }> = [],
  sensorProfile?: Partial<SensorReliabilityProfile>,
  thresholds: ConfidenceThresholds = DEFAULT_CONFIDENCE_THRESHOLDS
): DataConfidenceAssessment {
  const now = new Date();
  const lastUpdateDate = lastUpdate ? new Date(lastUpdate) : null;
  
  // Check for offline state first
  if (!lastUpdateDate || currentValue === null) {
    return createOfflineAssessment(sensorProfile);
  }
  
  const ageSeconds = (now.getTime() - lastUpdateDate.getTime()) / 1000;
  
  // Detect anomalies
  const anomalies = detectAnomalies(currentValue, historicalValues, thresholds);
  
  // Determine base state
  let state: DataConfidenceState;
  let level: number;
  
  if (ageSeconds > thresholds.offlineAfterSeconds) {
    state = 'offline';
    level = 0;
  } else if (ageSeconds > thresholds.staleAfterSeconds) {
    state = 'stale';
    level = Math.max(0, 30 - (ageSeconds - thresholds.staleAfterSeconds) / 10);
  } else if (anomalies.some(a => a.severity === 'high' || a.severity === 'critical')) {
    state = 'suspect';
    level = 25;
  } else if (sensorProfile?.disconnectCount24h && sensorProfile.disconnectCount24h > 5) {
    state = 'intermittent';
    level = 50;
  } else if (ageSeconds > 30) {
    state = 'delayed';
    level = 70;
  } else if (anomalies.length > 0) {
    state = 'live-unverified';
    level = 80;
  } else {
    state = 'live-verified';
    level = 100;
  }
  
  // Adjust level based on sensor profile
  if (sensorProfile?.overallReliability) {
    level = Math.min(level, sensorProfile.overallReliability);
  }
  
  return buildAssessment(state, level, anomalies, sensorProfile);
}

/**
 * Detect anomalies in data stream
 */
export function detectAnomalies(
  currentValue: number,
  historicalValues: Array<{ value: number; timestamp: Date }>,
  thresholds: ConfidenceThresholds = DEFAULT_CONFIDENCE_THRESHOLDS
): DetectedAnomaly[] {
  const anomalies: DetectedAnomaly[] = [];
  const now = new Date();
  
  if (historicalValues.length === 0) return anomalies;
  
  const sorted = [...historicalValues].sort(
    (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
  );
  
  const previous = sorted[0]?.value;
  
  // 1. Implausible Jump Detection
  if (previous !== undefined && previous !== 0) {
    const changePercent = Math.abs((currentValue - previous) / previous) * 100;
    if (changePercent > thresholds.jumpThresholdPercent) {
      anomalies.push({
        type: 'implausible-jump',
        severity: changePercent > 100 ? 'high' : 'medium',
        message: `Value jumped ${changePercent.toFixed(0)}% in short time`,
        detectedAt: now,
        details: {
          expectedValue: previous,
          actualValue: currentValue,
          deviation: changePercent
        }
      });
    }
  }
  
  // 2. Flatline Detection (stuck sensor)
  const recentValues = sorted.slice(0, 20);
  const uniqueValues = new Set(recentValues.map(v => v.value));
  if (recentValues.length >= 10 && uniqueValues.size === 1) {
    const oldestRecent = recentValues[recentValues.length - 1]?.timestamp;
    const flatlineMinutes = oldestRecent 
      ? (now.getTime() - oldestRecent.getTime()) / 60000 
      : 0;
    
    if (flatlineMinutes >= thresholds.flatlineMinutesThreshold) {
      anomalies.push({
        type: 'flatline',
        severity: flatlineMinutes > 30 ? 'high' : 'medium',
        message: `Identical readings for ${Math.round(flatlineMinutes)} minutes (possible stuck sensor)`,
        detectedAt: now,
        details: {
          occurrences: recentValues.length,
          actualValue: currentValue
        }
      });
    }
  }
  
  // 3. Out of Range Detection (physical limits)
  const physicalLimits = getPhysicalLimits(currentValue, historicalValues);
  if (currentValue < physicalLimits.min || currentValue > physicalLimits.max) {
    anomalies.push({
      type: 'out-of-range',
      severity: 'high',
      message: `Value ${currentValue} outside expected range (${physicalLimits.min}-${physicalLimits.max})`,
      detectedAt: now,
      details: {
        actualValue: currentValue,
        expectedValue: (physicalLimits.min + physicalLimits.max) / 2
      }
    });
  }
  
  // 4. Repeated Value Detection (different from flatline - sporadic identical values)
  const last5 = sorted.slice(0, 5);
  const repeatedCount = last5.filter(v => v.value === currentValue).length;
  if (repeatedCount >= 4 && uniqueValues.size > 1) {
    anomalies.push({
      type: 'repeated-value',
      severity: 'low',
      message: `Same value repeated ${repeatedCount} times recently`,
      detectedAt: now,
      details: {
        occurrences: repeatedCount,
        actualValue: currentValue
      }
    });
  }
  
  // 5. Transmission Gap Detection
  if (sorted.length >= 2) {
    const gaps = [];
    for (let i = 0; i < sorted.length - 1; i++) {
      const gap = sorted[i].timestamp.getTime() - sorted[i + 1].timestamp.getTime();
      gaps.push(gap);
    }
    const avgGap = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    const maxGap = Math.max(...gaps);
    
    if (maxGap > avgGap * 5 && maxGap > 60000) {
      anomalies.push({
        type: 'transmission-gap',
        severity: maxGap > avgGap * 10 ? 'medium' : 'low',
        message: `Data gap detected (${Math.round(maxGap / 60000)} min gap)`,
        detectedAt: now
      });
    }
  }
  
  return anomalies;
}

/**
 * Get physical limits based on data type and historical range
 */
function getPhysicalLimits(
  currentValue: number,
  historicalValues: Array<{ value: number; timestamp: Date }>
): { min: number; max: number } {
  // Use historical data to establish reasonable range
  if (historicalValues.length >= 10) {
    const values = historicalValues.map(v => v.value);
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const stdDev = Math.sqrt(
      values.reduce((sum, v) => sum + Math.pow(v - avg, 2), 0) / values.length
    );
    
    return {
      min: avg - 4 * stdDev,
      max: avg + 4 * stdDev
    };
  }
  
  // Fallback: allow wide range
  return { min: -1000, max: 10000 };
}

/**
 * Create offline state assessment
 */
function createOfflineAssessment(
  sensorProfile?: Partial<SensorReliabilityProfile>
): DataConfidenceAssessment {
  return {
    state: 'offline',
    level: 0,
    label: 'Offline',
    description: 'Device is not responding. Displaying last known value.',
    icon: 'x-circle',
    color: '#6b7280',
    canTrust: false,
    shouldHighlight: true,
    anomalies: [],
    lastVerifiedValue: sensorProfile?.lastKnownGood?.value,
    lastVerifiedTime: sensorProfile?.lastKnownGood?.timestamp
  };
}

/**
 * Build complete assessment object
 */
function buildAssessment(
  state: DataConfidenceState,
  level: number,
  anomalies: DetectedAnomaly[],
  sensorProfile?: Partial<SensorReliabilityProfile>
): DataConfidenceAssessment {
  const config = getStateConfig(state);
  
  return {
    state,
    level: Math.round(level),
    label: config.label,
    description: config.description,
    icon: config.icon,
    color: config.color,
    canTrust: level >= 50,
    shouldHighlight: level < 70 || anomalies.length > 0,
    anomalies,
    lastVerifiedValue: sensorProfile?.lastKnownGood?.value,
    lastVerifiedTime: sensorProfile?.lastKnownGood?.timestamp
  };
}

/**
 * Configuration for each confidence state
 */
function getStateConfig(state: DataConfidenceState): {
  label: string;
  description: string;
  icon: DataConfidenceAssessment['icon'];
  color: string;
} {
  switch (state) {
    case 'live-verified':
      return {
        label: 'Live & Verified',
        description: 'Real-time data, validated, no anomalies detected.',
        icon: 'check-verified',
        color: '#10b981'
      };
    case 'live-unverified':
      return {
        label: 'Live',
        description: 'Real-time data, minor anomalies detected.',
        icon: 'check-verified',
        color: '#3b82f6'
      };
    case 'delayed':
      return {
        label: 'Delayed',
        description: 'Data arriving with noticeable latency (30s+).',
        icon: 'clock',
        color: '#f59e0b'
      };
    case 'intermittent':
      return {
        label: 'Intermittent',
        description: 'Connection unstable, data may have gaps.',
        icon: 'wifi-off',
        color: '#f59e0b'
      };
    case 'stale':
      return {
        label: 'Stale',
        description: 'Data not updated recently. May not reflect current conditions.',
        icon: 'clock',
        color: '#ef4444'
      };
    case 'estimated':
      return {
        label: 'Estimated',
        description: 'Value interpolated or predicted, not directly measured.',
        icon: 'help-circle',
        color: '#8b5cf6'
      };
    case 'suspect':
      return {
        label: 'Suspect',
        description: 'Anomalies detected. Use with caution.',
        icon: 'alert-triangle',
        color: '#ef4444'
      };
    case 'offline':
      return {
        label: 'Offline',
        description: 'Device not responding. Showing last known value.',
        icon: 'x-circle',
        color: '#6b7280'
      };
    default:
      return {
        label: 'Unknown',
        description: 'Unable to determine data status.',
        icon: 'help-circle',
        color: '#6b7280'
      };
  }
}

/**
 * Calculate sensor health status
 */
export function calculateSensorHealth(
  uptimePercent: number,
  anomalyCount24h: number,
  disconnectCount24h: number,
  avgLatencyMs: number
): SensorHealthStatus {
  if (uptimePercent < 50 || anomalyCount24h > 20 || disconnectCount24h > 10) {
    return 'faulty';
  }
  if (uptimePercent < 80 || anomalyCount24h > 10 || disconnectCount24h > 5) {
    return 'unreliable';
  }
  if (uptimePercent < 95 || anomalyCount24h > 3 || avgLatencyMs > 5000) {
    return 'degraded';
  }
  return 'healthy';
}

/**
 * Get confidence level for incident evaluation
 */
export function getIncidentConfidenceLabel(
  dataConfidence: DataConfidenceAssessment
): { label: string; shouldEscalate: boolean; advisoryNote?: string } {
  if (dataConfidence.level >= 80) {
    return {
      label: 'High confidence',
      shouldEscalate: true
    };
  }
  
  if (dataConfidence.level >= 50) {
    return {
      label: 'Medium confidence',
      shouldEscalate: true,
      advisoryNote: 'Data quality reduced - verify with alternate sources if possible'
    };
  }
  
  if (dataConfidence.state === 'suspect') {
    return {
      label: 'Low confidence: possible sensor fault',
      shouldEscalate: false,
      advisoryNote: 'Anomalies detected - investigate sensor before escalating'
    };
  }
  
  return {
    label: 'Low confidence',
    shouldEscalate: false,
    advisoryNote: 'Data reliability too low for automatic escalation'
  };
}

/**
 * Format last known good value display
 */
export function formatLastKnownValue(
  value: number | undefined,
  timestamp: Date | undefined,
  unit: string = ''
): { display: string; ageLabel: string; canUse: boolean } {
  if (value === undefined || timestamp === undefined) {
    return {
      display: 'No data available',
      ageLabel: '',
      canUse: false
    };
  }
  
  const ageMinutes = Math.floor((Date.now() - timestamp.getTime()) / 60000);
  const ageLabel = formatAgeLabel(ageMinutes);
  
  return {
    display: `${value.toFixed(1)}${unit}`,
    ageLabel: `Last known: ${ageLabel}`,
    canUse: ageMinutes < 60 // Only use if less than 1 hour old
  };
}

function formatAgeLabel(minutes: number): string {
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
