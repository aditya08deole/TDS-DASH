/**
 * Early-Warning Signal Detection System
 * 
 * Identifies pre-incident conditions and emerging risks BEFORE they become incidents:
 * - Slow upward/downward trends approaching limits
 * - Increased variability (instability warning)
 * - Repeated near-threshold behavior
 * - Correlated changes across multiple devices
 * 
 * Design Principles:
 * - Watch conditions, NOT alarms (visually distinct from incidents)
 * - Conservative thresholds (avoid alert fatigue)
 * - Clear time horizon ("within 2 hours if trend continues")
 * - Explainable (operators see the trend data)
 */

import { BaseDevice, BaseMetric } from '../../utils/dataAggregation';
import { AnomalyDetection } from './anomalyDetection';

/**
 * Early Warning Signal
 */
export interface EarlyWarningSignal {
  id: string;
  type: 'trend' | 'variability' | 'near_threshold' | 'correlation' | 'degradation';
  severity: 'watch' | 'caution' | 'warning';
  confidence: number; // 0-100
  
  // Affected entities
  deviceIds: string[];
  metricNames: string[];
  locationIds?: string[];
  
  // Human-readable description
  title: string;
  description: string;
  technicalDetails: string;
  
  // Time horizon
  timeToImpact?: {
    estimatedMinutes: number;
    confidenceRange: { min: number; max: number };
    assumptions: string[];
  };
  
  // Supporting evidence
  evidence: {
    trendData?: Array<{ timestamp: number; value: number }>;
    thresholdInfo?: { current: number; threshold: number; unit: string };
    correlatedDevices?: string[];
    statisticalMeasure?: Record<string, number>;
  };
  
  // Recommended actions
  suggestedActions: string[];
  
  // Metadata
  detectedAt: number;
  expiresAt?: number; // Some signals are time-limited
  relatedIncidentIds?: string[];
}

/**
 * Early Warning Configuration
 */
export interface EarlyWarningConfig {
  enabled: boolean;
  
  // Trend detection
  trendDetection: {
    enabled: boolean;
    minDataPoints: number;        // Default: 6 (need trend history)
    significanceThreshold: number; // Default: 0.7 (R² for linear fit)
    forecastHorizonMinutes: number; // Default: 120 (2 hours)
    thresholdProximityPercent: number; // Default: 80 (warn at 80% of threshold)
  };
  
  // Variability detection
  variabilityDetection: {
    enabled: boolean;
    increaseFactor: number;       // Default: 2.0 (2x normal variability)
    minDuration: number;          // Default: 600000 (10 minutes)
  };
  
  // Near-threshold detection
  nearThresholdDetection: {
    enabled: boolean;
    proximityPercent: number;     // Default: 90 (warn at 90% of threshold)
    repeatCount: number;          // Default: 3 (3 times near threshold)
    timeWindowMinutes: number;    // Default: 30
  };
  
  // Correlation detection
  correlationDetection: {
    enabled: boolean;
    minCorrelation: number;       // Default: 0.7 (Pearson correlation)
    minDevices: number;           // Default: 3 (at least 3 devices)
    timeWindowMinutes: number;    // Default: 60
  };
  
  // Signal lifetime
  signalLifetimeMinutes: number;  // Default: 120 (signals expire after 2 hours)
  minConfidence: number;          // Default: 60 (lower than anomalies)
}

/**
 * Default configuration
 */
export const DEFAULT_EARLY_WARNING_CONFIG: EarlyWarningConfig = {
  enabled: true,
  
  trendDetection: {
    enabled: true,
    minDataPoints: 6,
    significanceThreshold: 0.7,
    forecastHorizonMinutes: 120,
    thresholdProximityPercent: 80
  },
  
  variabilityDetection: {
    enabled: true,
    increaseFactor: 2.0,
    minDuration: 600000
  },
  
  nearThresholdDetection: {
    enabled: true,
    proximityPercent: 90,
    repeatCount: 3,
    timeWindowMinutes: 30
  },
  
  correlationDetection: {
    enabled: true,
    minCorrelation: 0.7,
    minDevices: 3,
    timeWindowMinutes: 60
  },
  
  signalLifetimeMinutes: 120,
  minConfidence: 60
};

/**
 * Known operational thresholds (configurable per installation)
 */
interface OperationalThreshold {
  metricName: string;
  deviceType?: string;
  minValue?: number;
  maxValue?: number;
  unit: string;
  criticalLevel: 'warning' | 'critical';
}

/**
 * Early Warning Detection Engine
 */
export class EarlyWarningEngine {
  private config: EarlyWarningConfig;
  private thresholds: Map<string, OperationalThreshold>;
  private activeSignals: Map<string, EarlyWarningSignal>;
  
  constructor(
    config: EarlyWarningConfig = DEFAULT_EARLY_WARNING_CONFIG,
    thresholds: OperationalThreshold[] = []
  ) {
    this.config = config;
    this.thresholds = new Map(thresholds.map(t => [this.getThresholdKey(t), t]));
    this.activeSignals = new Map();
  }
  
  /**
   * Detect early warning signals
   */
  async detectSignals(
    devices: BaseDevice[],
    metrics: BaseMetric[],
    historicalData: BaseMetric[],
    existingAnomalies: AnomalyDetection[]
  ): Promise<EarlyWarningSignal[]> {
    if (!this.config.enabled) {
      return [];
    }
    
    const signals: EarlyWarningSignal[] = [];
    const now = Date.now();
    
    // Clean up expired signals
    this.cleanupExpiredSignals(now);
    
    // 1. Trend Detection
    if (this.config.trendDetection.enabled) {
      const trendSignals = await this.detectTrends(
        devices,
        metrics,
        historicalData
      );
      signals.push(...trendSignals);
    }
    
    // 2. Variability Detection
    if (this.config.variabilityDetection.enabled) {
      const variabilitySignals = await this.detectIncreasedVariability(
        devices,
        metrics,
        historicalData
      );
      signals.push(...variabilitySignals);
    }
    
    // 3. Near-Threshold Detection
    if (this.config.nearThresholdDetection.enabled) {
      const thresholdSignals = await this.detectNearThreshold(
        devices,
        metrics,
        historicalData
      );
      signals.push(...thresholdSignals);
    }
    
    // 4. Correlation Detection
    if (this.config.correlationDetection.enabled) {
      const correlationSignals = await this.detectCorrelations(
        devices,
        metrics,
        historicalData
      );
      signals.push(...correlationSignals);
    }
    
    // 5. Degradation Detection (from anomalies)
    const degradationSignals = this.detectDegradation(existingAnomalies);
    signals.push(...degradationSignals);
    
    // Filter and deduplicate
    return this.filterSignals(signals);
  }
  
  /**
   * Detect upward/downward trends approaching thresholds
   */
  private async detectTrends(
    devices: BaseDevice[],
    currentMetrics: BaseMetric[],
    historicalData: BaseMetric[]
  ): Promise<EarlyWarningSignal[]> {
    const signals: EarlyWarningSignal[] = [];
    const cfg = this.config.trendDetection;
    
    // Group by device and metric
    const groups = this.groupMetrics(currentMetrics.concat(historicalData));
    
    for (const [key, metrics] of groups.entries()) {
      const [deviceId, metricName] = key.split('::');
      const device = devices.find(d => d.id === deviceId);
      if (!device) continue;
      
      // Get threshold for this metric
      const threshold = this.getThreshold(metricName, device.type);
      if (!threshold) continue;
      
      // Need recent history for trend
      const recent = metrics
        .filter(m => Date.now() - m.timestamp < cfg.forecastHorizonMinutes * 60000)
        .sort((a, b) => a.timestamp - b.timestamp);
      
      if (recent.length < cfg.minDataPoints) continue;
      
      // Compute linear trend
      const trend = this.computeLinearTrend(recent.map(m => m.value));
      
      // Check if trend is significant and approaching threshold
      if (trend.rSquared < cfg.significanceThreshold) continue;
      
      const currentValue = recent[recent.length - 1].value;
      const projectedValue = this.projectValue(
        currentValue,
        trend.slope,
        cfg.forecastHorizonMinutes
      );
      
      // Check if approaching min or max threshold
      let approachingThreshold = false;
      let thresholdType: 'min' | 'max' | null = null;
      let thresholdValue: number | null = null;
      
      if (threshold.maxValue !== undefined) {
        const proximityPercent = (currentValue / threshold.maxValue) * 100;
        const projectedPercent = (projectedValue / threshold.maxValue) * 100;
        
        if (projectedPercent >= cfg.thresholdProximityPercent && trend.slope > 0) {
          approachingThreshold = true;
          thresholdType = 'max';
          thresholdValue = threshold.maxValue;
        }
      }
      
      if (threshold.minValue !== undefined) {
        const proximityPercent = (currentValue / threshold.minValue) * 100;
        const projectedPercent = (projectedValue / threshold.minValue) * 100;
        
        if (projectedPercent <= (100 - cfg.thresholdProximityPercent) && trend.slope < 0) {
          approachingThreshold = true;
          thresholdType = 'min';
          thresholdValue = threshold.minValue;
        }
      }
      
      if (!approachingThreshold || !thresholdValue) continue;
      
      // Estimate time to impact
      const timeToThreshold = this.estimateTimeToThreshold(
        currentValue,
        thresholdValue,
        trend.slope
      );
      
      if (!timeToThreshold || timeToThreshold > cfg.forecastHorizonMinutes * 2) continue;
      
      // Compute confidence based on R² and data quality
      const confidence = Math.round(trend.rSquared * 100 * 0.8); // Conservative
      
      if (confidence < this.config.minConfidence) continue;
      
      // Determine severity based on time to impact
      let severity: 'watch' | 'caution' | 'warning';
      if (timeToThreshold < 30) {
        severity = 'warning';
      } else if (timeToThreshold < 60) {
        severity = 'caution';
      } else {
        severity = 'watch';
      }
      
      const signal: EarlyWarningSignal = {
        id: `ews_trend_${Date.now()}_${deviceId}`,
        type: 'trend',
        severity,
        confidence,
        
        deviceIds: [deviceId],
        metricNames: [metricName],
        
        title: `${metricName} trending ${trend.slope > 0 ? 'upward' : 'downward'} toward ${thresholdType} limit`,
        description: `${metricName} at ${device.name} is ${trend.slope > 0 ? 'rising' : 'falling'} steadily and may reach ${thresholdType === 'max' ? 'maximum' : 'minimum'} threshold within ${timeToThreshold} minutes if trend continues`,
        technicalDetails: `Linear trend detected with R²=${trend.rSquared.toFixed(2)}, slope=${trend.slope.toFixed(3)} ${threshold.unit}/min. Current: ${currentValue.toFixed(2)}, Projected: ${projectedValue.toFixed(2)}, Threshold: ${thresholdValue}`,
        
        timeToImpact: {
          estimatedMinutes: timeToThreshold,
          confidenceRange: {
            min: Math.round(timeToThreshold * 0.7),
            max: Math.round(timeToThreshold * 1.5)
          },
          assumptions: [
            'Trend continues at current rate',
            'No intervention or operational changes',
            `Based on ${recent.length} recent measurements`
          ]
        },
        
        evidence: {
          trendData: recent.slice(-20).map(m => ({
            timestamp: m.timestamp,
            value: m.value
          })),
          thresholdInfo: {
            current: currentValue,
            threshold: thresholdValue,
            unit: threshold.unit
          },
          statisticalMeasure: {
            rSquared: trend.rSquared,
            slope: trend.slope,
            intercept: trend.intercept
          }
        },
        
        suggestedActions: [
          `Monitor ${metricName} closely for next ${timeToThreshold} minutes`,
          `Review operational parameters for ${device.name}`,
          `Consider preemptive adjustment if trend persists`,
          `Check for similar trends in peer devices`
        ],
        
        detectedAt: Date.now(),
        expiresAt: Date.now() + (this.config.signalLifetimeMinutes * 60000)
      };
      
      signals.push(signal);
    }
    
    return signals;
  }
  
  /**
   * Detect increased variability (instability warning)
   */
  private async detectIncreasedVariability(
    devices: BaseDevice[],
    currentMetrics: BaseMetric[],
    historicalData: BaseMetric[]
  ): Promise<EarlyWarningSignal[]> {
    const signals: EarlyWarningSignal[] = [];
    const cfg = this.config.variabilityDetection;
    
    const groups = this.groupMetrics(currentMetrics.concat(historicalData));
    
    for (const [key, metrics] of groups.entries()) {
      const [deviceId, metricName] = key.split('::');
      const device = devices.find(d => d.id === deviceId);
      if (!device) continue;
      
      const now = Date.now();
      
      // Compare recent variability to baseline variability
      const recent = metrics.filter(m => now - m.timestamp < cfg.minDuration);
      const baseline = metrics.filter(m => 
        now - m.timestamp >= cfg.minDuration && 
        now - m.timestamp < cfg.minDuration * 4
      );
      
      if (recent.length < 6 || baseline.length < 12) continue;
      
      const recentStdDev = this.computeStdDev(recent.map(m => m.value));
      const baselineStdDev = this.computeStdDev(baseline.map(m => m.value));
      
      if (baselineStdDev === 0) continue;
      
      const increaseFactor = recentStdDev / baselineStdDev;
      
      if (increaseFactor < cfg.increaseFactor) continue;
      
      // Compute confidence based on sample sizes and increase magnitude
      const confidence = Math.min(95, Math.round(
        (Math.min(recent.length, baseline.length) / 20) * 
        (increaseFactor / cfg.increaseFactor) * 80
      ));
      
      if (confidence < this.config.minConfidence) continue;
      
      const severity: 'watch' | 'caution' | 'warning' = 
        increaseFactor >= cfg.increaseFactor * 1.5 ? 'warning' :
        increaseFactor >= cfg.increaseFactor * 1.2 ? 'caution' : 'watch';
      
      const signal: EarlyWarningSignal = {
        id: `ews_variability_${Date.now()}_${deviceId}`,
        type: 'variability',
        severity,
        confidence,
        
        deviceIds: [deviceId],
        metricNames: [metricName],
        
        title: `${metricName} showing increased instability`,
        description: `${metricName} at ${device.name} has become ${increaseFactor.toFixed(1)}x more variable than baseline, suggesting potential instability or process disturbance`,
        technicalDetails: `Standard deviation increased from ${baselineStdDev.toFixed(3)} to ${recentStdDev.toFixed(3)} (${increaseFactor.toFixed(1)}x increase)`,
        
        evidence: {
          trendData: recent.slice(-30).map(m => ({
            timestamp: m.timestamp,
            value: m.value
          })),
          statisticalMeasure: {
            recentStdDev,
            baselineStdDev,
            increaseFactor,
            recentMean: this.computeMean(recent.map(m => m.value)),
            baselineMean: this.computeMean(baseline.map(m => m.value))
          }
        },
        
        suggestedActions: [
          `Investigate source of increased variability`,
          `Check for process changes or disturbances`,
          `Review sensor calibration if variability continues`,
          `Monitor for potential measurement issues`
        ],
        
        detectedAt: Date.now(),
        expiresAt: Date.now() + (this.config.signalLifetimeMinutes * 60000)
      };
      
      signals.push(signal);
    }
    
    return signals;
  }
  
  /**
   * Detect repeated near-threshold behavior
   */
  private async detectNearThreshold(
    devices: BaseDevice[],
    currentMetrics: BaseMetric[],
    historicalData: BaseMetric[]
  ): Promise<EarlyWarningSignal[]> {
    const signals: EarlyWarningSignal[] = [];
    const cfg = this.config.nearThresholdDetection;
    
    const groups = this.groupMetrics(currentMetrics.concat(historicalData));
    
    for (const [key, metrics] of groups.entries()) {
      const [deviceId, metricName] = key.split('::');
      const device = devices.find(d => d.id === deviceId);
      if (!device) continue;
      
      const threshold = this.getThreshold(metricName, device.type);
      if (!threshold) continue;
      
      const now = Date.now();
      const windowMs = cfg.timeWindowMinutes * 60000;
      const recent = metrics.filter(m => now - m.timestamp < windowMs);
      
      if (recent.length < cfg.repeatCount) continue;
      
      // Count near-threshold excursions
      let nearMaxCount = 0;
      let nearMinCount = 0;
      
      recent.forEach(m => {
        if (threshold.maxValue !== undefined) {
          const percentOfMax = (m.value / threshold.maxValue) * 100;
          if (percentOfMax >= cfg.proximityPercent) {
            nearMaxCount++;
          }
        }
        
        if (threshold.minValue !== undefined) {
          const percentOfMin = (m.value / threshold.minValue) * 100;
          if (percentOfMin <= (100 - cfg.proximityPercent)) {
            nearMinCount++;
          }
        }
      });
      
      if (nearMaxCount < cfg.repeatCount && nearMinCount < cfg.repeatCount) continue;
      
      const thresholdType = nearMaxCount >= cfg.repeatCount ? 'max' : 'min';
      const thresholdValue = thresholdType === 'max' ? threshold.maxValue! : threshold.minValue!;
      const nearCount = Math.max(nearMaxCount, nearMinCount);
      const currentValue = recent[recent.length - 1].value;
      
      const confidence = Math.min(90, Math.round(
        (nearCount / recent.length) * 100 * 0.9
      ));
      
      if (confidence < this.config.minConfidence) continue;
      
      const severity: 'watch' | 'caution' | 'warning' = 
        nearCount >= cfg.repeatCount * 2 ? 'warning' :
        nearCount >= cfg.repeatCount * 1.5 ? 'caution' : 'watch';
      
      const signal: EarlyWarningSignal = {
        id: `ews_near_threshold_${Date.now()}_${deviceId}`,
        type: 'near_threshold',
        severity,
        confidence,
        
        deviceIds: [deviceId],
        metricNames: [metricName],
        
        title: `${metricName} repeatedly approaching ${thresholdType} limit`,
        description: `${metricName} at ${device.name} has approached ${thresholdType === 'max' ? 'maximum' : 'minimum'} threshold ${nearCount} times in ${cfg.timeWindowMinutes} minutes, indicating operating near limits`,
        technicalDetails: `${nearCount} readings within ${100 - cfg.proximityPercent}% of ${thresholdType} threshold (${thresholdValue} ${threshold.unit}). Current: ${currentValue.toFixed(2)} ${threshold.unit}`,
        
        evidence: {
          trendData: recent.map(m => ({
            timestamp: m.timestamp,
            value: m.value
          })),
          thresholdInfo: {
            current: currentValue,
            threshold: thresholdValue,
            unit: threshold.unit
          },
          statisticalMeasure: {
            nearThresholdCount: nearCount,
            totalReadings: recent.length,
            proximityPercent: cfg.proximityPercent
          }
        },
        
        suggestedActions: [
          `Operating near ${thresholdType} limit - review setpoints`,
          `Consider increasing operational margin`,
          `Investigate if process is correctly tuned`,
          `Monitor for actual threshold exceedance`
        ],
        
        detectedAt: Date.now(),
        expiresAt: Date.now() + (this.config.signalLifetimeMinutes * 60000)
      };
      
      signals.push(signal);
    }
    
    return signals;
  }
  
  /**
   * Detect correlated changes across multiple devices
   */
  private async detectCorrelations(
    devices: BaseDevice[],
    currentMetrics: BaseMetric[],
    historicalData: BaseMetric[]
  ): Promise<EarlyWarningSignal[]> {
    const signals: EarlyWarningSignal[] = [];
    const cfg = this.config.correlationDetection;
    
    const now = Date.now();
    const windowMs = cfg.timeWindowMinutes * 60000;
    
    // Group by metric name across devices
    const metricGroups = new Map<string, Map<string, BaseMetric[]>>();
    
    currentMetrics.concat(historicalData)
      .filter(m => now - m.timestamp < windowMs)
      .forEach(m => {
        if (!metricGroups.has(m.name)) {
          metricGroups.set(m.name, new Map());
        }
        if (!metricGroups.get(m.name)!.has(m.deviceId)) {
          metricGroups.get(m.name)!.set(m.deviceId, []);
        }
        metricGroups.get(m.name)!.get(m.deviceId)!.push(m);
      });
    
    // Look for correlated changes
    for (const [metricName, deviceMap] of metricGroups.entries()) {
      if (deviceMap.size < cfg.minDevices) continue;
      
      // Check if multiple devices show similar trend
      const trends: Array<{ deviceId: string; slope: number; rSquared: number }> = [];
      
      for (const [deviceId, metrics] of deviceMap.entries()) {
        if (metrics.length < 6) continue;
        
        const sorted = metrics.sort((a, b) => a.timestamp - b.timestamp);
        const trend = this.computeLinearTrend(sorted.map(m => m.value));
        
        if (trend.rSquared >= 0.5) { // Lower threshold for correlation detection
          trends.push({ deviceId, slope: trend.slope, rSquared: trend.rSquared });
        }
      }
      
      if (trends.length < cfg.minDevices) continue;
      
      // Check if slopes have same sign and similar magnitude
      const positiveSlopes = trends.filter(t => t.slope > 0);
      const negativeSlopes = trends.filter(t => t.slope < 0);
      
      const correlatedTrends = positiveSlopes.length >= cfg.minDevices ? positiveSlopes :
                               negativeSlopes.length >= cfg.minDevices ? negativeSlopes : null;
      
      if (!correlatedTrends) continue;
      
      const avgSlope = this.computeMean(correlatedTrends.map(t => t.slope));
      const avgRSquared = this.computeMean(correlatedTrends.map(t => t.rSquared));
      
      const confidence = Math.min(90, Math.round(
        avgRSquared * 100 * 0.8 * (correlatedTrends.length / cfg.minDevices)
      ));
      
      if (confidence < this.config.minConfidence) continue;
      
      const severity: 'watch' | 'caution' | 'warning' = 
        correlatedTrends.length >= cfg.minDevices * 2 ? 'warning' :
        correlatedTrends.length >= cfg.minDevices * 1.5 ? 'caution' : 'watch';
      
      const affectedDeviceIds = correlatedTrends.map(t => t.deviceId);
      const affectedDevices = devices.filter(d => affectedDeviceIds.includes(d.id));
      
      // Get region info
      const regions = new Set(affectedDevices.map(d => d.location?.region).filter(Boolean));
      const regionText = regions.size === 1 ? 
        `in ${Array.from(regions)[0]}` : 
        `across ${regions.size} regions`;
      
      const signal: EarlyWarningSignal = {
        id: `ews_correlation_${Date.now()}_${metricName}`,
        type: 'correlation',
        severity,
        confidence,
        
        deviceIds: affectedDeviceIds,
        metricNames: [metricName],
        locationIds: Array.from(new Set(affectedDevices.map(d => d.location?.id).filter(Boolean))),
        
        title: `Correlated ${metricName} changes across multiple devices`,
        description: `${correlatedTrends.length} devices ${regionText} showing synchronized ${avgSlope > 0 ? 'increase' : 'decrease'} in ${metricName}, suggesting system-wide or environmental influence`,
        technicalDetails: `${correlatedTrends.length} devices with correlated trends (avg R²=${avgRSquared.toFixed(2)}, avg slope=${avgSlope.toFixed(4)})`,
        
        evidence: {
          correlatedDevices: affectedDeviceIds,
          statisticalMeasure: {
            deviceCount: correlatedTrends.length,
            avgSlope,
            avgRSquared,
            direction: avgSlope > 0 ? 'increasing' : 'decreasing'
          }
        },
        
        suggestedActions: [
          `Investigate system-wide cause affecting ${correlatedTrends.length} devices`,
          `Check for environmental changes or operational adjustments`,
          `Review if change is expected from recent configuration`,
          `Monitor for escalation across additional devices`
        ],
        
        detectedAt: Date.now(),
        expiresAt: Date.now() + (this.config.signalLifetimeMinutes * 60000)
      };
      
      signals.push(signal);
    }
    
    return signals;
  }
  
  /**
   * Detect degradation patterns from anomalies
   */
  private detectDegradation(
    anomalies: AnomalyDetection[]
  ): EarlyWarningSignal[] {
    const signals: EarlyWarningSignal[] = [];
    
    // Group anomalies by device
    const anomalyGroups = new Map<string, AnomalyDetection[]>();
    anomalies.forEach(a => {
      if (!anomalyGroups.has(a.deviceId)) {
        anomalyGroups.set(a.deviceId, []);
      }
      anomalyGroups.get(a.deviceId)!.push(a);
    });
    
    // Look for repeated or escalating anomalies
    for (const [deviceId, deviceAnomalies] of anomalyGroups.entries()) {
      if (deviceAnomalies.length < 2) continue;
      
      // Check for escalating severity
      const severityOrder = { low: 1, medium: 2, high: 3 };
      const severities = deviceAnomalies.map(a => severityOrder[a.severity]);
      const isEscalating = severities[severities.length - 1] > severities[0];
      
      // Check for increasing frequency
      const timestamps = deviceAnomalies.map(a => a.detectedAt).sort();
      const intervals = [];
      for (let i = 1; i < timestamps.length; i++) {
        intervals.push(timestamps[i] - timestamps[i-1]);
      }
      const avgInterval = this.computeMean(intervals);
      const latestInterval = intervals[intervals.length - 1];
      const isAccelerating = latestInterval < avgInterval * 0.7;
      
      if (!isEscalating && !isAccelerating) continue;
      
      const metricNames = Array.from(new Set(deviceAnomalies.map(a => a.metricName)));
      
      const signal: EarlyWarningSignal = {
        id: `ews_degradation_${Date.now()}_${deviceId}`,
        type: 'degradation',
        severity: isEscalating ? 'warning' : 'caution',
        confidence: 85,
        
        deviceIds: [deviceId],
        metricNames,
        
        title: `Potential degradation pattern detected`,
        description: `Device ${deviceId} showing ${deviceAnomalies.length} anomalies with ${isEscalating ? 'escalating severity' : ''} ${isAccelerating ? 'increasing frequency' : ''}`,
        technicalDetails: `${deviceAnomalies.length} anomalies detected. ${isEscalating ? 'Severity increased from ' + deviceAnomalies[0].severity + ' to ' + deviceAnomalies[deviceAnomalies.length-1].severity : ''}. ${isAccelerating ? 'Interval decreased to ' + (latestInterval/60000).toFixed(1) + ' minutes' : ''}`,
        
        evidence: {
          statisticalMeasure: {
            anomalyCount: deviceAnomalies.length,
            isEscalating: isEscalating ? 1 : 0,
            isAccelerating: isAccelerating ? 1 : 0,
            avgIntervalMinutes: avgInterval / 60000,
            latestIntervalMinutes: latestInterval / 60000
          }
        },
        
        suggestedActions: [
          `Investigate root cause of repeated anomalies`,
          `Consider preventive maintenance or inspection`,
          `Review device operational parameters`,
          `Monitor closely for continued degradation`
        ],
        
        detectedAt: Date.now(),
        expiresAt: Date.now() + (this.config.signalLifetimeMinutes * 60000)
      };
      
      signals.push(signal);
    }
    
    return signals;
  }
  
  /**
   * Register operational threshold
   */
  registerThreshold(threshold: OperationalThreshold) {
    const key = this.getThresholdKey(threshold);
    this.thresholds.set(key, threshold);
    console.log('[EarlyWarning] Threshold registered:', key);
  }
  
  /**
   * Get threshold for metric/device type
   */
  private getThreshold(metricName: string, deviceType?: string): OperationalThreshold | null {
    // Try specific device type first
    if (deviceType) {
      const specific = this.thresholds.get(`${metricName}::${deviceType}`);
      if (specific) return specific;
    }
    
    // Fall back to generic threshold
    return this.thresholds.get(`${metricName}::`) || null;
  }
  
  private getThresholdKey(threshold: OperationalThreshold): string {
    return `${threshold.metricName}::${threshold.deviceType || ''}`;
  }
  
  /**
   * Utilities
   */
  
  private groupMetrics(metrics: BaseMetric[]): Map<string, BaseMetric[]> {
    const groups = new Map<string, BaseMetric[]>();
    metrics.forEach(m => {
      const key = `${m.deviceId}::${m.name}`;
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(m);
    });
    return groups;
  }
  
  private computeLinearTrend(values: number[]): { slope: number; intercept: number; rSquared: number } {
    const n = values.length;
    const indices = Array.from({ length: n }, (_, i) => i);
    
    const sumX = indices.reduce((a, b) => a + b, 0);
    const sumY = values.reduce((a, b) => a + b, 0);
    const sumXY = indices.reduce((sum, x, i) => sum + x * values[i], 0);
    const sumX2 = indices.reduce((sum, x) => sum + x * x, 0);
    const sumY2 = values.reduce((sum, y) => sum + y * y, 0);
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    // Compute R²
    const yMean = sumY / n;
    const ssTot = values.reduce((sum, y) => sum + Math.pow(y - yMean, 2), 0);
    const ssRes = values.reduce((sum, y, i) => {
      const yPred = slope * i + intercept;
      return sum + Math.pow(y - yPred, 2);
    }, 0);
    const rSquared = 1 - (ssRes / ssTot);
    
    return { slope, intercept, rSquared: Math.max(0, rSquared) };
  }
  
  private projectValue(currentValue: number, slope: number, minutes: number): number {
    return currentValue + (slope * minutes);
  }
  
  private estimateTimeToThreshold(
    currentValue: number,
    threshold: number,
    slope: number
  ): number | null {
    if (slope === 0) return null;
    
    const delta = threshold - currentValue;
    const timeMinutes = delta / slope;
    
    if (timeMinutes <= 0) return null;
    
    return Math.round(timeMinutes);
  }
  
  private computeMean(values: number[]): number {
    return values.reduce((sum, v) => sum + v, 0) / values.length;
  }
  
  private computeStdDev(values: number[]): number {
    const mean = this.computeMean(values);
    const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
    const variance = this.computeMean(squaredDiffs);
    return Math.sqrt(variance);
  }
  
  private filterSignals(signals: EarlyWarningSignal[]): EarlyWarningSignal[] {
    // Deduplicate by device + type
    const unique = new Map<string, EarlyWarningSignal>();
    
    signals.forEach(signal => {
      const key = `${signal.deviceIds[0]}_${signal.type}`;
      const existing = unique.get(key);
      
      if (!existing || signal.confidence > existing.confidence) {
        unique.set(key, signal);
      }
    });
    
    return Array.from(unique.values());
  }
  
  private cleanupExpiredSignals(now: number) {
    for (const [key, signal] of this.activeSignals.entries()) {
      if (signal.expiresAt && signal.expiresAt < now) {
        this.activeSignals.delete(key);
      }
    }
  }
  
  /**
   * Update configuration
   */
  updateConfig(config: Partial<EarlyWarningConfig>) {
    this.config = { ...this.config, ...config };
    console.log('[EarlyWarning] Configuration updated', this.config);
  }
}
