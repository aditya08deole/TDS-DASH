/**
 * Predictive Insights Engine
 * Conservative short-horizon forecasts with uncertainty
 */

import { BaseMetric } from '../../utils/dataAggregation';

export interface PredictiveInsight {
  id: string;
  deviceId: string;
  metricName: string;
  forecastHorizon: number; // minutes
  currentValue: number;
  predictedValue: number;
  confidenceInterval: { lower: number; upper: number };
  confidence: number; // 0-100
  likelihood: 'low' | 'moderate' | 'high' | 'very_high';
  prediction: string;
  assumptions: string[];
  uncertainty: string;
  generatedAt: number;
  model: 'linear' | 'momentum' | 'seasonal';
}

export interface PredictionConfig {
  enabled: boolean;
  maxHorizon: number; // minutes (keep short)
  minHistoricalPoints: number;
  minConfidence: number;
  enabledModels: {
    linear: boolean;
    momentum: boolean;
    seasonal: boolean;
  };
}

const DEFAULT_CONFIG: PredictionConfig = {
  enabled: true,
  maxHorizon: 120, // 2 hours max
  minHistoricalPoints: 10,
  minConfidence: 60,
  enabledModels: {
    linear: true,
    momentum: true,
    seasonal: false // More conservative
  }
};

/**
 * Linear extrapolation (simplest, most transparent)
 */
export function predictLinear(
  historical: BaseMetric[],
  horizonMinutes: number,
  config: PredictionConfig = DEFAULT_CONFIG
): PredictiveInsight | null {
  if (!config.enabledModels.linear || historical.length < config.minHistoricalPoints) {
    return null;
  }
  
  // Sort by time
  const sorted = [...historical].sort((a, b) => a.timestamp - b.timestamp);
  const latest = sorted[sorted.length - 1];
  
  // Calculate trend
  const trend = calculateLinearTrend(sorted);
  if (!trend || trend.rSquared < 0.5) return null; // Low confidence in trend
  
  // Predict future value
  const futureTimestamp = Date.now() + horizonMinutes * 60 * 1000;
  const predictedValue = trend.slope * futureTimestamp + trend.intercept;
  
  // Calculate confidence interval (wider for longer horizons)
  const stdError = calculateStandardError(sorted, trend);
  const horizonFactor = 1 + (horizonMinutes / 60); // Increase uncertainty over time
  const margin = stdError * 1.96 * horizonFactor; // 95% CI
  
  const confidence = Math.round(Math.min(95, trend.rSquared * 100));
  
  if (confidence < config.minConfidence) return null;
  
  const likelihood = confidence >= 85 ? 'very_high' : confidence >= 75 ? 'high' : confidence >= 65 ? 'moderate' : 'low';
  
  return {
    id: `pred_lin_${latest.id}_${Date.now()}`,
    deviceId: latest.deviceId,
    metricName: latest.name,
    forecastHorizon: horizonMinutes,
    currentValue: latest.value,
    predictedValue,
    confidenceInterval: {
      lower: predictedValue - margin,
      upper: predictedValue + margin
    },
    confidence,
    likelihood,
    prediction: generatePredictionText(latest, predictedValue, horizonMinutes),
    assumptions: [
      'Current trend continues without intervention',
      'No sudden environmental changes',
      `Based on ${historical.length} recent measurements`
    ],
    uncertainty: `Prediction range: ${(predictedValue - margin).toFixed(1)} - ${(predictedValue + margin).toFixed(1)} ${latest.unit}`,
    generatedAt: Date.now(),
    model: 'linear'
  };
}

/**
 * Momentum-based prediction (accounts for acceleration)
 */
export function predictMomentum(
  historical: BaseMetric[],
  horizonMinutes: number,
  config: PredictionConfig = DEFAULT_CONFIG
): PredictiveInsight | null {
  if (!config.enabledModels.momentum || historical.length < config.minHistoricalPoints + 5) {
    return null;
  }
  
  const sorted = [...historical].sort((a, b) => a.timestamp - b.timestamp);
  const latest = sorted[sorted.length - 1];
  
  // Calculate first and second derivatives
  const recentWindow = sorted.slice(-10);
  const velocity = calculateVelocity(recentWindow);
  const acceleration = calculateAcceleration(recentWindow);
  
  if (velocity === null || acceleration === null) return null;
  
  // Predict using kinematic equation: x = x0 + vt + 0.5at²
  const t = horizonMinutes * 60; // seconds
  const predictedValue = latest.value + velocity * t + 0.5 * acceleration * t * t;
  
  // Confidence decreases with acceleration (more unpredictable)
  const baseConfidence = 75;
  const accelerationPenalty = Math.min(20, Math.abs(acceleration) * 100);
  const confidence = Math.round(Math.max(50, baseConfidence - accelerationPenalty));
  
  if (confidence < config.minConfidence) return null;
  
  // Wider confidence interval due to acceleration
  const stdDev = calculateStdDev(recentWindow.map(m => m.value));
  const margin = stdDev * 2 * (1 + horizonMinutes / 30);
  
  const likelihood = confidence >= 80 ? 'high' : confidence >= 70 ? 'moderate' : 'low';
  
  return {
    id: `pred_mom_${latest.id}_${Date.now()}`,
    deviceId: latest.deviceId,
    metricName: latest.name,
    forecastHorizon: horizonMinutes,
    currentValue: latest.value,
    predictedValue,
    confidenceInterval: {
      lower: Math.max(0, predictedValue - margin),
      upper: predictedValue + margin
    },
    confidence,
    likelihood,
    prediction: generatePredictionText(latest, predictedValue, horizonMinutes),
    assumptions: [
      'Current rate of change continues',
      acceleration > 0 ? 'Accelerating upward trend' : acceleration < 0 ? 'Decelerating trend' : 'Steady rate',
      `Velocity: ${velocity.toFixed(3)} ${latest.unit}/s`,
      `Based on recent ${recentWindow.length} measurements`
    ],
    uncertainty: `High uncertainty due to changing rate. Range: ${(predictedValue - margin).toFixed(1)} - ${(predictedValue + margin).toFixed(1)} ${latest.unit}`,
    generatedAt: Date.now(),
    model: 'momentum'
  };
}

/**
 * Generate predictions for multiple horizons
 */
export function generateMultiHorizonPredictions(
  historical: BaseMetric[],
  config: PredictionConfig = DEFAULT_CONFIG
): PredictiveInsight[] {
  if (!config.enabled) return [];
  
  const horizons = [30, 60, 120]; // 30min, 1hr, 2hr
  const predictions: PredictiveInsight[] = [];
  
  horizons.forEach(horizon => {
    if (horizon > config.maxHorizon) return;
    
    // Try linear first (simplest)
    const linear = predictLinear(historical, horizon, config);
    if (linear) {
      predictions.push(linear);
      return;
    }
    
    // Try momentum if linear fails
    const momentum = predictMomentum(historical, horizon, config);
    if (momentum) {
      predictions.push(momentum);
    }
  });
  
  return predictions;
}

/**
 * Check if prediction suggests threshold breach
 */
export function checkThresholdBreach(
  prediction: PredictiveInsight,
  threshold: { min: number; max: number }
): {
  willBreach: boolean;
  breachType: 'upper' | 'lower' | null;
  timeToBreachMinutes: number | null;
  warning: string | null;
} {
  const { predictedValue, confidenceInterval, forecastHorizon } = prediction;
  
  // Check upper threshold
  if (confidenceInterval.lower > threshold.max) {
    return {
      willBreach: true,
      breachType: 'upper',
      timeToBreachMinutes: forecastHorizon,
      warning: `Very likely to exceed upper limit (${threshold.max}) within ${forecastHorizon} minutes. Predicted: ${predictedValue.toFixed(1)}.`
    };
  }
  
  if (predictedValue > threshold.max) {
    return {
      willBreach: true,
      breachType: 'upper',
      timeToBreachMinutes: forecastHorizon,
      warning: `Likely to exceed upper limit (${threshold.max}) within ${forecastHorizon} minutes. Predicted range: ${confidenceInterval.lower.toFixed(1)} - ${confidenceInterval.upper.toFixed(1)}.`
    };
  }
  
  // Check lower threshold
  if (confidenceInterval.upper < threshold.min) {
    return {
      willBreach: true,
      breachType: 'lower',
      timeToBreachMinutes: forecastHorizon,
      warning: `Very likely to fall below lower limit (${threshold.min}) within ${forecastHorizon} minutes. Predicted: ${predictedValue.toFixed(1)}.`
    };
  }
  
  if (predictedValue < threshold.min) {
    return {
      willBreach: true,
      breachType: 'lower',
      timeToBreachMinutes: forecastHorizon,
      warning: `Likely to fall below lower limit (${threshold.min}) within ${forecastHorizon} minutes. Predicted range: ${confidenceInterval.lower.toFixed(1)} - ${confidenceInterval.upper.toFixed(1)}.`
    };
  }
  
  return {
    willBreach: false,
    breachType: null,
    timeToBreachMinutes: null,
    warning: null
  };
}

// Helper functions
function calculateLinearTrend(metrics: BaseMetric[]): { slope: number; intercept: number; rSquared: number } | null {
  const n = metrics.length;
  if (n < 3) return null;
  
  const x = metrics.map(m => m.timestamp);
  const y = metrics.map(m => m.value);
  
  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
  const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  
  const yMean = sumY / n;
  const ssTotal = y.reduce((sum, yi) => sum + Math.pow(yi - yMean, 2), 0);
  const ssResidual = y.reduce((sum, yi, i) => {
    const predicted = slope * x[i] + intercept;
    return sum + Math.pow(yi - predicted, 2);
  }, 0);
  const rSquared = ssTotal > 0 ? 1 - (ssResidual / ssTotal) : 0;
  
  return { slope, intercept, rSquared };
}

function calculateStandardError(metrics: BaseMetric[], trend: { slope: number; intercept: number }): number {
  const residuals = metrics.map(m => {
    const predicted = trend.slope * m.timestamp + trend.intercept;
    return m.value - predicted;
  });
  
  const sumSquaredResiduals = residuals.reduce((sum, r) => sum + r * r, 0);
  return Math.sqrt(sumSquaredResiduals / (metrics.length - 2));
}

function calculateVelocity(metrics: BaseMetric[]): number | null {
  if (metrics.length < 2) return null;
  
  const recent = metrics.slice(-5);
  const deltaValue = recent[recent.length - 1].value - recent[0].value;
  const deltaTime = (recent[recent.length - 1].timestamp - recent[0].timestamp) / 1000; // seconds
  
  return deltaTime > 0 ? deltaValue / deltaTime : null;
}

function calculateAcceleration(metrics: BaseMetric[]): number | null {
  if (metrics.length < 4) return null;
  
  const mid = Math.floor(metrics.length / 2);
  const firstHalf = metrics.slice(0, mid);
  const secondHalf = metrics.slice(mid);
  
  const v1 = calculateVelocity(firstHalf);
  const v2 = calculateVelocity(secondHalf);
  
  if (v1 === null || v2 === null) return null;
  
  const deltaV = v2 - v1;
  const deltaT = (secondHalf[0].timestamp - firstHalf[0].timestamp) / 1000;
  
  return deltaT > 0 ? deltaV / deltaT : null;
}

function calculateStdDev(values: number[]): number {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const squareDiffs = values.map(v => Math.pow(v - mean, 2));
  const avgSquareDiff = squareDiffs.reduce((a, b) => a + b, 0) / values.length;
  return Math.sqrt(avgSquareDiff);
}

function generatePredictionText(metric: BaseMetric, predicted: number, horizon: number): string {
  const change = predicted - metric.value;
  const direction = change > 0 ? 'increase' : 'decrease';
  const magnitude = Math.abs(change);
  const percent = Math.abs((change / metric.value) * 100);
  
  return `If current trend continues, ${metric.name} expected to ${direction} by ${magnitude.toFixed(1)} ${metric.unit} (${percent.toFixed(0)}%) within ${horizon} minutes.`;
}
