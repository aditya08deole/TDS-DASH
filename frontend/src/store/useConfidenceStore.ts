/**
 * Confidence-Aware Sensor Store
 * 
 * Extends sensor data with confidence assessments, anomaly detection,
 * and reliability tracking for every data point.
 */

import { create } from 'zustand';
import { 
  DataConfidenceAssessment, 
  SensorReliabilityProfile,
  DetectedAnomaly,
  SensorHealthStatus 
} from '../types/dataConfidence';
import { 
  assessDataConfidence, 
  detectAnomalies,
  calculateSensorHealth,
  getIncidentConfidenceLabel 
} from '../utils/dataConfidence';

interface SensorWithConfidence {
  id: string;
  name: string;
  deviceId: string;
  sensorType: string;
  currentValue: number | null;
  unit: string;
  lastUpdate: Date | null;
  
  // Confidence data
  confidence: DataConfidenceAssessment;
  reliabilityProfile: SensorReliabilityProfile;
  
  // Historical for anomaly detection
  recentValues: Array<{ value: number; timestamp: Date }>;
  
  // Incident integration
  incidentConfidence: {
    label: string;
    shouldEscalate: boolean;
    advisoryNote?: string;
  };
}

interface ConfidenceStore {
  // Sensor data with confidence
  sensorsWithConfidence: Map<string, SensorWithConfidence>;
  
  // Global reliability summary
  overallSystemHealth: 'healthy' | 'degraded' | 'critical';
  lowConfidenceSensorCount: number;
  offlineSensorCount: number;
  activeAnomalies: DetectedAnomaly[];
  
  // Actions
  updateSensorData: (
    sensorId: string,
    value: number | null,
    timestamp: Date
  ) => void;
  
  getSensorConfidence: (sensorId: string) => DataConfidenceAssessment | null;
  
  getIncidentConfidenceForSensor: (sensorId: string) => {
    label: string;
    shouldEscalate: boolean;
    advisoryNote?: string;
  };
  
  recalculateAllConfidence: () => void;
  
  getSystemHealthSummary: () => {
    health: 'healthy' | 'degraded' | 'critical';
    lowConfidenceCount: number;
    offlineCount: number;
    anomalyCount: number;
    details: string;
  };
}

export const useConfidenceStore = create<ConfidenceStore>((set, get) => ({
  sensorsWithConfidence: new Map(),
  overallSystemHealth: 'healthy',
  lowConfidenceSensorCount: 0,
  offlineSensorCount: 0,
  activeAnomalies: [],
  
  updateSensorData: (sensorId, value, timestamp) => {
    set(state => {
      const sensors = new Map(state.sensorsWithConfidence);
      const existing = sensors.get(sensorId);
      
      // Update recent values history (keep last 50)
      const recentValues = existing?.recentValues ?? [];
      if (value !== null) {
        recentValues.unshift({ value, timestamp });
        if (recentValues.length > 50) recentValues.pop();
      }
      
      // Calculate reliability profile
      const profile: SensorReliabilityProfile = existing?.reliabilityProfile ?? {
        deviceId: sensorId,
        sensorType: 'unknown',
        healthStatus: 'healthy',
        overallReliability: 100,
        uptimePercent: 100,
        avgLatencyMs: 0,
        disconnectCount24h: 0,
        anomalyCount24h: 0,
        lastKnownGood: {
          value: value ?? 0,
          timestamp: timestamp,
          confidence: 100
        },
        recentAnomalies: [],
        historicalPattern: 'stable'
      };
      
      // Update last known good if value is valid
      if (value !== null) {
        profile.lastKnownGood = {
          value,
          timestamp,
          confidence: 100
        };
      }
      
      // Assess confidence
      const confidence = assessDataConfidence(
        value,
        timestamp,
        recentValues,
        profile
      );
      
      // Update anomaly tracking
      if (confidence.anomalies.length > 0) {
        profile.anomalyCount24h++;
        profile.recentAnomalies = [
          ...confidence.anomalies,
          ...profile.recentAnomalies.slice(0, 10)
        ];
      }
      
      // Calculate health status
      profile.healthStatus = calculateSensorHealth(
        profile.uptimePercent,
        profile.anomalyCount24h,
        profile.disconnectCount24h,
        profile.avgLatencyMs
      );
      
      // Get incident confidence label
      const incidentConfidence = getIncidentConfidenceLabel(confidence);
      
      const updatedSensor: SensorWithConfidence = {
        id: sensorId,
        name: existing?.name ?? sensorId,
        deviceId: existing?.deviceId ?? sensorId,
        sensorType: existing?.sensorType ?? 'unknown',
        currentValue: value,
        unit: existing?.unit ?? '',
        lastUpdate: timestamp,
        confidence,
        reliabilityProfile: profile,
        recentValues,
        incidentConfidence
      };
      
      sensors.set(sensorId, updatedSensor);
      
      // Calculate global stats
      let lowCount = 0;
      let offlineCount = 0;
      const allAnomalies: DetectedAnomaly[] = [];
      
      sensors.forEach(sensor => {
        if (sensor.confidence.level < 50) lowCount++;
        if (sensor.confidence.state === 'offline') offlineCount++;
        allAnomalies.push(...sensor.confidence.anomalies);
      });
      
      const health = offlineCount > sensors.size * 0.3 ? 'critical' :
                     lowCount > sensors.size * 0.2 ? 'degraded' : 'healthy';
      
      return {
        sensorsWithConfidence: sensors,
        overallSystemHealth: health,
        lowConfidenceSensorCount: lowCount,
        offlineSensorCount: offlineCount,
        activeAnomalies: allAnomalies
      };
    });
  },
  
  getSensorConfidence: (sensorId) => {
    const sensor = get().sensorsWithConfidence.get(sensorId);
    return sensor?.confidence ?? null;
  },
  
  getIncidentConfidenceForSensor: (sensorId) => {
    const sensor = get().sensorsWithConfidence.get(sensorId);
    return sensor?.incidentConfidence ?? {
      label: 'Unknown',
      shouldEscalate: false,
      advisoryNote: 'Sensor not found'
    };
  },
  
  recalculateAllConfidence: () => {
    const state = get();
    state.sensorsWithConfidence.forEach((sensor, id) => {
      const confidence = assessDataConfidence(
        sensor.currentValue,
        sensor.lastUpdate,
        sensor.recentValues,
        sensor.reliabilityProfile
      );
      
      sensor.confidence = confidence;
      sensor.incidentConfidence = getIncidentConfidenceLabel(confidence);
    });
    
    set({ sensorsWithConfidence: new Map(state.sensorsWithConfidence) });
  },
  
  getSystemHealthSummary: () => {
    const state = get();
    const total = state.sensorsWithConfidence.size;
    
    let details = '';
    if (state.overallSystemHealth === 'critical') {
      details = `${state.offlineSensorCount} sensors offline. Monitoring severely degraded.`;
    } else if (state.overallSystemHealth === 'degraded') {
      details = `${state.lowConfidenceSensorCount} sensors with low confidence. Verify data quality.`;
    } else {
      details = `All ${total} sensors reporting normally.`;
    }
    
    return {
      health: state.overallSystemHealth,
      lowConfidenceCount: state.lowConfidenceSensorCount,
      offlineCount: state.offlineSensorCount,
      anomalyCount: state.activeAnomalies.length,
      details
    };
  }
}));

/**
 * Hook to get confidence data for a specific sensor
 */
export function useSensorConfidence(sensorId: string) {
  const sensor = useConfidenceStore(state => 
    state.sensorsWithConfidence.get(sensorId)
  );
  
  return {
    confidence: sensor?.confidence,
    reliability: sensor?.reliabilityProfile,
    incidentConfidence: sensor?.incidentConfidence,
    lastKnownGood: sensor?.reliabilityProfile?.lastKnownGood
  };
}

/**
 * Hook to get system-wide health summary
 */
export function useSystemHealth() {
  return useConfidenceStore(state => state.getSystemHealthSummary());
}
