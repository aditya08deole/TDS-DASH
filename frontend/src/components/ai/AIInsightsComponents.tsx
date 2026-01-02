/**
 * AI Insights Integration Components
 * 
 * UI components for displaying AI-generated insights inline with existing views
 * 
 * Design Principles:
 * - Visually distinct from measured data (different styling/icons)
 * - Always labeled as AI-generated
 * - Explainability on-demand (click to see reasoning)
 * - Conservative visual language (avoid alarming colors)
 * - Respect stakeholder role permissions
 */

import React, { useState } from 'react';
import { AnomalyDetection } from '../../services/ai/anomalyDetection';
import { EarlyWarningSignal } from '../../services/ai/earlyWarningSystem';
import { PredictiveInsight } from '../../services/ai/predictiveInsights';
import { useCurrentRole, useHasCapability } from '../../utils/stakeholderRoles';
import { formatTimeAgo } from '../../utils/languageAdaptation';

/**
 * AI Insight Badge - Shows "AI Insight" label
 */
export const AIInsightBadge: React.FC<{
  type: 'anomaly' | 'warning' | 'prediction';
  confidence: number;
}> = ({ type, confidence }) => {
  const icons = {
    anomaly: '🔍',
    warning: '⚠️',
    prediction: '🔮'
  };
  
  return (
    <span className="ai-insight-badge" data-type={type}>
      {icons[type]} AI Insight ({confidence}% confidence)
    </span>
  );
};

/**
 * Anomaly Detection Card
 */
export const AnomalyCard: React.FC<{
  anomaly: AnomalyDetection;
  expanded?: boolean;
}> = ({ anomaly, expanded: initialExpanded = false }) => {
  const [expanded, setExpanded] = useState(initialExpanded);
  const role = useCurrentRole();
  const canSeeTechnical = useHasCapability('seeTechnicalDetails');
  
  return (
    <div className={`ai-insight-card anomaly-card severity-${anomaly.severity}`}>
      <div className="card-header" onClick={() => setExpanded(!expanded)}>
        <div className="header-left">
          <AIInsightBadge type="anomaly" confidence={anomaly.confidence} />
          <span className="severity-indicator" data-severity={anomaly.severity}>
            {anomaly.severity.toUpperCase()}
          </span>
        </div>
        <button className="expand-btn" aria-label={expanded ? 'Collapse' : 'Expand'}>
          {expanded ? '▼' : '▶'}
        </button>
      </div>
      
      <div className="card-body">
        <h4 className="anomaly-description">{anomaly.description}</h4>
        
        {canSeeTechnical && (
          <p className="technical-reason">{anomaly.technicalReason}</p>
        )}
        
        <div className="baseline-comparison">
          <div className="value-item">
            <span className="label">Current:</span>
            <span className="value current">{anomaly.baseline.actualValue.toFixed(2)}</span>
          </div>
          <div className="value-item">
            <span className="label">Expected:</span>
            <span className="value expected">{anomaly.baseline.expectedValue.toFixed(2)}</span>
          </div>
          <div className="value-item">
            <span className="label">Deviation:</span>
            <span className="value deviation">{anomaly.baseline.deviationPercent.toFixed(1)}%</span>
          </div>
        </div>
        
        {expanded && (
          <div className="expanded-content">
            <div className="evidence-section">
              <h5>Evidence</h5>
              {anomaly.evidence.map((ev, idx) => (
                <div key={idx} className="evidence-item">
                  <strong>{ev.type.replace(/_/g, ' ')}:</strong> {ev.details}
                </div>
              ))}
            </div>
            
            <div className="context-section">
              <p><strong>Comparison Context:</strong> {anomaly.baseline.comparisonContext}</p>
              <p><strong>Expected Range:</strong> {anomaly.baseline.expectedRange.min.toFixed(2)} - {anomaly.baseline.expectedRange.max.toFixed(2)}</p>
            </div>
            
            {anomaly.relatedDevices && anomaly.relatedDevices.length > 0 && (
              <div className="related-devices">
                <strong>Related Devices:</strong> {anomaly.relatedDevices.slice(0, 3).join(', ')}
                {anomaly.relatedDevices.length > 3 && ` +${anomaly.relatedDevices.length - 3} more`}
              </div>
            )}
            
            <div className="action-recommendation">
              <strong>Recommended Action:</strong> {anomaly.requiredAction}
            </div>
          </div>
        )}
        
        <div className="card-footer">
          <span className="detection-time">
            Detected {formatTimeAgo(anomaly.detectedAt)}
          </span>
          {anomaly.occurrenceCount > 1 && (
            <span className="occurrence-count">
              Seen {anomaly.occurrenceCount} times
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Early Warning Signal Card
 */
export const EarlyWarningCard: React.FC<{
  signal: EarlyWarningSignal;
  expanded?: boolean;
}> = ({ signal, expanded: initialExpanded = false }) => {
  const [expanded, setExpanded] = useState(initialExpanded);
  const canSeeTechnical = useHasCapability('seeTechnicalDetails');
  
  return (
    <div className={`ai-insight-card warning-card severity-${signal.severity}`}>
      <div className="card-header" onClick={() => setExpanded(!expanded)}>
        <div className="header-left">
          <AIInsightBadge type="warning" confidence={signal.confidence} />
          <span className="watch-indicator" data-severity={signal.severity}>
            {signal.severity === 'watch' && '👁️ WATCH'}
            {signal.severity === 'caution' && '⚠️ CAUTION'}
            {signal.severity === 'warning' && '🚨 WARNING'}
          </span>
        </div>
        <button className="expand-btn" aria-label={expanded ? 'Collapse' : 'Expand'}>
          {expanded ? '▼' : '▶'}
        </button>
      </div>
      
      <div className="card-body">
        <h4 className="signal-title">{signal.title}</h4>
        <p className="signal-description">{signal.description}</p>
        
        {signal.timeToImpact && (
          <div className="time-to-impact">
            <span className="impact-label">Estimated Time to Impact:</span>
            <span className="impact-time">
              {signal.timeToImpact.estimatedMinutes} minutes
            </span>
            <span className="impact-range">
              (±{signal.timeToImpact.confidenceRange.min}-{signal.timeToImpact.confidenceRange.max} min)
            </span>
          </div>
        )}
        
        {expanded && (
          <div className="expanded-content">
            {canSeeTechnical && (
              <div className="technical-details">
                <strong>Technical Details:</strong>
                <p>{signal.technicalDetails}</p>
              </div>
            )}
            
            {signal.timeToImpact && (
              <div className="assumptions-section">
                <h5>Assumptions</h5>
                <ul>
                  {signal.timeToImpact.assumptions.map((assumption, idx) => (
                    <li key={idx}>{assumption}</li>
                  ))}
                </ul>
              </div>
            )}
            
            {signal.evidence.trendData && (
              <div className="trend-preview">
                <h5>Recent Trend</h5>
                <MiniTrendChart data={signal.evidence.trendData} />
              </div>
            )}
            
            <div className="suggested-actions">
              <h5>Suggested Actions</h5>
              <ul>
                {signal.suggestedActions.map((action, idx) => (
                  <li key={idx}>{action}</li>
                ))}
              </ul>
            </div>
            
            {signal.deviceIds.length > 1 && (
              <div className="affected-devices">
                <strong>Affected Devices:</strong> {signal.deviceIds.length} devices
              </div>
            )}
          </div>
        )}
        
        <div className="card-footer">
          <span className="detection-time">
            Detected {formatTimeAgo(signal.detectedAt)}
          </span>
          {signal.expiresAt && (
            <span className="expiry-note">
              Signal expires in {Math.round((signal.expiresAt - Date.now()) / 60000)} min
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Predictive Insight Card
 */
export const PredictiveInsightCard: React.FC<{
  insight: PredictiveInsight;
  expanded?: boolean;
}> = ({ insight, expanded: initialExpanded = false }) => {
  const [expanded, setExpanded] = useState(initialExpanded);
  const canSeeTechnical = useHasCapability('seeTechnicalDetails');
  
  return (
    <div className={`ai-insight-card prediction-card confidence-${insight.uncertainty.confidence > 80 ? 'high' : insight.uncertainty.confidence > 65 ? 'medium' : 'low'}`}>
      <div className="card-header" onClick={() => setExpanded(!expanded)}>
        <div className="header-left">
          <AIInsightBadge type="prediction" confidence={insight.uncertainty.confidence} />
          <span className="prediction-type">
            {insight.type.replace(/_/g, ' ').toUpperCase()}
          </span>
        </div>
        <button className="expand-btn" aria-label={expanded ? 'Collapse' : 'Expand'}>
          {expanded ? '▼' : '▶'}
        </button>
      </div>
      
      <div className="card-body">
        <h4 className="prediction-description">{insight.prediction.description}</h4>
        
        {/* CRITICAL: Conditional framing prominently displayed */}
        <div className="conditionals-banner">
          <strong>⚠️ Conditional Forecast:</strong>
          <ul>
            {insight.conditionals.slice(0, 2).map((cond, idx) => (
              <li key={idx}>{cond}</li>
            ))}
          </ul>
        </div>
        
        {insight.prediction.forecastedValue !== undefined && (
          <div className="forecast-values">
            <div className="value-item">
              <span className="label">Forecast ({insight.horizonMinutes} min):</span>
              <span className="value forecast">
                {insight.prediction.forecastedValue.toFixed(2)} {insight.prediction.unit}
              </span>
            </div>
            {insight.prediction.forecastedRange && (
              <div className="value-item">
                <span className="label">Confidence Range:</span>
                <span className="value range">
                  {insight.prediction.forecastedRange.min.toFixed(2)} - {insight.prediction.forecastedRange.max.toFixed(2)} {insight.prediction.unit}
                </span>
              </div>
            )}
          </div>
        )}
        
        {insight.prediction.thresholdValue !== undefined && (
          <div className="threshold-prediction">
            <div className="value-item">
              <span className="label">Threshold:</span>
              <span className="value threshold">{insight.prediction.thresholdValue} {insight.prediction.unit}</span>
            </div>
            {insight.prediction.exceedanceProbability !== undefined && (
              <div className="value-item">
                <span className="label">Exceedance Probability:</span>
                <span className="value probability">{insight.prediction.exceedanceProbability}%</span>
              </div>
            )}
            {insight.prediction.estimatedTimeToThreshold !== undefined && (
              <div className="value-item">
                <span className="label">Est. Time to Threshold:</span>
                <span className="value time">{insight.prediction.estimatedTimeToThreshold} minutes</span>
              </div>
            )}
          </div>
        )}
        
        {expanded && (
          <div className="expanded-content">
            {canSeeTechnical && (
              <div className="technical-summary">
                <strong>Technical Summary:</strong>
                <p>{insight.prediction.technicalSummary}</p>
              </div>
            )}
            
            <div className="uncertainty-section">
              <h5>Uncertainty & Limitations</h5>
              <p><strong>Confidence:</strong> {insight.uncertainty.confidence}% 
                 (±{insight.uncertainty.errorMargin.toFixed(2)} {insight.prediction.unit})</p>
              <p><strong>Data Quality:</strong> {insight.uncertainty.dataQuality}</p>
              
              <div className="assumptions">
                <strong>Assumptions:</strong>
                <ul>
                  {insight.uncertainty.assumptions.map((assumption, idx) => (
                    <li key={idx}>{assumption}</li>
                  ))}
                </ul>
              </div>
              
              <div className="limitations">
                <strong>Limitations:</strong>
                <ul>
                  {insight.uncertainty.limitations.map((limitation, idx) => (
                    <li key={idx}>{limitation}</li>
                  ))}
                </ul>
              </div>
            </div>
            
            <div className="model-info">
              <h5>Model Information</h5>
              <p><strong>Method:</strong> {insight.model.method.replace(/_/g, ' ')}</p>
              <p><strong>Input:</strong> {insight.model.inputDataPoints} points from {insight.model.inputTimeSpan}</p>
              {insight.model.trainingR2 !== undefined && (
                <p><strong>Model Fit (R²):</strong> {insight.model.trainingR2.toFixed(3)}</p>
              )}
            </div>
            
            {insight.recommendation && (
              <div className="recommendation">
                <h5>Recommendation</h5>
                <p className={`priority-${insight.recommendation.priority}`}>
                  <strong>{insight.recommendation.priority.toUpperCase()}:</strong> {insight.recommendation.action}
                </p>
                <p className="reasoning">{insight.recommendation.reasoning}</p>
              </div>
            )}
          </div>
        )}
        
        <div className="card-footer">
          <span className="generation-time">
            Generated {formatTimeAgo(insight.generatedAt)}
          </span>
          <span className="expiry-note">
            Expires in {Math.round((insight.expiresAt - Date.now()) / 60000)} min
          </span>
        </div>
      </div>
    </div>
  );
};

/**
 * Mini Trend Chart (simple sparkline)
 */
const MiniTrendChart: React.FC<{
  data: Array<{ timestamp: number; value: number }>;
}> = ({ data }) => {
  if (data.length === 0) return null;
  
  const values = data.map(d => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  
  // Normalize to 0-40 (height of sparkline)
  const points = values.map((v, i) => {
    const x = (i / (values.length - 1)) * 100;
    const y = 40 - ((v - min) / range * 40);
    return `${x},${y}`;
  }).join(' ');
  
  return (
    <svg className="mini-trend-chart" viewBox="0 0 100 40" preserveAspectRatio="none">
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  );
};

/**
 * AI Insights Summary Panel
 * Shows count of active insights by type
 */
export const AIInsightsSummary: React.FC<{
  anomalies: AnomalyDetection[];
  warnings: EarlyWarningSignal[];
  predictions: PredictiveInsight[];
}> = ({ anomalies, warnings, predictions }) => {
  const role = useCurrentRole();
  
  // Filter by severity for summary
  const criticalAnomalies = anomalies.filter(a => a.severity === 'high').length;
  const activeWarnings = warnings.filter(w => w.severity === 'warning' || w.severity === 'caution').length;
  const highConfidencePredictions = predictions.filter(p => p.uncertainty.confidence > 80).length;
  
  if (anomalies.length === 0 && warnings.length === 0 && predictions.length === 0) {
    return (
      <div className="ai-insights-summary empty">
        <p>✨ No AI insights detected - all systems behaving as expected</p>
      </div>
    );
  }
  
  return (
    <div className="ai-insights-summary">
      <h3>🤖 AI Insights</h3>
      
      <div className="summary-grid">
        {anomalies.length > 0 && (
          <div className="summary-item anomalies">
            <span className="count">{anomalies.length}</span>
            <span className="label">Anomalies</span>
            {criticalAnomalies > 0 && (
              <span className="critical-note">{criticalAnomalies} critical</span>
            )}
          </div>
        )}
        
        {warnings.length > 0 && (
          <div className="summary-item warnings">
            <span className="count">{warnings.length}</span>
            <span className="label">Early Warnings</span>
            {activeWarnings > 0 && (
              <span className="active-note">{activeWarnings} active</span>
            )}
          </div>
        )}
        
        {predictions.length > 0 && (
          <div className="summary-item predictions">
            <span className="count">{predictions.length}</span>
            <span className="label">Predictions</span>
            {highConfidencePredictions > 0 && (
              <span className="confidence-note">{highConfidencePredictions} high confidence</span>
            )}
          </div>
        )}
      </div>
      
      <p className="ai-disclaimer">
        <small>
          💡 AI insights are assistive suggestions based on pattern analysis. 
          Always verify with operational context before taking action.
        </small>
      </p>
    </div>
  );
};

/**
 * AI Insights Panel - Full list of insights
 */
export const AIInsightsPanel: React.FC<{
  anomalies: AnomalyDetection[];
  warnings: EarlyWarningSignal[];
  predictions: PredictiveInsight[];
  defaultExpanded?: boolean;
}> = ({ anomalies, warnings, predictions, defaultExpanded = false }) => {
  const [filter, setFilter] = useState<'all' | 'anomalies' | 'warnings' | 'predictions'>('all');
  
  const filteredAnomalies = filter === 'all' || filter === 'anomalies' ? anomalies : [];
  const filteredWarnings = filter === 'all' || filter === 'warnings' ? warnings : [];
  const filteredPredictions = filter === 'all' || filter === 'predictions' ? predictions : [];
  
  return (
    <div className="ai-insights-panel">
      <div className="panel-header">
        <h3>AI-Assisted Insights</h3>
        
        <div className="filter-buttons">
          <button 
            className={filter === 'all' ? 'active' : ''}
            onClick={() => setFilter('all')}
          >
            All ({anomalies.length + warnings.length + predictions.length})
          </button>
          <button 
            className={filter === 'anomalies' ? 'active' : ''}
            onClick={() => setFilter('anomalies')}
          >
            Anomalies ({anomalies.length})
          </button>
          <button 
            className={filter === 'warnings' ? 'active' : ''}
            onClick={() => setFilter('warnings')}
          >
            Warnings ({warnings.length})
          </button>
          <button 
            className={filter === 'predictions' ? 'active' : ''}
            onClick={() => setFilter('predictions')}
          >
            Predictions ({predictions.length})
          </button>
        </div>
      </div>
      
      <div className="panel-content">
        {filteredWarnings.length > 0 && (
          <div className="insights-section">
            <h4>⚠️ Early Warning Signals</h4>
            {filteredWarnings.map(warning => (
              <EarlyWarningCard 
                key={warning.id} 
                signal={warning} 
                expanded={defaultExpanded}
              />
            ))}
          </div>
        )}
        
        {filteredAnomalies.length > 0 && (
          <div className="insights-section">
            <h4>🔍 Anomaly Detections</h4>
            {filteredAnomalies.map(anomaly => (
              <AnomalyCard 
                key={anomaly.id} 
                anomaly={anomaly} 
                expanded={defaultExpanded}
              />
            ))}
          </div>
        )}
        
        {filteredPredictions.length > 0 && (
          <div className="insights-section">
            <h4>🔮 Predictive Insights</h4>
            {filteredPredictions.map(prediction => (
              <PredictiveInsightCard 
                key={prediction.id} 
                insight={prediction} 
                expanded={defaultExpanded}
              />
            ))}
          </div>
        )}
        
        {filteredAnomalies.length === 0 && 
         filteredWarnings.length === 0 && 
         filteredPredictions.length === 0 && (
          <div className="no-insights">
            <p>No {filter !== 'all' ? filter : 'insights'} detected</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default {
  AIInsightBadge,
  AnomalyCard,
  EarlyWarningCard,
  PredictiveInsightCard,
  AIInsightsSummary,
  AIInsightsPanel
};
