/**
 * AI Insights Admin Controls
 * Configure AI detection sensitivity and models
 */

import React, { useState } from 'react';
import { AnomalyConfig } from '../../services/aiInsights/anomalyDetection';
import { EarlyWarningConfig } from '../../services/aiInsights/earlyWarnings';
import { PredictionConfig } from '../../services/aiInsights/predictiveInsights';
import { useCurrentRole } from '../../utils/stakeholderRoles';

export const AIAdminControls: React.FC<{
  anomalyConfig: AnomalyConfig;
  warningConfig: EarlyWarningConfig;
  predictionConfig: PredictionConfig;
  onAnomalyConfigChange: (config: AnomalyConfig) => void;
  onWarningConfigChange: (config: EarlyWarningConfig) => void;
  onPredictionConfigChange: (config: PredictionConfig) => void;
}> = ({
  anomalyConfig,
  warningConfig,
  predictionConfig,
  onAnomalyConfigChange,
  onWarningConfigChange,
  onPredictionConfigChange
}) => {
  const role = useCurrentRole();
  
  // Only administrators can access
  if (role !== 'administrator') return null;
  
  return (
    <div className="ai-admin-controls">
      <div className="controls-header">
        <h2>AI Insights Configuration</h2>
        <p className="description">
          Configure AI detection models, sensitivity thresholds, and confidence levels.
          Changes apply immediately to all detection algorithms.
        </p>
      </div>
      
      {/* Master Enable/Disable */}
      <div className="control-section master-controls">
        <h3>Master Controls</h3>
        <div className="control-row">
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={anomalyConfig.enabled}
              onChange={(e) => onAnomalyConfigChange({ ...anomalyConfig, enabled: e.target.checked })}
            />
            <span>Enable Anomaly Detection</span>
          </label>
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={warningConfig.enabled}
              onChange={(e) => onWarningConfigChange({ ...warningConfig, enabled: e.target.checked })}
            />
            <span>Enable Early Warnings</span>
          </label>
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={predictionConfig.enabled}
              onChange={(e) => onPredictionConfigChange({ ...predictionConfig, enabled: e.target.checked })}
            />
            <span>Enable Predictive Insights</span>
          </label>
        </div>
      </div>
      
      {/* Anomaly Detection Settings */}
      <div className="control-section">
        <h3>Anomaly Detection</h3>
        
        <div className="control-group">
          <label>
            Minimum Confidence (%)
            <span className="help-text">Filter out low-confidence anomalies</span>
          </label>
          <input
            type="range"
            min="50"
            max="95"
            step="5"
            value={anomalyConfig.minConfidence}
            onChange={(e) => onAnomalyConfigChange({ ...anomalyConfig, minConfidence: parseInt(e.target.value) })}
          />
          <span className="value-display">{anomalyConfig.minConfidence}%</span>
        </div>
        
        <div className="control-group">
          <label>
            Watch Threshold (σ)
            <span className="help-text">Standard deviations for 'watch' level</span>
          </label>
          <input
            type="number"
            min="1.5"
            max="3"
            step="0.1"
            value={anomalyConfig.watchThreshold}
            onChange={(e) => onAnomalyConfigChange({ ...anomalyConfig, watchThreshold: parseFloat(e.target.value) })}
          />
        </div>
        
        <div className="control-group">
          <label>
            Significant Threshold (σ)
            <span className="help-text">Standard deviations for 'significant' level</span>
          </label>
          <input
            type="number"
            min="3"
            max="7"
            step="0.5"
            value={anomalyConfig.significantThreshold}
            onChange={(e) => onAnomalyConfigChange({ ...anomalyConfig, significantThreshold: parseFloat(e.target.value) })}
          />
        </div>
        
        <div className="detector-toggles">
          <h4>Detection Methods</h4>
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={anomalyConfig.enabledDetectors.historical}
              onChange={(e) => onAnomalyConfigChange({
                ...anomalyConfig,
                enabledDetectors: { ...anomalyConfig.enabledDetectors, historical: e.target.checked }
              })}
            />
            <span>Historical Baseline</span>
          </label>
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={anomalyConfig.enabledDetectors.peer}
              onChange={(e) => onAnomalyConfigChange({
                ...anomalyConfig,
                enabledDetectors: { ...anomalyConfig.enabledDetectors, peer: e.target.checked }
              })}
            />
            <span>Peer Comparison</span>
          </label>
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={anomalyConfig.enabledDetectors.temporal}
              onChange={(e) => onAnomalyConfigChange({
                ...anomalyConfig,
                enabledDetectors: { ...anomalyConfig.enabledDetectors, temporal: e.target.checked }
              })}
            />
            <span>Temporal Patterns</span>
          </label>
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={anomalyConfig.enabledDetectors.contextual}
              onChange={(e) => onAnomalyConfigChange({
                ...anomalyConfig,
                enabledDetectors: { ...anomalyConfig.enabledDetectors, contextual: e.target.checked }
              })}
            />
            <span>Contextual Correlation</span>
          </label>
        </div>
      </div>
      
      {/* Early Warning Settings */}
      <div className="control-section">
        <h3>Early Warnings</h3>
        
        <div className="control-group">
          <label>
            Trend Window (minutes)
            <span className="help-text">Time period for trend detection</span>
          </label>
          <input
            type="number"
            min="30"
            max="180"
            step="15"
            value={warningConfig.trendWindow}
            onChange={(e) => onWarningConfigChange({ ...warningConfig, trendWindow: parseInt(e.target.value) })}
          />
        </div>
        
        <div className="control-group">
          <label>
            Near-Threshold Margin (%)
            <span className="help-text">How close to threshold triggers warning</span>
          </label>
          <input
            type="range"
            min="0.05"
            max="0.25"
            step="0.05"
            value={warningConfig.nearThresholdMargin}
            onChange={(e) => onWarningConfigChange({ ...warningConfig, nearThresholdMargin: parseFloat(e.target.value) })}
          />
          <span className="value-display">{(warningConfig.nearThresholdMargin * 100).toFixed(0)}%</span>
        </div>
      </div>
      
      {/* Prediction Settings */}
      <div className="control-section">
        <h3>Predictive Insights</h3>
        
        <div className="control-group">
          <label>
            Maximum Forecast Horizon (minutes)
            <span className="help-text">Longer horizons = less accurate</span>
          </label>
          <input
            type="number"
            min="30"
            max="240"
            step="30"
            value={predictionConfig.maxHorizon}
            onChange={(e) => onPredictionConfigChange({ ...predictionConfig, maxHorizon: parseInt(e.target.value) })}
          />
        </div>
        
        <div className="control-group">
          <label>
            Minimum Confidence (%)
            <span className="help-text">Don't show predictions below this</span>
          </label>
          <input
            type="range"
            min="50"
            max="90"
            step="5"
            value={predictionConfig.minConfidence}
            onChange={(e) => onPredictionConfigChange({ ...predictionConfig, minConfidence: parseInt(e.target.value) })}
          />
          <span className="value-display">{predictionConfig.minConfidence}%</span>
        </div>
        
        <div className="detector-toggles">
          <h4>Prediction Models</h4>
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={predictionConfig.enabledModels.linear}
              onChange={(e) => onPredictionConfigChange({
                ...predictionConfig,
                enabledModels: { ...predictionConfig.enabledModels, linear: e.target.checked }
              })}
            />
            <span>Linear Extrapolation (Simple, Transparent)</span>
          </label>
          <label className="toggle-label">
            <input
              type="checkbox"
              checked={predictionConfig.enabledModels.momentum}
              onChange={(e) => onPredictionConfigChange({
                ...predictionConfig,
                enabledModels: { ...predictionConfig.enabledModels, momentum: e.target.checked }
              })}
            />
            <span>Momentum-Based (Accounts for Acceleration)</span>
          </label>
          <label className="toggle-label disabled">
            <input
              type="checkbox"
              checked={predictionConfig.enabledModels.seasonal}
              disabled
              onChange={(e) => onPredictionConfigChange({
                ...predictionConfig,
                enabledModels: { ...predictionConfig.enabledModels, seasonal: e.target.checked }
              })}
            />
            <span>Seasonal Patterns (Experimental - Disabled)</span>
          </label>
        </div>
      </div>
      
      {/* Role-Based Visibility */}
      <div className="control-section">
        <h3>Stakeholder Visibility</h3>
        <p className="section-note">
          AI insights automatically filtered by role permissions. Public views never see AI predictions or speculative data.
        </p>
        <div className="visibility-matrix">
          <table>
            <thead>
              <tr>
                <th>Insight Type</th>
                <th>Operator</th>
                <th>Administrator</th>
                <th>Decision Maker</th>
                <th>Public</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Anomalies</td>
                <td>✅</td>
                <td>✅</td>
                <td>✅</td>
                <td>❌</td>
              </tr>
              <tr>
                <td>Early Warnings</td>
                <td>✅</td>
                <td>✅</td>
                <td>✅ (High confidence only)</td>
                <td>❌</td>
              </tr>
              <tr>
                <td>Predictions</td>
                <td>✅</td>
                <td>✅</td>
                <td>⚠️ (Aggregate trends only)</td>
                <td>❌ Never</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      
      {/* Safety Guardrails */}
      <div className="control-section safety">
        <h3>⚠️ Safety Guardrails</h3>
        <div className="safety-rules">
          <div className="safety-rule">
            <span className="rule-icon">🚫</span>
            <p>AI insights never auto-trigger alerts without human-defined rules</p>
          </div>
          <div className="safety-rule">
            <span className="rule-icon">🔒</span>
            <p>Public views cannot access speculative or low-confidence predictions</p>
          </div>
          <div className="safety-rule">
            <span className="rule-icon">🏷️</span>
            <p>All AI outputs clearly labeled and differentiated from measured data</p>
          </div>
          <div className="safety-rule">
            <span className="rule-icon">📊</span>
            <p>Operators can always see raw data alongside AI interpretations</p>
          </div>
          <div className="safety-rule">
            <span className="rule-icon">💡</span>
            <p>Every insight includes explainability panel showing detection logic</p>
          </div>
        </div>
      </div>
    </div>
  );
};
