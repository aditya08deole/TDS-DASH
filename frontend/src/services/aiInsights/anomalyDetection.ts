/**
 * AI Anomaly Detection Engine
 * Conservative, explainable anomaly detection relative to baselines
 */

import { BaseMetric, BaseDevice } from '../../utils/dataAggregation';

export interface AnomalyDetection {
  id: string;
  deviceId: string;
  metricName: string;
  currentValue: number;
  expectedRange: { min: number; max: number };
  deviationMagnitude: number; // How far outside normal (in std devs)
  confidence: number; // 0-100
  severity: 'watch' | 'minor' | 'moderate' | 'significant';
  detectedAt: number;
  explanation: string;
  comparisonType: 'historical' | 'peer' | 'temporal' | 'contextual';
  historicalContext?: {
    baseline: number;
    stdDev: number;
    sampleSize: number;
  };
  peerContext?: {
    peerDevices: string[];
    peerAverage: number;
    peerStdDev: number;
  };
}

export interface AnomalyConfig {
  enabled: boolean;
  minConfidence: number; // 0-100, filter out low confidence
  watchThreshold: number; // Std devs for 'watch' level
  minorThreshold: number; // Std devs for 'minor' level
  moderateThreshold: number; // Std devs for 'moderate' level
  significantThreshold: number; // Std devs for 'significant' level
  minHistoricalSamples: number; // Min data points for baseline
  minPeerDevices: number; // Min peer devices for comparison
  enabledDetectors: {
    historical: boolean;
    peer: boolean;
    temporal: boolean;
    contextual: boolean;
  };
}

const DEFAULT_CONFIG: AnomalyConfig = {
  enabled: true,
  minConfidence: 70,
  watchThreshold: 2.0,
  minorThreshold: 3.0,
  moderateThreshold: 4.0,
  significantThreshold: 5.0,
  minHistoricalSamples: 20,
  minPeerDevices: 3,
  enabledDetectors: {
    historical: true,
    peer: true,
    temporal: true,
    contextual: true
  }
};

/**
 * Detect anomalies in current metrics relative to historical baseline
 */
export function detectHistoricalAnomalies(
  currentMetrics: BaseMetric[],
  historicalMetrics: BaseMetric[],
  config: AnomalyConfig = DEFAULT_CONFIG
): AnomalyDetection[] {
  if (!config.enabledDetectors.historical) return [];
  
  const anomalies: AnomalyDetection[] = [];
  
  // Group historical by device+metric
  const historicalByKey = new Map<string, number[]>();
  historicalMetrics.forEach(m => {
    const key = `${m.deviceId}_${m.name}`;
    if (!historicalByKey.has(key)) {
      historicalByKey.set(key, []);
    }
    historicalByKey.get(key)!.push(m.value);
  });
  
  currentMetrics.forEach(current => {
    const key = `${current.deviceId}_${current.name}`;
    const historical = historicalByKey.get(key);
    
    if (!historical || historical.length < config.minHistoricalSamples) {
      return; // Not enough data
    }
    
    const baseline = mean(historical);
    const stdDev = standardDeviation(historical);
    
    if (stdDev === 0) return; // No variation, skip
    
    const deviation = Math.abs(current.value - baseline) / stdDev;
    
    if (deviation >= config.watchThreshold) {
      const severity = getSeverityFromDeviation(deviation, config);
      const confidence = calculateConfidence(historical.length, deviation, config);
      
      if (confidence >= config.minConfidence) {
        anomalies.push({
          id: `anom_hist_${current.id}_${Date.now()}`,
          deviceId: current.deviceId,
          metricName: current.name,
          currentValue: current.value,
          expectedRange: {
            min: baseline - 2 * stdDev,
            max: baseline + 2 * stdDev
          },
          deviationMagnitude: deviation,
          confidence,
          severity,
          detectedAt: Date.now(),
          explanation: generateHistoricalExplanation(current, baseline, stdDev, deviation),
          comparisonType: 'historical',
          historicalContext: {
            baseline,
            stdDev,
            sampleSize: historical.length
          }
        });
      }
    }
  });
  
  return anomalies;
}

/**
 * Detect anomalies by comparing to peer devices
 */
export function detectPeerAnomalies(
  currentMetrics: BaseMetric[],
  devices: BaseDevice[],
  config: AnomalyConfig = DEFAULT_CONFIG
): AnomalyDetection[] {
  if (!config.enabledDetectors.peer) return [];
  
  const anomalies: AnomalyDetection[] = [];
  
  // Group metrics by location and metric type
  const metricsByLocationAndType = new Map<string, BaseMetric[]>();
  currentMetrics.forEach(m => {
    const device = devices.find(d => d.id === m.deviceId);
    if (!device) return;
    
    const key = `${device.location.region}_${m.category}_${m.name}`;
    if (!metricsByLocationAndType.has(key)) {
      metricsByLocationAndType.set(key, []);
    }
    metricsByLocationAndType.get(key)!.push(m);
  });
  
  // Check each metric against its peers
  metricsByLocationAndType.forEach((peers, key) => {
    if (peers.length < config.minPeerDevices) return;
    
    const values = peers.map(p => p.value);
    const peerAverage = mean(values);
    const peerStdDev = standardDeviation(values);
    
    if (peerStdDev === 0) return;
    
    peers.forEach(current => {
      const deviation = Math.abs(current.value - peerAverage) / peerStdDev;
      
      if (deviation >= config.watchThreshold) {
        const severity = getSeverityFromDeviation(deviation, config);
        const confidence = calculateConfidence(peers.length, deviation, config);
        
        if (confidence >= config.minConfidence) {
          anomalies.push({
            id: `anom_peer_${current.id}_${Date.now()}`,
            deviceId: current.deviceId,
            metricName: current.name,
            currentValue: current.value,
            expectedRange: {
              min: peerAverage - 2 * peerStdDev,
              max: peerAverage + 2 * peerStdDev
            },
            deviationMagnitude: deviation,
            confidence,
            severity,
            detectedAt: Date.now(),
            explanation: generatePeerExplanation(current, peerAverage, peerStdDev, peers.length),
            comparisonType: 'peer',
            peerContext: {
              peerDevices: peers.filter(p => p.id !== current.id).map(p => p.deviceId),
              peerAverage,
              peerStdDev
            }
          });
        }
      }
    });
  });
  
  return anomalies;
}

/**
 * Detect temporal anomalies (time-of-day patterns)
 */
export function detectTemporalAnomalies(
  currentMetrics: BaseMetric[],
  historicalMetrics: BaseMetric[],
  config: AnomalyConfig = DEFAULT_CONFIG
): AnomalyDetection[] {
  if (!config.enabledDetectors.temporal) return [];
  
  const anomalies: AnomalyDetection[] = [];
  const currentHour = new Date().getHours();
  
  // Group historical by device+metric+hour
  const historicalByHour = new Map<string, number[]>();
  historicalMetrics.forEach(m => {
    const hour = new Date(m.timestamp).getHours();
    const key = `${m.deviceId}_${m.name}_${hour}`;
    if (!historicalByHour.has(key)) {
      historicalByHour.set(key, []);
    }
    historicalByHour.get(key)!.push(m.value);
  });
  
  currentMetrics.forEach(current => {
    const key = `${current.deviceId}_${current.name}_${currentHour}`;
    const historical = historicalByHour.get(key);
    
    if (!historical || historical.length < config.minHistoricalSamples / 2) {
      return; // Less strict for hourly patterns
    }
    
    const baseline = mean(historical);
    const stdDev = standardDeviation(historical);
    
    if (stdDev === 0) return;
    
    const deviation = Math.abs(current.value - baseline) / stdDev;
    
    if (deviation >= config.watchThreshold * 1.2) { // Slightly higher threshold
      const severity = getSeverityFromDeviation(deviation, config);
      const confidence = calculateConfidence(historical.length, deviation, config) * 0.9; // Slightly lower confidence
      
      if (confidence >= config.minConfidence) {
        anomalies.push({
          id: `anom_temp_${current.id}_${Date.now()}`,
          deviceId: current.deviceId,
          metricName: current.name,
          currentValue: current.value,
          expectedRange: {
            min: baseline - 2 * stdDev,
            max: baseline + 2 * stdDev
          },
          deviationMagnitude: deviation,
          confidence,
          severity,
          detectedAt: Date.now(),
          explanation: `${current.name} is ${deviation.toFixed(1)}σ from typical pattern for this time of day (${currentHour}:00). Usually ${baseline.toFixed(1)} ${current.unit} at this hour.`,
          comparisonType: 'temporal'
        });
      }
    }
  });
  
  return anomalies;
}

/**
 * Detect contextual anomalies (correlated changes)
 */
export function detectContextualAnomalies(
  currentMetrics: BaseMetric[],
  devices: BaseDevice[],
  config: AnomalyConfig = DEFAULT_CONFIG
): AnomalyDetection[] {
  if (!config.enabledDetectors.contextual) return [];
  
  const anomalies: AnomalyDetection[] = [];
  
  // Look for devices with multiple metrics showing unusual patterns
  const deviceMetricCounts = new Map<string, number>();
  currentMetrics.forEach(m => {
    deviceMetricCounts.set(m.deviceId, (deviceMetricCounts.get(m.deviceId) || 0) + 1);
  });
  
  // Identify devices with correlated issues
  devices.forEach(device => {
    const deviceMetrics = currentMetrics.filter(m => m.deviceId === device.id);
    if (deviceMetrics.length < 2) return;
    
    // Check if multiple metrics are out of normal range
    const outOfRange = deviceMetrics.filter(m => {
      if (!device.metrics) return false;
      const expected = device.metrics[m.name];
      if (expected === undefined) return false;
      return Math.abs(m.value - expected) / expected > 0.2; // 20% deviation
    });
    
    if (outOfRange.length >= 2) {
      outOfRange.forEach(metric => {
        anomalies.push({
          id: `anom_ctx_${metric.id}_${Date.now()}`,
          deviceId: metric.deviceId,
          metricName: metric.name,
          currentValue: metric.value,
          expectedRange: {
            min: device.metrics![metric.name] * 0.8,
            max: device.metrics![metric.name] * 1.2
          },
          deviationMagnitude: 2.5,
          confidence: 80,
          severity: 'moderate',
          detectedAt: Date.now(),
          explanation: `Multiple correlated metrics showing unusual behavior on ${device.name}. ${outOfRange.length} metrics deviate from expected patterns, suggesting systemic issue.`,
          comparisonType: 'contextual'
        });
      });
    }
  });
  
  return anomalies;
}

/**
 * Get all anomalies from all detectors
 */
export function detectAllAnomalies(
  currentMetrics: BaseMetric[],
  historicalMetrics: BaseMetric[],
  devices: BaseDevice[],
  config: AnomalyConfig = DEFAULT_CONFIG
): AnomalyDetection[] {
  if (!config.enabled) return [];
  
  const allAnomalies = [
    ...detectHistoricalAnomalies(currentMetrics, historicalMetrics, config),
    ...detectPeerAnomalies(currentMetrics, devices, config),
    ...detectTemporalAnomalies(currentMetrics, historicalMetrics, config),
    ...detectContextualAnomalies(currentMetrics, devices, config)
  ];
  
  // Deduplicate by device+metric
  const seen = new Set<string>();
  return allAnomalies.filter(a => {
    const key = `${a.deviceId}_${a.metricName}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Helper functions
function mean(values: number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function standardDeviation(values: number[]): number {
  const avg = mean(values);
  const squareDiffs = values.map(v => Math.pow(v - avg, 2));
  const avgSquareDiff = mean(squareDiffs);
  return Math.sqrt(avgSquareDiff);
}

function getSeverityFromDeviation(deviation: number, config: AnomalyConfig): AnomalyDetection['severity'] {
  if (deviation >= config.significantThreshold) return 'significant';
  if (deviation >= config.moderateThreshold) return 'moderate';
  if (deviation >= config.minorThreshold) return 'minor';
  return 'watch';
}

function calculateConfidence(sampleSize: number, deviation: number, config: AnomalyConfig): number {
  // Confidence increases with sample size and deviation magnitude
  const sizeConfidence = Math.min(100, (sampleSize / config.minHistoricalSamples) * 70);
  const deviationConfidence = Math.min(30, deviation * 5);
  return Math.round(sizeConfidence + deviationConfidence);
}

function generateHistoricalExplanation(
  metric: BaseMetric,
  baseline: number,
  stdDev: number,
  deviation: number
): string {
  const direction = metric.value > baseline ? 'higher' : 'lower';
  const percent = Math.abs((metric.value - baseline) / baseline * 100);
  
  return `${metric.name} is ${percent.toFixed(0)}% ${direction} than historical baseline (${baseline.toFixed(1)} ${metric.unit}). Current: ${metric.value.toFixed(1)} ${metric.unit}. Deviation: ${deviation.toFixed(1)}σ.`;
}

function generatePeerExplanation(
  metric: BaseMetric,
  peerAverage: number,
  peerStdDev: number,
  peerCount: number
): string {
  const direction = metric.value > peerAverage ? 'higher' : 'lower';
  const percent = Math.abs((metric.value - peerAverage) / peerAverage * 100);
  
  return `${metric.name} is ${percent.toFixed(0)}% ${direction} than ${peerCount} peer devices in same region (avg: ${peerAverage.toFixed(1)} ${metric.unit}). May indicate localized issue or sensor calibration drift.`;
}
