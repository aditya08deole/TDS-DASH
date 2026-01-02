/**
 * Predictive Insights Engine
 * 
 * Conservative short-horizon forecasting with explicit uncertainty
 * 
 * Design Principles:
 * - SHORT horizons only (max 2-4 hours, no long-term speculation)
 * - EXPLICIT assumptions and uncertainty disclosure
 * - CONDITIONAL predictions ("if trend continues", "assuming no intervention")
 * - NO deterministic futures presented as fact
 * - Clear confidence bands and error margins
 * 
 * Forbidden:
 * - Long-term predictions (>6 hours)
 * - Certainty claims about future
 * - Predictions without uncertainty quantification
 * - Automated actions based on predictions
 */

import { BaseMetric } from '../../utils/dataAggregation';

/**
 * Predictive Insight
 */
export interface PredictiveInsight {
  id: string;
  deviceId: string;
  metricName: string;
  generatedAt: number;
  
  // Prediction type
  type: 'threshold_exceedance' | 'value_forecast' | 'pattern_continuation';
  
  // Time horizon (minutes)
  horizonMinutes: number;
  
  // Predicted scenario
  prediction: {
    description: string;
    technicalSummary: string;
    
    // Forecasted values
    forecastedValue?: number;
    forecastedRange?: { min: number; max: number };
    unit?: string;
    
    // Threshold context
    thresholdValue?: number;
    exceedanceProbability?: number; // 0-100
    estimatedTimeToThreshold?: number; // minutes
  };
  
  // Uncertainty quantification
  uncertainty: {
    confidence: number; // 0-100
    errorMargin: number; // +/- value
    assumptions: string[];
    limitations: string[];
    dataQuality: 'high' | 'medium' | 'low';
  };
  
  // Model information for explainability
  model: {
    method: 'linear_extrapolation' | 'moving_average' | 'exponential_smoothing' | 'ensemble';
    inputDataPoints: number;
    inputTimeSpan: string; // "last 2 hours"
    trainingR2?: number;
  };
  
  // Actionability
  recommendation?: {
    action: string;
    priority: 'monitor' | 'prepare' | 'act';
    reasoning: string;
  };
  
  // Conditional framing
  conditionals: string[]; // "If current trend continues", "Assuming no operational changes"
  
  expiresAt: number; // Predictions expire quickly
}

/**
 * Prediction Configuration
 */
export interface PredictionConfig {
  enabled: boolean;
  
  // Time horizon limits
  maxHorizonMinutes: number; // Default: 120 (2 hours)
  minHorizonMinutes: number; // Default: 15
  
  // Quality thresholds
  minConfidence: number;      // Default: 65
  minDataPoints: number;      // Default: 10
  minR2ForPrediction: number; // Default: 0.6
  
  // Uncertainty handling
  includeConfidenceBands: boolean; // Default: true
  confidenceBandSigma: number;     // Default: 2.0 (95% confidence)
  
  // Prediction types to enable
  enabledTypes: {
    thresholdExceedance: boolean;
    valueForecast: boolean;
    patternContinuation: boolean;
  };
  
  // Conservative defaults
  assumeWorstCase: boolean; // Default: true (for threshold predictions)
  requireStablePattern: boolean; // Default: true (avoid chaotic data)
  
  // Prediction lifetime
  predictionLifetimeMinutes: number; // Default: 30 (predictions expire quickly)
}

/**
 * Default configuration - VERY conservative
 */
export const DEFAULT_PREDICTION_CONFIG: PredictionConfig = {
  enabled: true,
  
  maxHorizonMinutes: 120, // 2 hours maximum
  minHorizonMinutes: 15,
  
  minConfidence: 65,
  minDataPoints: 10,
  minR2ForPrediction: 0.6,
  
  includeConfidenceBands: true,
  confidenceBandSigma: 2.0,
  
  enabledTypes: {
    thresholdExceedance: true,  // Most useful
    valueForecast: true,
    patternContinuation: false  // Disabled by default (speculative)
  },
  
  assumeWorstCase: true,
  requireStablePattern: true,
  predictionLifetimeMinutes: 30
};

/**
 * Operational threshold (same as early warning)
 */
interface OperationalThreshold {
  metricName: string;
  deviceType?: string;
  minValue?: number;
  maxValue?: number;
  unit: string;
}

/**
 * Predictive Insights Engine
 */
export class PredictiveInsightsEngine {
  private config: PredictionConfig;
  private thresholds: Map<string, OperationalThreshold>;
  private activePredictions: Map<string, PredictiveInsight>;
  
  constructor(
    config: PredictionConfig = DEFAULT_PREDICTION_CONFIG,
    thresholds: OperationalThreshold[] = []
  ) {
    this.config = config;
    this.thresholds = new Map(thresholds.map(t => [this.getThresholdKey(t), t]));
    this.activePredictions = new Map();
  }
  
  /**
   * Generate predictive insights
   */
  async generateInsights(
    deviceId: string,
    metricName: string,
    deviceType: string | undefined,
    historicalData: BaseMetric[]
  ): Promise<PredictiveInsight[]> {
    if (!this.config.enabled) {
      return [];
    }
    
    // Filter data for this device/metric
    const relevantData = historicalData
      .filter(m => m.deviceId === deviceId && m.name === metricName)
      .sort((a, b) => a.timestamp - b.timestamp);
    
    if (relevantData.length < this.config.minDataPoints) {
      return [];
    }
    
    const insights: PredictiveInsight[] = [];
    
    // Get threshold if exists
    const threshold = this.getThreshold(metricName, deviceType);
    
    // 1. Threshold Exceedance Prediction (most useful)
    if (this.config.enabledTypes.thresholdExceedance && threshold) {
      const thresholdInsight = await this.predictThresholdExceedance(
        deviceId,
        metricName,
        relevantData,
        threshold
      );
      if (thresholdInsight) {
        insights.push(thresholdInsight);
      }
    }
    
    // 2. Value Forecast
    if (this.config.enabledTypes.valueForecast) {
      const forecastInsight = await this.predictFutureValue(
        deviceId,
        metricName,
        relevantData
      );
      if (forecastInsight) {
        insights.push(forecastInsight);
      }
    }
    
    // Clean up expired predictions
    this.cleanupExpiredPredictions();
    
    return insights;
  }
  
  /**
   * Predict when threshold will be exceeded
   */
  private async predictThresholdExceedance(
    deviceId: string,
    metricName: string,
    data: BaseMetric[],
    threshold: OperationalThreshold
  ): Promise<PredictiveInsight | null> {
    // Need recent data for prediction
    const now = Date.now();
    const recent = data.filter(m => now - m.timestamp < 3600000); // Last hour
    
    if (recent.length < this.config.minDataPoints) {
      return null;
    }
    
    // Check pattern stability if required
    if (this.config.requireStablePattern) {
      const stability = this.assessPatternStability(recent.map(m => m.value));
      if (stability < 0.5) { // Too chaotic
        return null;
      }
    }
    
    // Compute trend
    const values = recent.map(m => m.value);
    const trend = this.computeLinearTrend(values);
    
    if (trend.rSquared < this.config.minR2ForPrediction) {
      return null; // Trend not significant enough
    }
    
    const currentValue = values[values.length - 1];
    const currentTime = recent[recent.length - 1].timestamp;
    
    // Determine which threshold is relevant
    let thresholdValue: number | null = null;
    let thresholdType: 'min' | 'max' | null = null;
    
    if (threshold.maxValue !== undefined && trend.slope > 0) {
      thresholdValue = threshold.maxValue;
      thresholdType = 'max';
    } else if (threshold.minValue !== undefined && trend.slope < 0) {
      thresholdValue = threshold.minValue;
      thresholdType = 'min';
    }
    
    if (!thresholdValue) {
      return null; // No relevant threshold
    }
    
    // Estimate time to threshold
    const delta = thresholdValue - currentValue;
    const timeToThresholdMinutes = this.estimateTimeToValue(
      currentValue,
      thresholdValue,
      trend.slope,
      recent
    );
    
    if (!timeToThresholdMinutes) {
      return null;
    }
    
    // Check if within prediction horizon
    if (timeToThresholdMinutes < this.config.minHorizonMinutes ||
        timeToThresholdMinutes > this.config.maxHorizonMinutes) {
      return null;
    }
    
    // Compute uncertainty
    const stdDev = this.computeStdDev(values);
    const errorMargin = this.config.confidenceBandSigma * stdDev;
    
    // Adjust time estimates for uncertainty
    const worstCaseTime = this.config.assumeWorstCase ?
      this.estimateTimeToValue(currentValue, thresholdValue - errorMargin, trend.slope, recent) :
      timeToThresholdMinutes;
    
    // Compute confidence
    const confidence = Math.min(95, Math.round(
      trend.rSquared * 100 * 0.8 * (recent.length / this.config.minDataPoints)
    ));
    
    if (confidence < this.config.minConfidence) {
      return null;
    }
    
    // Compute exceedance probability
    const probabilityOfExceedance = this.computeExceedanceProbability(
      currentValue,
      thresholdValue,
      trend.slope,
      stdDev,
      timeToThresholdMinutes
    );
    
    // Data quality assessment
    const dataQuality = this.assessDataQuality(recent);
    
    const insight: PredictiveInsight = {
      id: `pred_threshold_${Date.now()}_${deviceId}`,
      deviceId,
      metricName,
      generatedAt: Date.now(),
      
      type: 'threshold_exceedance',
      horizonMinutes: Math.round(worstCaseTime || timeToThresholdMinutes),
      
      prediction: {
        description: `Likely to ${thresholdType === 'max' ? 'exceed maximum' : 'fall below minimum'} ${metricName} threshold within ${Math.round(timeToThresholdMinutes)} minutes if current trend continues`,
        technicalSummary: `Linear trend (slope=${trend.slope.toFixed(4)}, R²=${trend.rSquared.toFixed(2)}) projects ${thresholdType} threshold exceedance in ${Math.round(timeToThresholdMinutes)} minutes (±${Math.round(errorMargin)} ${threshold.unit} uncertainty)`,
        
        thresholdValue,
        exceedanceProbability: Math.round(probabilityOfExceedance),
        estimatedTimeToThreshold: Math.round(timeToThresholdMinutes),
        
        forecastedValue: currentValue + (trend.slope * timeToThresholdMinutes),
        forecastedRange: {
          min: currentValue + (trend.slope * timeToThresholdMinutes) - errorMargin,
          max: currentValue + (trend.slope * timeToThresholdMinutes) + errorMargin
        },
        unit: threshold.unit
      },
      
      uncertainty: {
        confidence,
        errorMargin,
        assumptions: [
          'Current trend continues at linear rate',
          'No operational intervention',
          'No external disturbances',
          `Based on ${recent.length} measurements from last hour`
        ],
        limitations: [
          'Cannot predict sudden changes or interventions',
          'Accuracy decreases with time horizon',
          'Environmental factors not modeled',
          'Linear model may not capture complex dynamics'
        ],
        dataQuality
      },
      
      model: {
        method: 'linear_extrapolation',
        inputDataPoints: recent.length,
        inputTimeSpan: 'last 1 hour',
        trainingR2: trend.rSquared
      },
      
      recommendation: {
        action: timeToThresholdMinutes < 30 ?
          `Monitor closely and prepare for ${thresholdType} threshold exceedance` :
          `Continue monitoring - threshold approach expected within ${Math.round(timeToThresholdMinutes)} minutes`,
        priority: timeToThresholdMinutes < 30 ? 'act' :
                  timeToThresholdMinutes < 60 ? 'prepare' : 'monitor',
        reasoning: `Trend analysis indicates ${probabilityOfExceedance.toFixed(0)}% probability of threshold exceedance`
      },
      
      conditionals: [
        'If current trend continues',
        'Assuming no operational changes',
        'Based on recent historical pattern',
        'Subject to measurement uncertainty'
      ],
      
      expiresAt: Date.now() + (this.config.predictionLifetimeMinutes * 60000)
    };
    
    return insight;
  }
  
  /**
   * Predict future value
   */
  private async predictFutureValue(
    deviceId: string,
    metricName: string,
    data: BaseMetric[]
  ): Promise<PredictiveInsight | null> {
    const now = Date.now();
    const recent = data.filter(m => now - m.timestamp < 3600000);
    
    if (recent.length < this.config.minDataPoints) {
      return null;
    }
    
    // Check stability
    if (this.config.requireStablePattern) {
      const stability = this.assessPatternStability(recent.map(m => m.value));
      if (stability < 0.5) return null;
    }
    
    const values = recent.map(m => m.value);
    const trend = this.computeLinearTrend(values);
    
    if (trend.rSquared < this.config.minR2ForPrediction) {
      return null;
    }
    
    // Forecast 30 minutes ahead
    const horizonMinutes = 30;
    const currentValue = values[values.length - 1];
    const forecastedValue = currentValue + (trend.slope * horizonMinutes);
    
    // Uncertainty
    const stdDev = this.computeStdDev(values);
    const errorMargin = this.config.confidenceBandSigma * stdDev;
    
    const confidence = Math.min(90, Math.round(
      trend.rSquared * 100 * 0.75 * (recent.length / this.config.minDataPoints)
    ));
    
    if (confidence < this.config.minConfidence) {
      return null;
    }
    
    const dataQuality = this.assessDataQuality(recent);
    
    const insight: PredictiveInsight = {
      id: `pred_value_${Date.now()}_${deviceId}`,
      deviceId,
      metricName,
      generatedAt: Date.now(),
      
      type: 'value_forecast',
      horizonMinutes,
      
      prediction: {
        description: `${metricName} forecasted to be ${forecastedValue.toFixed(2)} in ${horizonMinutes} minutes`,
        technicalSummary: `Linear extrapolation from ${recent.length} recent points (R²=${trend.rSquared.toFixed(2)})`,
        
        forecastedValue,
        forecastedRange: {
          min: forecastedValue - errorMargin,
          max: forecastedValue + errorMargin
        },
        unit: recent[0].unit
      },
      
      uncertainty: {
        confidence,
        errorMargin,
        assumptions: [
          'Linear trend continues',
          'No process changes',
          `Based on ${recent.length} measurements`
        ],
        limitations: [
          'Short-term forecast only',
          'Cannot predict interventions',
          'Linear approximation'
        ],
        dataQuality
      },
      
      model: {
        method: 'linear_extrapolation',
        inputDataPoints: recent.length,
        inputTimeSpan: 'last 1 hour',
        trainingR2: trend.rSquared
      },
      
      conditionals: [
        'If current trend continues',
        'Assuming stable conditions',
        'No operational changes'
      ],
      
      expiresAt: Date.now() + (this.config.predictionLifetimeMinutes * 60000)
    };
    
    return insight;
  }
  
  /**
   * Assess pattern stability (0-1, higher = more stable/predictable)
   */
  private assessPatternStability(values: number[]): number {
    if (values.length < 4) return 0;
    
    // Compute autocorrelation at lag 1
    const mean = this.computeMean(values);
    let numerator = 0;
    let denominator = 0;
    
    for (let i = 0; i < values.length - 1; i++) {
      numerator += (values[i] - mean) * (values[i + 1] - mean);
      denominator += Math.pow(values[i] - mean, 2);
    }
    
    const autocorr = denominator > 0 ? Math.abs(numerator / denominator) : 0;
    
    // Compute trend strength
    const trend = this.computeLinearTrend(values);
    
    // Combine: high autocorrelation + strong trend = stable pattern
    return (autocorr * 0.4) + (trend.rSquared * 0.6);
  }
  
  /**
   * Assess data quality
   */
  private assessDataQuality(data: BaseMetric[]): 'high' | 'medium' | 'low' {
    // Check sample size
    if (data.length < 6) return 'low';
    if (data.length < 12) return 'medium';
    
    // Check recency and gaps
    const now = Date.now();
    const timestamps = data.map(m => m.timestamp).sort((a, b) => a - b);
    const gaps = [];
    
    for (let i = 1; i < timestamps.length; i++) {
      gaps.push(timestamps[i] - timestamps[i-1]);
    }
    
    const avgGap = this.computeMean(gaps);
    const maxGap = Math.max(...gaps);
    
    // Large gaps reduce quality
    if (maxGap > avgGap * 3) return 'medium';
    
    // Check confidence scores if available
    const avgConfidence = data[0].confidenceScore !== undefined ?
      this.computeMean(data.map(m => m.confidenceScore || 100)) : 100;
    
    if (avgConfidence < 80) return 'medium';
    if (avgConfidence < 90) return 'high';
    
    return 'high';
  }
  
  /**
   * Compute exceedance probability using normal distribution
   */
  private computeExceedanceProbability(
    currentValue: number,
    threshold: number,
    slope: number,
    stdDev: number,
    timeMinutes: number
  ): number {
    const projectedValue = currentValue + (slope * timeMinutes);
    const distance = threshold - projectedValue;
    
    if (stdDev === 0) {
      return distance > 0 ? 100 : 0;
    }
    
    // Z-score
    const z = -distance / stdDev;
    
    // Approximate cumulative normal distribution
    const probability = this.normalCDF(z) * 100;
    
    return Math.max(0, Math.min(100, probability));
  }
  
  /**
   * Normal CDF approximation
   */
  private normalCDF(x: number): number {
    const t = 1 / (1 + 0.2316419 * Math.abs(x));
    const d = 0.3989423 * Math.exp(-x * x / 2);
    const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - p : p;
  }
  
  /**
   * Estimate time to reach value
   */
  private estimateTimeToValue(
    currentValue: number,
    targetValue: number,
    slope: number,
    data: BaseMetric[]
  ): number | null {
    if (slope === 0) return null;
    
    const delta = targetValue - currentValue;
    const minutes = delta / slope;
    
    if (minutes <= 0) return null;
    
    return minutes;
  }
  
  /**
   * Utilities
   */
  
  private computeLinearTrend(values: number[]): { slope: number; intercept: number; rSquared: number } {
    const n = values.length;
    const indices = Array.from({ length: n }, (_, i) => i);
    
    const sumX = indices.reduce((a, b) => a + b, 0);
    const sumY = values.reduce((a, b) => a + b, 0);
    const sumXY = indices.reduce((sum, x, i) => sum + x * values[i], 0);
    const sumX2 = indices.reduce((sum, x) => sum + x * x, 0);
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    // R²
    const yMean = sumY / n;
    const ssTot = values.reduce((sum, y) => sum + Math.pow(y - yMean, 2), 0);
    const ssRes = values.reduce((sum, y, i) => {
      const yPred = slope * i + intercept;
      return sum + Math.pow(y - yPred, 2);
    }, 0);
    const rSquared = 1 - (ssRes / ssTot);
    
    return { slope, intercept, rSquared: Math.max(0, rSquared) };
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
  
  private getThreshold(metricName: string, deviceType?: string): OperationalThreshold | null {
    if (deviceType) {
      const specific = this.thresholds.get(`${metricName}::${deviceType}`);
      if (specific) return specific;
    }
    return this.thresholds.get(`${metricName}::`) || null;
  }
  
  private getThresholdKey(threshold: OperationalThreshold): string {
    return `${threshold.metricName}::${threshold.deviceType || ''}`;
  }
  
  private cleanupExpiredPredictions() {
    const now = Date.now();
    for (const [key, prediction] of this.activePredictions.entries()) {
      if (prediction.expiresAt < now) {
        this.activePredictions.delete(key);
      }
    }
  }
  
  /**
   * Register threshold
   */
  registerThreshold(threshold: OperationalThreshold) {
    const key = this.getThresholdKey(threshold);
    this.thresholds.set(key, threshold);
  }
  
  /**
   * Update configuration
   */
  updateConfig(config: Partial<PredictionConfig>) {
    this.config = { ...this.config, ...config };
    console.log('[PredictiveInsights] Configuration updated', this.config);
  }
}
