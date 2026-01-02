/**
 * Early Warning Signals
 * Surface watch conditions before incidents occur
 */

import { BaseMetric, BaseDevice } from '../../utils/dataAggregation';

export interface EarlyWarning {
  id: string;
  type: 'trend' | 'variability' | 'near_threshold' | 'correlation' | 'degradation';
  deviceId: string;
  metricName: string;
  severity: 'watch' | 'caution' | 'warning';
  confidence: number;
  detectedAt: number;
  title: string;
  explanation: string;
  recommendation: string;
  timeHorizon?: string; // "within 2 hours", "within 24 hours"
  threshold?: number;
  currentValue?: number;
  trendData?: {
    direction: 'increasing' | 'decreasing';
    rate: number; // per hour
    recent: number[];
  };
}

export interface EarlyWarningConfig {
  enabled: boolean;
  minConfidence: number;
  trendWindow: number; // minutes
  variabilityWindow: number; // minutes
  nearThresholdMargin: number; // 0-1 (e.g., 0.1 = 10% from threshold)
  minTrendPoints: number;
}

const DEFAULT_CONFIG: EarlyWarningConfig = {
  enabled: true,
  minConfidence: 65,
  trendWindow: 60, // 1 hour
  variabilityWindow: 30,
  nearThresholdMargin: 0.15,
  minTrendPoints: 5
};

/**
 * Detect slow upward/downward trends
 */
export function detectTrends(
  historicalMetrics: BaseMetric[],
  thresholds: Map<string, { min: number; max: number }>,
  config: EarlyWarningConfig = DEFAULT_CONFIG
): EarlyWarning[] {
  const warnings: EarlyWarning[] = [];
  const cutoff = Date.now() - config.trendWindow * 60 * 1000;
  
  // Group by device+metric
  const metricGroups = new Map<string, BaseMetric[]>();
  historicalMetrics
    .filter(m => m.timestamp >= cutoff)
    .forEach(m => {
      const key = `${m.deviceId}_${m.name}`;
      if (!metricGroups.has(key)) {
        metricGroups.set(key, []);
      }
      metricGroups.get(key)!.push(m);
    });
  
  metricGroups.forEach((metrics, key) => {
    if (metrics.length < config.minTrendPoints) return;
    
    // Sort by time
    metrics.sort((a, b) => a.timestamp - b.timestamp);
    
    // Calculate trend using linear regression
    const trend = calculateTrend(metrics);
    if (!trend) return;
    
    const [deviceId, metricName] = key.split('_');
    const thresholdKey = `${metricName}`;
    const threshold = thresholds.get(thresholdKey);
    
    if (!threshold) return;
    
    const latest = metrics[metrics.length - 1];
    const rate = trend.slope * 3600 / 1000; // Convert to per hour
    
    // Check if trending toward threshold
    if (trend.slope > 0 && latest.value < threshold.max) {
      const timeToThreshold = (threshold.max - latest.value) / trend.slope;
      const hoursToThreshold = timeToThreshold / (3600 * 1000);
      
      if (hoursToThreshold > 0 && hoursToThreshold <= 8) { // Within 8 hours
        const severity = hoursToThreshold <= 2 ? 'warning' : hoursToThreshold <= 4 ? 'caution' : 'watch';
        
        warnings.push({
          id: `ew_trend_${key}_${Date.now()}`,
          type: 'trend',
          deviceId,
          metricName,
          severity,
          confidence: Math.min(95, 60 + trend.rSquared * 35),
          detectedAt: Date.now(),
          title: `Upward trend detected in ${metricName}`,
          explanation: `${metricName} has been increasing steadily over the past ${config.trendWindow} minutes. Current: ${latest.value.toFixed(1)} ${latest.unit}, Rate: +${rate.toFixed(2)} ${latest.unit}/hour.`,
          recommendation: `Monitor closely. If trend continues, may exceed threshold (${threshold.max} ${latest.unit}) within ${Math.round(hoursToThreshold)} hours.`,
          timeHorizon: hoursToThreshold <= 2 ? 'within 2 hours' : 'within 8 hours',
          threshold: threshold.max,
          currentValue: latest.value,
          trendData: {
            direction: 'increasing',
            rate,
            recent: metrics.slice(-5).map(m => m.value)
          }
        });
      }
    } else if (trend.slope < 0 && latest.value > threshold.min) {
      const timeToThreshold = (latest.value - threshold.min) / Math.abs(trend.slope);
      const hoursToThreshold = timeToThreshold / (3600 * 1000);
      
      if (hoursToThreshold > 0 && hoursToThreshold <= 8) {
        const severity = hoursToThreshold <= 2 ? 'warning' : hoursToThreshold <= 4 ? 'caution' : 'watch';
        
        warnings.push({
          id: `ew_trend_${key}_${Date.now()}`,
          type: 'trend',
          deviceId,
          metricName,
          severity,
          confidence: Math.min(95, 60 + trend.rSquared * 35),
          detectedAt: Date.now(),
          title: `Downward trend detected in ${metricName}`,
          explanation: `${metricName} has been decreasing steadily over the past ${config.trendWindow} minutes. Current: ${latest.value.toFixed(1)} ${latest.unit}, Rate: ${rate.toFixed(2)} ${latest.unit}/hour.`,
          recommendation: `Monitor closely. If trend continues, may fall below threshold (${threshold.min} ${latest.unit}) within ${Math.round(hoursToThreshold)} hours.`,
          timeHorizon: hoursToThreshold <= 2 ? 'within 2 hours' : 'within 8 hours',
          threshold: threshold.min,
          currentValue: latest.value,
          trendData: {
            direction: 'decreasing',
            rate,
            recent: metrics.slice(-5).map(m => m.value)
          }
        });
      }
    }
  });
  
  return warnings;
}

/**
 * Detect increased variability (instability)
 */
export function detectVariability(
  historicalMetrics: BaseMetric[],
  config: EarlyWarningConfig = DEFAULT_CONFIG
): EarlyWarning[] {
  const warnings: EarlyWarning[] = [];
  const cutoff = Date.now() - config.variabilityWindow * 60 * 1000;
  
  // Group by device+metric
  const metricGroups = new Map<string, BaseMetric[]>();
  historicalMetrics
    .filter(m => m.timestamp >= cutoff)
    .forEach(m => {
      const key = `${m.deviceId}_${m.name}`;
      if (!metricGroups.has(key)) {
        metricGroups.set(key, []);
      }
      metricGroups.get(key)!.push(m);
    });
  
  metricGroups.forEach((metrics, key) => {
    if (metrics.length < 10) return;
    
    const values = metrics.map(m => m.value);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const stdDev = Math.sqrt(values.map(v => Math.pow(v - mean, 2)).reduce((a, b) => a + b, 0) / values.length);
    const cv = stdDev / mean; // Coefficient of variation
    
    // High variability if CV > 0.2 (20%)
    if (cv > 0.2) {
      const [deviceId, metricName] = key.split('_');
      const latest = metrics[metrics.length - 1];
      
      warnings.push({
        id: `ew_var_${key}_${Date.now()}`,
        type: 'variability',
        deviceId,
        metricName,
        severity: cv > 0.4 ? 'warning' : cv > 0.3 ? 'caution' : 'watch',
        confidence: 75,
        detectedAt: Date.now(),
        title: `Increased variability in ${metricName}`,
        explanation: `${metricName} is fluctuating more than usual (coefficient of variation: ${(cv * 100).toFixed(0)}%). Recent range: ${Math.min(...values).toFixed(1)} - ${Math.max(...values).toFixed(1)} ${latest.unit}.`,
        recommendation: 'High variability may indicate sensor instability, environmental fluctuations, or system stress. Consider calibration check or environmental factors.',
        currentValue: latest.value
      });
    }
  });
  
  return warnings;
}

/**
 * Detect near-threshold behavior (repeated close calls)
 */
export function detectNearThreshold(
  recentMetrics: BaseMetric[],
  thresholds: Map<string, { min: number; max: number }>,
  config: EarlyWarningConfig = DEFAULT_CONFIG
): EarlyWarning[] {
  const warnings: EarlyWarning[] = [];
  
  // Group by device+metric
  const metricGroups = new Map<string, BaseMetric[]>();
  recentMetrics.forEach(m => {
    const key = `${m.deviceId}_${m.name}`;
    if (!metricGroups.has(key)) {
      metricGroups.set(key, []);
    }
    metricGroups.get(key)!.push(m);
  });
  
  metricGroups.forEach((metrics, key) => {
    if (metrics.length < 3) return;
    
    const [deviceId, metricName] = key.split('_');
    const thresholdKey = `${metricName}`;
    const threshold = thresholds.get(thresholdKey);
    
    if (!threshold) return;
    
    const latest = metrics[metrics.length - 1];
    const margin = config.nearThresholdMargin;
    
    // Check upper threshold
    const upperBuffer = threshold.max * margin;
    const nearUpper = metrics.filter(m => 
      m.value > (threshold.max - upperBuffer) && m.value <= threshold.max
    );
    
    if (nearUpper.length >= 3) {
      warnings.push({
        id: `ew_near_${key}_${Date.now()}`,
        type: 'near_threshold',
        deviceId,
        metricName,
        severity: nearUpper.length >= 5 ? 'warning' : 'caution',
        confidence: 85,
        detectedAt: Date.now(),
        title: `${metricName} repeatedly near upper limit`,
        explanation: `${metricName} has been within ${(margin * 100).toFixed(0)}% of upper threshold ${nearUpper.length} times recently. Current: ${latest.value.toFixed(1)} ${latest.unit}, Limit: ${threshold.max} ${latest.unit}.`,
        recommendation: 'Repeated near-threshold behavior suggests limited operational headroom. Consider preventive action before crossing threshold.',
        threshold: threshold.max,
        currentValue: latest.value
      });
    }
    
    // Check lower threshold
    const lowerBuffer = threshold.min * margin;
    const nearLower = metrics.filter(m => 
      m.value < (threshold.min + lowerBuffer) && m.value >= threshold.min
    );
    
    if (nearLower.length >= 3) {
      warnings.push({
        id: `ew_near_${key}_${Date.now()}`,
        type: 'near_threshold',
        deviceId,
        metricName,
        severity: nearLower.length >= 5 ? 'warning' : 'caution',
        confidence: 85,
        detectedAt: Date.now(),
        title: `${metricName} repeatedly near lower limit`,
        explanation: `${metricName} has been within ${(margin * 100).toFixed(0)}% of lower threshold ${nearLower.length} times recently. Current: ${latest.value.toFixed(1)} ${latest.unit}, Limit: ${threshold.min} ${latest.unit}.`,
        recommendation: 'Repeated near-threshold behavior suggests limited operational headroom. Consider preventive action before crossing threshold.',
        threshold: threshold.min,
        currentValue: latest.value
      });
    }
  });
  
  return warnings;
}

/**
 * Detect correlated changes across devices
 */
export function detectCorrelations(
  recentMetrics: BaseMetric[],
  devices: BaseDevice[]
): EarlyWarning[] {
  const warnings: EarlyWarning[] = [];
  
  // Group by region and metric type
  const regionMetrics = new Map<string, BaseMetric[]>();
  recentMetrics.forEach(m => {
    const device = devices.find(d => d.id === m.deviceId);
    if (!device) return;
    
    const key = `${device.location.region}_${m.name}`;
    if (!regionMetrics.has(key)) {
      regionMetrics.set(key, []);
    }
    regionMetrics.get(key)!.push(m);
  });
  
  // Check for synchronized changes
  regionMetrics.forEach((metrics, key) => {
    if (metrics.length < 3) return;
    
    const values = metrics.map(m => m.value);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const allIncreasing = values.every(v => v > mean * 1.1);
    const allDecreasing = values.every(v => v < mean * 0.9);
    
    if (allIncreasing || allDecreasing) {
      const [region, metricName] = key.split('_');
      const direction = allIncreasing ? 'increasing' : 'decreasing';
      
      warnings.push({
        id: `ew_corr_${key}_${Date.now()}`,
        type: 'correlation',
        deviceId: metrics[0].deviceId,
        metricName,
        severity: 'caution',
        confidence: 70,
        detectedAt: Date.now(),
        title: `Correlated ${direction} pattern in ${region}`,
        explanation: `${metrics.length} devices in ${region} showing synchronized ${direction} ${metricName}. May indicate regional environmental factor or systemic issue.`,
        recommendation: `Investigate common cause. Regional patterns suggest environmental condition (weather, usage spike) or upstream issue affecting multiple devices.`
      });
    }
  });
  
  return warnings;
}

/**
 * Get all early warnings
 */
export function detectAllEarlyWarnings(
  recentMetrics: BaseMetric[],
  historicalMetrics: BaseMetric[],
  devices: BaseDevice[],
  thresholds: Map<string, { min: number; max: number }>,
  config: EarlyWarningConfig = DEFAULT_CONFIG
): EarlyWarning[] {
  if (!config.enabled) return [];
  
  const allWarnings = [
    ...detectTrends(historicalMetrics, thresholds, config),
    ...detectVariability(historicalMetrics, config),
    ...detectNearThreshold(recentMetrics, thresholds, config),
    ...detectCorrelations(recentMetrics, devices)
  ];
  
  return allWarnings.filter(w => w.confidence >= config.minConfidence);
}

// Helper: Linear regression for trend detection
function calculateTrend(metrics: BaseMetric[]): { slope: number; intercept: number; rSquared: number } | null {
  const n = metrics.length;
  if (n < 3) return null;
  
  const x = metrics.map(m => m.timestamp);
  const y = metrics.map(m => m.value);
  
  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
  const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);
  const sumYY = y.reduce((sum, yi) => sum + yi * yi, 0);
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  
  // Calculate R²
  const yMean = sumY / n;
  const ssTotal = y.reduce((sum, yi) => sum + Math.pow(yi - yMean, 2), 0);
  const ssResidual = y.reduce((sum, yi, i) => {
    const predicted = slope * x[i] + intercept;
    return sum + Math.pow(yi - predicted, 2);
  }, 0);
  const rSquared = 1 - (ssResidual / ssTotal);
  
  return { slope, intercept, rSquared };
}
