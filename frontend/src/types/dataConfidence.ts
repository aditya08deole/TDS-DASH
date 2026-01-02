/**
 * Data Trust, Reliability & Confidence Framework
 * 
 * Every data point communicates not only WHAT it says, but HOW TRUSTWORTHY it is.
 * The system is honest about uncertainty - never overstates confidence or hides ambiguity.
 */

/**
 * Standardized confidence states for all data streams
 */
export type DataConfidenceState = 
  | 'live-verified'    // Real-time, validated, no anomalies
  | 'live-unverified'  // Real-time but not cross-validated
  | 'delayed'          // Data arriving but with latency >30s
  | 'intermittent'     // Frequent connection drops, unreliable stream
  | 'stale'            // Last update >2 minutes ago
  | 'estimated'        // Interpolated or predicted value
  | 'offline'          // No data, device unreachable
  | 'suspect';         // Anomaly detected, reliability in question

/**
 * Sensor health status based on behavior patterns
 */
export type SensorHealthStatus = 
  | 'healthy'          // Normal operation
  | 'degraded'         // Partial issues, still usable
  | 'unreliable'       // Frequent issues, use with caution
  | 'faulty';          // Likely sensor fault

/**
 * Types of anomalies that reduce confidence
 */
export type AnomalyType = 
  | 'implausible-jump'     // Sudden unrealistic value change
  | 'flatline'             // Identical values over time (stuck sensor)
  | 'repeated-value'       // Suspiciously identical readings
  | 'out-of-range'         // Value outside physical limits
  | 'frequent-disconnect'  // Multiple connection losses
  | 'transmission-gap'     // Missing expected data points
  | 'clock-drift'          // Device time significantly off
  | 'checksum-fail';       // Data integrity check failed

/**
 * Confidence assessment result for a data point or stream
 */
export interface DataConfidenceAssessment {
  state: DataConfidenceState;
  level: number;                    // 0-100 confidence percentage
  label: string;                    // Human-readable status
  description: string;              // Detailed explanation
  icon: 'check-verified' | 'clock' | 'wifi-off' | 'alert-triangle' | 'help-circle' | 'x-circle';
  color: string;                    // Visual indicator color
  canTrust: boolean;                // Whether to rely on this data
  shouldHighlight: boolean;         // Whether to draw attention
  anomalies: DetectedAnomaly[];     // Any detected issues
  lastVerifiedValue?: number;       // Last known good value
  lastVerifiedTime?: Date;          // When it was verified
}

/**
 * Individual detected anomaly
 */
export interface DetectedAnomaly {
  type: AnomalyType;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  detectedAt: Date;
  details?: {
    expectedValue?: number;
    actualValue?: number;
    deviation?: number;
    occurrences?: number;
  };
}

/**
 * Sensor reliability profile (historical patterns)
 */
export interface SensorReliabilityProfile {
  deviceId: string;
  sensorType: string;
  healthStatus: SensorHealthStatus;
  overallReliability: number;       // 0-100%
  uptimePercent: number;            // Last 24h
  avgLatencyMs: number;
  disconnectCount24h: number;
  anomalyCount24h: number;
  lastKnownGood: {
    value: number;
    timestamp: Date;
    confidence: number;
  };
  recentAnomalies: DetectedAnomaly[];
  historicalPattern: 'stable' | 'variable' | 'degrading' | 'improving';
}

/**
 * Data provenance information for audit trail
 */
export interface DataProvenance {
  dataPointId: string;
  deviceId: string;
  sensorType: string;
  
  // Timestamps
  deviceTimestamp: Date;            // When device recorded it
  serverReceivedAt: Date;           // When server received it
  processedAt: Date;                // When it was processed
  displayedAt: Date;                // When shown to user
  
  // Pipeline info
  pipeline: 'direct' | 'buffered' | 'aggregated' | 'replayed';
  source: string;                   // API endpoint or data source
  
  // Validation
  validationApplied: ValidationStep[];
  filteringApplied: FilteringStep[];
  
  // Integrity
  checksumValid: boolean;
  signatureValid?: boolean;
  
  // Confidence at each stage
  rawConfidence: number;
  processedConfidence: number;
  displayConfidence: number;
}

export interface ValidationStep {
  name: string;
  passed: boolean;
  timestamp: Date;
  details?: string;
}

export interface FilteringStep {
  name: string;
  type: 'outlier-removal' | 'smoothing' | 'interpolation' | 'aggregation';
  applied: boolean;
  parameters?: Record<string, unknown>;
}

/**
 * Configuration for confidence thresholds
 */
export interface ConfidenceThresholds {
  staleAfterSeconds: number;        // When data becomes stale
  offlineAfterSeconds: number;      // When device is offline
  maxLatencyMs: number;             // Max acceptable delay
  minUptimePercent: number;         // Minimum reliability
  maxAnomaliesPerHour: number;      // Before flagging sensor
  jumpThresholdPercent: number;     // Implausible value jump
  flatlineMinutesThreshold: number; // Stuck sensor detection
}

export const DEFAULT_CONFIDENCE_THRESHOLDS: ConfidenceThresholds = {
  staleAfterSeconds: 120,           // 2 minutes
  offlineAfterSeconds: 300,         // 5 minutes
  maxLatencyMs: 30000,              // 30 seconds
  minUptimePercent: 95,
  maxAnomaliesPerHour: 5,
  jumpThresholdPercent: 50,         // 50% change is suspicious
  flatlineMinutesThreshold: 10      // 10 minutes of identical values
};
