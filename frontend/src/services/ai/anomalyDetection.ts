/**
 * AI-Assisted Anomaly Detection Engine
 * 
 * Contextual anomaly detection that identifies unusual behavior relative to:
 * - Historical baselines for the same device/location
 * - Peer devices in similar conditions
 * - Time-of-day, seasonal, and operational context
 * 
 * Design Principles:
 * - Conservative by default (low false positive rate)
 * - Explainable (every anomaly traceable to observable patterns)
 * - Confidence-aware (clear uncertainty quantification)
 * - Context-sensitive (understands operational modes)
 */

import { BaseDevice, BaseMetric } from '../../utils/dataAggregation';

/**
 * Anomaly Detection Result
 */
export interface AnomalyDetection {
  id: string;
  deviceId: string;
  metricName: string;
  detectedAt: number;
  severity: 'low' | 'medium' | 'high';
  confidence: number; // 0-100
  
  // Human-readable explanation
  description: string;
  technicalReason: string;
  
  // Contextual baseline information
  baseline: {
    expectedValue: number;
    expectedRange: { min: number; max: number };
    actualValue: number;
    deviationPercent: number;
    comparisonContext: string; // "24-hour average", "peer devices", etc.
  };
  
  // Evidence supporting the anomaly
  evidence: {
    type: 'historical_deviation' | 'peer_comparison' | 'pattern_change' | 'rate_of_change';
    details: string;
    supportingData?: Record<string, number>;
  }[];
  
  // Metadata
  requiredAction: 'monitor' | 'investigate' | 'immediate_attention';
  relatedDevices?: string[];
  firstSeenAt: number;
  occurrenceCount: number;
}

/**
 * Historical baseline for a metric
 */
interface HistoricalBaseline {
  deviceId: string;
  metricName: string;
  timeWindow: '1h' | '24h' | '7d' | '30d';
  
  statistics: {
    mean: number;
    median: number;
    stdDev: number;
    min: number;
    max: number;
    p5: number;   // 5th percentile
    p95: number;  // 95th percentile
  };
  
  // Time-of-day pattern (24 hourly averages)
  hourlyPattern?: number[];
  
  // Day-of-week pattern (7 daily averages)
  weeklyPattern?: number[];
  
  sampleSize: number;
  lastUpdated: number;
}

/**
 * Peer group for comparison
 */
interface PeerGroup {
  deviceIds: string[];
  groupName: string; // "North District Flow Meters", "All Turbidity Sensors"
  criteria: {
    deviceType?: string;
    location?: string;
    region?: string;
  };
  
  aggregateStatistics: {
    mean: number;
    stdDev: number;
    min: number;
    max: number;
  };
  
  lastUpdated: number;
}

/**
 * Anomaly Detection Configuration
 */
export interface AnomalyDetectionConfig {
  enabled: boolean;
  
  // Sensitivity: 'low' = fewer anomalies, 'high' = more sensitive
  sensitivity: 'low' | 'medium' | 'high';
  
  // Minimum confidence to surface anomaly (0-100)
  minConfidence: number;
  
  // Detection methods to enable
  methods: {
    historicalDeviation: boolean;    // Compare to device's own history
    peerComparison: boolean;         // Compare to similar devices
    patternChange: boolean;          // Detect unusual patterns
    rateOfChange: boolean;           // Detect sudden changes
  };
  
  // Thresholds (sigma = standard deviations)
  thresholds: {
    historicalSigma: number;  // Default: 3.0 (3 std devs from mean)
    peerSigma: number;        // Default: 2.5
    rateOfChangeSigma: number; // Default: 4.0 (rate changes are noisy)
  };
  
  // Context awareness
  useTimeOfDayBaseline: boolean;
  useDayOfWeekBaseline: boolean;
  useSeasonalBaseline: boolean;
  
  // Noise reduction
  minOccurrencesBeforeAlert: number; // Default: 2 (must see anomaly twice)
  cooldownMinutes: number;           // Default: 30 (don't re-alert same anomaly)
}

/**
 * Default configuration - Conservative
 */
export const DEFAULT_ANOMALY_CONFIG: AnomalyDetectionConfig = {
  enabled: true,
  sensitivity: 'medium',
  minConfidence: 70,
  
  methods: {
    historicalDeviation: true,
    peerComparison: true,
    patternChange: true,
    rateOfChange: true
  },
  
  thresholds: {
    historicalSigma: 3.0,    // 3 sigma = 99.7% of normal data within range
    peerSigma: 2.5,          // Slightly more sensitive for peer comparison
    rateOfChangeSigma: 4.0   // Less sensitive for rate changes (noisy)
  },
  
  useTimeOfDayBaseline: true,
  useDayOfWeekBaseline: false,  // Disabled by default (needs more data)
  useSeasonalBaseline: false,   // Disabled by default (needs months of data)
  
  minOccurrencesBeforeAlert: 2,
  cooldownMinutes: 30
};

/**
 * Anomaly Detection Engine
 */
export class AnomalyDetectionEngine {
  private config: AnomalyDetectionConfig;
  private baselineCache: Map<string, HistoricalBaseline[]>;
  private peerGroupCache: Map<string, PeerGroup>;
  private recentAnomalies: Map<string, AnomalyDetection[]>;
  
  constructor(config: AnomalyDetectionConfig = DEFAULT_ANOMALY_CONFIG) {
    this.config = config;
    this.baselineCache = new Map();
    this.peerGroupCache = new Map();
    this.recentAnomalies = new Map();
  }
  
  /**
   * Analyze metrics for anomalies
   */
  async detectAnomalies(
    metrics: BaseMetric[],
    devices: BaseDevice[],
    historicalData: BaseMetric[]
  ): Promise<AnomalyDetection[]> {
    if (!this.config.enabled) {
      return [];
    }
    
    const anomalies: AnomalyDetection[] = [];
    
    // Group metrics by device
    const metricsByDevice = this.groupByDevice(metrics);
    
    for (const [deviceId, deviceMetrics] of metricsByDevice.entries()) {
      const device = devices.find(d => d.id === deviceId);
      if (!device) continue;
      
      // Get or compute baseline for this device
      const baselines = await this.getBaselines(deviceId, historicalData);
      
      // Get peer group for comparison
      const peerGroup = await this.getPeerGroup(device, devices, historicalData);
      
      // Analyze each metric
      for (const metric of deviceMetrics) {
        const metricAnomalies = await this.analyzeMetric(
          metric,
          device,
          baselines,
          peerGroup,
          historicalData
        );
        
        anomalies.push(...metricAnomalies);
      }
    }
    
    // Filter by confidence and apply cooldown
    return this.filterAnomalies(anomalies);
  }
  
  /**
   * Analyze a single metric for anomalies
   */
  private async analyzeMetric(
    metric: BaseMetric,
    device: BaseDevice,
    baselines: HistoricalBaseline[],
    peerGroup: PeerGroup | null,
    historicalData: BaseMetric[]
  ): Promise<AnomalyDetection[]> {
    const anomalies: AnomalyDetection[] = [];
    
    // 1. Historical Deviation Detection
    if (this.config.methods.historicalDeviation) {
      const historicalAnomaly = this.detectHistoricalDeviation(
        metric,
        device,
        baselines
      );
      if (historicalAnomaly) {
        anomalies.push(historicalAnomaly);
      }
    }
    
    // 2. Peer Comparison Detection
    if (this.config.methods.peerComparison && peerGroup) {
      const peerAnomaly = this.detectPeerDeviation(
        metric,
        device,
        peerGroup
      );
      if (peerAnomaly) {
        anomalies.push(peerAnomaly);
      }
    }
    
    // 3. Pattern Change Detection
    if (this.config.methods.patternChange) {
      const patternAnomaly = this.detectPatternChange(
        metric,
        device,
        historicalData
      );
      if (patternAnomaly) {
        anomalies.push(patternAnomaly);
      }
    }
    
    // 4. Rate of Change Detection
    if (this.config.methods.rateOfChange) {
      const rateAnomaly = this.detectRateOfChange(
        metric,
        device,
        historicalData
      );
      if (rateAnomaly) {
        anomalies.push(rateAnomaly);
      }
    }
    
    return anomalies;
  }
  
  /**
   * Detect deviation from historical baseline
   */
  private detectHistoricalDeviation(
    metric: BaseMetric,
    device: BaseDevice,
    baselines: HistoricalBaseline[]
  ): AnomalyDetection | null {
    // Find most relevant baseline (prefer time-aware baseline if configured)
    const baseline = this.selectBestBaseline(metric, baselines);
    if (!baseline) return null;
    
    const expectedValue = baseline.statistics.mean;
    const stdDev = baseline.statistics.stdDev;
    const threshold = this.config.thresholds.historicalSigma * stdDev;
    
    const deviation = Math.abs(metric.value - expectedValue);
    const deviationPercent = (deviation / expectedValue) * 100;
    
    // Check if deviation exceeds threshold
    if (deviation < threshold) return null;
    
    // Compute confidence based on deviation magnitude and sample size
    const sigmaDeviation = deviation / stdDev;
    const confidence = this.computeConfidence(
      sigmaDeviation,
      baseline.sampleSize,
      'historical'
    );
    
    if (confidence < this.config.minConfidence) return null;
    
    // Determine severity
    const severity = this.determineSeverity(sigmaDeviation, this.config.thresholds.historicalSigma);
    
    // Get time context
    const timeContext = this.getTimeContext(metric.timestamp);
    
    return {
      id: `anomaly_${Date.now()}_${metric.id}`,
      deviceId: metric.deviceId,
      metricName: metric.name,
      detectedAt: Date.now(),
      severity,
      confidence,
      
      description: `${metric.name} behavior deviates from typical pattern for this device`,
      technicalReason: `Value ${metric.value.toFixed(2)} ${metric.unit} is ${sigmaDeviation.toFixed(1)}σ from ${baseline.timeWindow} average of ${expectedValue.toFixed(2)} ${metric.unit}`,
      
      baseline: {
        expectedValue,
        expectedRange: {
          min: baseline.statistics.p5,
          max: baseline.statistics.p95
        },
        actualValue: metric.value,
        deviationPercent,
        comparisonContext: `${baseline.timeWindow} historical average${timeContext ? ` (${timeContext})` : ''}`
      },
      
      evidence: [
        {
          type: 'historical_deviation',
          details: `Current value exceeds ${this.config.thresholds.historicalSigma}σ threshold`,
          supportingData: {
            mean: expectedValue,
            stdDev: stdDev,
            deviation: deviation,
            sigmaDeviation: sigmaDeviation
          }
        }
      ],
      
      requiredAction: severity === 'high' ? 'investigate' : 'monitor',
      firstSeenAt: metric.timestamp,
      occurrenceCount: 1
    };
  }
  
  /**
   * Detect deviation from peer devices
   */
  private detectPeerDeviation(
    metric: BaseMetric,
    device: BaseDevice,
    peerGroup: PeerGroup
  ): AnomalyDetection | null {
    const peerMean = peerGroup.aggregateStatistics.mean;
    const peerStdDev = peerGroup.aggregateStatistics.stdDev;
    const threshold = this.config.thresholds.peerSigma * peerStdDev;
    
    const deviation = Math.abs(metric.value - peerMean);
    const deviationPercent = (deviation / peerMean) * 100;
    
    if (deviation < threshold) return null;
    
    const sigmaDeviation = deviation / peerStdDev;
    const confidence = this.computeConfidence(
      sigmaDeviation,
      peerGroup.deviceIds.length,
      'peer'
    );
    
    if (confidence < this.config.minConfidence) return null;
    
    const severity = this.determineSeverity(sigmaDeviation, this.config.thresholds.peerSigma);
    
    return {
      id: `anomaly_${Date.now()}_${metric.id}`,
      deviceId: metric.deviceId,
      metricName: metric.name,
      detectedAt: Date.now(),
      severity,
      confidence,
      
      description: `${metric.name} differs significantly from similar devices in ${device.location?.region || 'the area'}`,
      technicalReason: `Value ${metric.value.toFixed(2)} ${metric.unit} is ${sigmaDeviation.toFixed(1)}σ from peer average of ${peerMean.toFixed(2)} ${metric.unit}`,
      
      baseline: {
        expectedValue: peerMean,
        expectedRange: {
          min: peerGroup.aggregateStatistics.min,
          max: peerGroup.aggregateStatistics.max
        },
        actualValue: metric.value,
        deviationPercent,
        comparisonContext: `${peerGroup.deviceIds.length} ${peerGroup.groupName}`
      },
      
      evidence: [
        {
          type: 'peer_comparison',
          details: `Differs from ${peerGroup.deviceIds.length} peer devices by ${deviationPercent.toFixed(1)}%`,
          supportingData: {
            peerMean,
            peerStdDev,
            peerCount: peerGroup.deviceIds.length
          }
        }
      ],
      
      requiredAction: severity === 'high' ? 'investigate' : 'monitor',
      relatedDevices: peerGroup.deviceIds.filter(id => id !== metric.deviceId).slice(0, 5),
      firstSeenAt: metric.timestamp,
      occurrenceCount: 1
    };
  }
  
  /**
   * Detect unusual pattern changes (e.g., loss of normal variability, new oscillation)
   */
  private detectPatternChange(
    metric: BaseMetric,
    device: BaseDevice,
    historicalData: BaseMetric[]
  ): AnomalyDetection | null {
    // Get recent history for this metric
    const recentData = historicalData
      .filter(m => m.deviceId === metric.deviceId && m.name === metric.name)
      .filter(m => metric.timestamp - m.timestamp < 3600000) // Last hour
      .sort((a, b) => a.timestamp - b.timestamp);
    
    if (recentData.length < 6) return null; // Need sufficient data
    
    // Compute short-term variability (last 10 points)
    const shortTerm = recentData.slice(-10);
    const shortTermStdDev = this.computeStdDev(shortTerm.map(m => m.value));
    
    // Compute long-term variability (last hour)
    const longTermStdDev = this.computeStdDev(recentData.map(m => m.value));
    
    // Detect sudden loss of variability (flatline)
    if (shortTermStdDev < longTermStdDev * 0.1 && longTermStdDev > 0.01) {
      const confidence = 75; // Medium confidence for pattern anomalies
      
      return {
        id: `anomaly_${Date.now()}_${metric.id}`,
        deviceId: metric.deviceId,
        metricName: metric.name,
        detectedAt: Date.now(),
        severity: 'medium',
        confidence,
        
        description: `${metric.name} showing unusually stable readings (possible sensor malfunction)`,
        technicalReason: `Variability dropped from ${longTermStdDev.toFixed(3)} to ${shortTermStdDev.toFixed(3)} (90% reduction)`,
        
        baseline: {
          expectedValue: this.computeMean(recentData.map(m => m.value)),
          expectedRange: { min: metric.value - longTermStdDev, max: metric.value + longTermStdDev },
          actualValue: metric.value,
          deviationPercent: 0,
          comparisonContext: 'Recent variability pattern'
        },
        
        evidence: [
          {
            type: 'pattern_change',
            details: 'Sudden loss of normal variability suggests sensor issue or process freeze',
            supportingData: {
              shortTermStdDev,
              longTermStdDev,
              variabilityRatio: shortTermStdDev / longTermStdDev
            }
          }
        ],
        
        requiredAction: 'investigate',
        firstSeenAt: metric.timestamp,
        occurrenceCount: 1
      };
    }
    
    return null;
  }
  
  /**
   * Detect unusual rate of change
   */
  private detectRateOfChange(
    metric: BaseMetric,
    device: BaseDevice,
    historicalData: BaseMetric[]
  ): AnomalyDetection | null {
    // Get previous measurement
    const previousMetrics = historicalData
      .filter(m => m.deviceId === metric.deviceId && m.name === metric.name)
      .filter(m => m.timestamp < metric.timestamp)
      .sort((a, b) => b.timestamp - a.timestamp);
    
    if (previousMetrics.length === 0) return null;
    
    const previousMetric = previousMetrics[0];
    const timeDelta = (metric.timestamp - previousMetric.timestamp) / 1000; // seconds
    
    if (timeDelta === 0 || timeDelta > 600) return null; // Skip if > 10 minutes apart
    
    const valueDelta = metric.value - previousMetric.value;
    const rateOfChange = valueDelta / timeDelta;
    
    // Compute historical rate of change statistics
    const historicalRates: number[] = [];
    for (let i = 1; i < Math.min(previousMetrics.length, 100); i++) {
      const td = (previousMetrics[i-1].timestamp - previousMetrics[i].timestamp) / 1000;
      if (td > 0 && td < 600) {
        const vd = previousMetrics[i-1].value - previousMetrics[i].value;
        historicalRates.push(vd / td);
      }
    }
    
    if (historicalRates.length < 10) return null;
    
    const meanRate = this.computeMean(historicalRates);
    const stdDevRate = this.computeStdDev(historicalRates);
    
    const deviation = Math.abs(rateOfChange - meanRate);
    const sigmaDeviation = stdDevRate > 0 ? deviation / stdDevRate : 0;
    
    if (sigmaDeviation < this.config.thresholds.rateOfChangeSigma) return null;
    
    const confidence = this.computeConfidence(sigmaDeviation, historicalRates.length, 'rate');
    if (confidence < this.config.minConfidence) return null;
    
    const severity = this.determineSeverity(sigmaDeviation, this.config.thresholds.rateOfChangeSigma);
    
    return {
      id: `anomaly_${Date.now()}_${metric.id}`,
      deviceId: metric.deviceId,
      metricName: metric.name,
      detectedAt: Date.now(),
      severity,
      confidence,
      
      description: `${metric.name} changing ${rateOfChange > 0 ? 'rapidly increasing' : 'rapidly decreasing'}`,
      technicalReason: `Rate of change ${Math.abs(rateOfChange).toFixed(2)} ${metric.unit}/s is ${sigmaDeviation.toFixed(1)}σ from typical rate`,
      
      baseline: {
        expectedValue: previousMetric.value + (meanRate * timeDelta),
        expectedRange: { 
          min: previousMetric.value + ((meanRate - 2*stdDevRate) * timeDelta),
          max: previousMetric.value + ((meanRate + 2*stdDevRate) * timeDelta)
        },
        actualValue: metric.value,
        deviationPercent: (Math.abs(valueDelta) / previousMetric.value) * 100,
        comparisonContext: 'Typical rate of change'
      },
      
      evidence: [
        {
          type: 'rate_of_change',
          details: `Changed by ${valueDelta.toFixed(2)} ${metric.unit} in ${timeDelta.toFixed(0)}s`,
          supportingData: {
            rateOfChange,
            meanRate,
            stdDevRate,
            previousValue: previousMetric.value
          }
        }
      ],
      
      requiredAction: severity === 'high' ? 'immediate_attention' : 'investigate',
      firstSeenAt: metric.timestamp,
      occurrenceCount: 1
    };
  }
  
  /**
   * Get or compute baselines for a device
   */
  private async getBaselines(
    deviceId: string,
    historicalData: BaseMetric[]
  ): Promise<HistoricalBaseline[]> {
    const cacheKey = deviceId;
    
    // Check cache
    if (this.baselineCache.has(cacheKey)) {
      const cached = this.baselineCache.get(cacheKey)!;
      if (Date.now() - cached[0].lastUpdated < 300000) { // 5 minute cache
        return cached;
      }
    }
    
    // Compute baselines for each time window
    const baselines: HistoricalBaseline[] = [];
    const timeWindows: Array<{ window: '1h' | '24h' | '7d' | '30d', ms: number }> = [
      { window: '1h', ms: 3600000 },
      { window: '24h', ms: 86400000 },
      { window: '7d', ms: 604800000 },
      { window: '30d', ms: 2592000000 }
    ];
    
    const deviceData = historicalData.filter(m => m.deviceId === deviceId);
    const now = Date.now();
    
    // Group by metric name
    const metricGroups = new Map<string, BaseMetric[]>();
    deviceData.forEach(m => {
      if (!metricGroups.has(m.name)) {
        metricGroups.set(m.name, []);
      }
      metricGroups.get(m.name)!.push(m);
    });
    
    for (const [metricName, metrics] of metricGroups.entries()) {
      for (const { window, ms } of timeWindows) {
        const windowData = metrics.filter(m => now - m.timestamp < ms);
        
        if (windowData.length < 10) continue; // Need minimum data points
        
        const values = windowData.map(m => m.value);
        const statistics = this.computeStatistics(values);
        
        // Compute time-of-day pattern if enabled
        let hourlyPattern: number[] | undefined;
        if (this.config.useTimeOfDayBaseline && window === '24h') {
          hourlyPattern = this.computeHourlyPattern(windowData);
        }
        
        baselines.push({
          deviceId,
          metricName,
          timeWindow: window,
          statistics,
          hourlyPattern,
          sampleSize: windowData.length,
          lastUpdated: now
        });
      }
    }
    
    this.baselineCache.set(cacheKey, baselines);
    return baselines;
  }
  
  /**
   * Get peer group for a device
   */
  private async getPeerGroup(
    device: BaseDevice,
    allDevices: BaseDevice[],
    historicalData: BaseMetric[]
  ): Promise<PeerGroup | null> {
    // Find similar devices (same type, same region)
    const peers = allDevices.filter(d => 
      d.id !== device.id &&
      d.type === device.type &&
      d.location?.region === device.location?.region &&
      d.status !== 'offline' &&
      !d.maintenanceMode
    );
    
    if (peers.length < 2) return null; // Need at least 2 peers
    
    const peerIds = peers.map(p => p.id);
    const groupName = `${device.type} in ${device.location?.region}`;
    
    // Compute aggregate statistics from peer data (last 24h)
    const now = Date.now();
    const peerData = historicalData.filter(m =>
      peerIds.includes(m.deviceId) &&
      now - m.timestamp < 86400000
    );
    
    if (peerData.length < 10) return null;
    
    const values = peerData.map(m => m.value);
    const aggregateStatistics = {
      mean: this.computeMean(values),
      stdDev: this.computeStdDev(values),
      min: Math.min(...values),
      max: Math.max(...values)
    };
    
    return {
      deviceIds: peerIds,
      groupName,
      criteria: {
        deviceType: device.type,
        region: device.location?.region
      },
      aggregateStatistics,
      lastUpdated: now
    };
  }
  
  /**
   * Select best baseline for time-aware comparison
   */
  private selectBestBaseline(
    metric: BaseMetric,
    baselines: HistoricalBaseline[]
  ): HistoricalBaseline | null {
    const metricBaselines = baselines.filter(b => b.metricName === metric.name);
    if (metricBaselines.length === 0) return null;
    
    // Prefer 24h baseline for time-aware comparison
    const preferred = metricBaselines.find(b => b.timeWindow === '24h');
    if (preferred && this.config.useTimeOfDayBaseline && preferred.hourlyPattern) {
      return preferred;
    }
    
    // Otherwise use 24h or 7d baseline
    return metricBaselines.find(b => b.timeWindow === '24h') ||
           metricBaselines.find(b => b.timeWindow === '7d') ||
           metricBaselines[0];
  }
  
  /**
   * Compute hourly pattern for time-of-day baseline
   */
  private computeHourlyPattern(metrics: BaseMetric[]): number[] {
    const hourlyBuckets: number[][] = Array.from({ length: 24 }, () => []);
    
    metrics.forEach(m => {
      const hour = new Date(m.timestamp).getHours();
      hourlyBuckets[hour].push(m.value);
    });
    
    return hourlyBuckets.map(bucket => 
      bucket.length > 0 ? this.computeMean(bucket) : 0
    );
  }
  
  /**
   * Get time context description
   */
  private getTimeContext(timestamp: number): string | null {
    if (!this.config.useTimeOfDayBaseline) return null;
    
    const hour = new Date(timestamp).getHours();
    
    if (hour >= 0 && hour < 6) return 'early morning';
    if (hour >= 6 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 21) return 'evening';
    return 'night';
  }
  
  /**
   * Compute confidence score
   */
  private computeConfidence(
    sigmaDeviation: number,
    sampleSize: number,
    method: 'historical' | 'peer' | 'rate'
  ): number {
    // Base confidence from deviation magnitude
    let confidence = Math.min(100, (sigmaDeviation / 5) * 100);
    
    // Adjust for sample size (more data = more confidence)
    if (sampleSize < 30) {
      confidence *= 0.8;
    } else if (sampleSize > 100) {
      confidence = Math.min(100, confidence * 1.1);
    }
    
    // Adjust for method (some methods are more reliable)
    if (method === 'rate') {
      confidence *= 0.85; // Rate changes are noisier
    } else if (method === 'peer') {
      confidence *= 0.9;  // Peer comparison has more variables
    }
    
    return Math.round(confidence);
  }
  
  /**
   * Determine severity from sigma deviation
   */
  private determineSeverity(
    sigmaDeviation: number,
    threshold: number
  ): 'low' | 'medium' | 'high' {
    if (sigmaDeviation >= threshold * 2) return 'high';
    if (sigmaDeviation >= threshold * 1.5) return 'medium';
    return 'low';
  }
  
  /**
   * Filter anomalies by confidence and apply cooldown
   */
  private filterAnomalies(anomalies: AnomalyDetection[]): AnomalyDetection[] {
    const now = Date.now();
    const cooldownMs = this.config.cooldownMinutes * 60000;
    
    return anomalies.filter(anomaly => {
      // Check confidence
      if (anomaly.confidence < this.config.minConfidence) {
        return false;
      }
      
      // Check cooldown
      const key = `${anomaly.deviceId}_${anomaly.metricName}`;
      const recent = this.recentAnomalies.get(key) || [];
      const recentSimilar = recent.find(a => 
        now - a.detectedAt < cooldownMs &&
        a.evidence[0]?.type === anomaly.evidence[0]?.type
      );
      
      if (recentSimilar) {
        // Update occurrence count instead of creating new anomaly
        recentSimilar.occurrenceCount++;
        return false;
      }
      
      // Add to recent anomalies
      recent.push(anomaly);
      this.recentAnomalies.set(key, recent);
      
      // Clean up old anomalies
      this.recentAnomalies.set(
        key,
        recent.filter(a => now - a.detectedAt < cooldownMs * 2)
      );
      
      return true;
    });
  }
  
  /**
   * Utility: Compute statistics
   */
  private computeStatistics(values: number[]) {
    const sorted = [...values].sort((a, b) => a - b);
    const mean = this.computeMean(values);
    const stdDev = this.computeStdDev(values);
    
    return {
      mean,
      median: sorted[Math.floor(sorted.length / 2)],
      stdDev,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      p5: sorted[Math.floor(sorted.length * 0.05)],
      p95: sorted[Math.floor(sorted.length * 0.95)]
    };
  }
  
  /**
   * Utility: Compute mean
   */
  private computeMean(values: number[]): number {
    return values.reduce((sum, v) => sum + v, 0) / values.length;
  }
  
  /**
   * Utility: Compute standard deviation
   */
  private computeStdDev(values: number[]): number {
    const mean = this.computeMean(values);
    const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
    const variance = this.computeMean(squaredDiffs);
    return Math.sqrt(variance);
  }
  
  /**
   * Utility: Group metrics by device
   */
  private groupByDevice(metrics: BaseMetric[]): Map<string, BaseMetric[]> {
    const grouped = new Map<string, BaseMetric[]>();
    
    metrics.forEach(metric => {
      if (!grouped.has(metric.deviceId)) {
        grouped.set(metric.deviceId, []);
      }
      grouped.get(metric.deviceId)!.push(metric);
    });
    
    return grouped;
  }
  
  /**
   * Update configuration
   */
  updateConfig(config: Partial<AnomalyDetectionConfig>) {
    this.config = { ...this.config, ...config };
    console.log('[AnomalyDetection] Configuration updated', this.config);
  }
  
  /**
   * Clear caches (useful after config changes)
   */
  clearCaches() {
    this.baselineCache.clear();
    this.peerGroupCache.clear();
    this.recentAnomalies.clear();
    console.log('[AnomalyDetection] Caches cleared');
  }
}
