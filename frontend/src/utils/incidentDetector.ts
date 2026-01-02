import { Incident, IncidentType, IncidentSeverity, IncidentTrend, Alert } from '../types/incident';
import { createIncidentFromAlert } from './alertGrouping';

export interface SensorReading {
  deviceId: string;
  parameter: string;
  value: number;
  timestamp: string;
  unit: string;
}

export interface DeviceStatus {
  deviceId: string;
  deviceName: string;
  locationKey: string;
  locationName: string;
  coordinates?: [number, number];
  lastSeen: string;
  isOnline: boolean;
}

export interface ThresholdConfig {
  parameter: string;
  critical: number;
  warning: number;
  unit: string;
}

/**
 * Incident Detection Engine
 * Analyzes sensor data and device status to generate incidents
 */

export class IncidentDetector {
  private thresholds: Map<string, ThresholdConfig> = new Map([
    ['TDS', { parameter: 'TDS', critical: 500, warning: 400, unit: 'ppm' }],
    ['Temperature', { parameter: 'Temperature', critical: 35, warning: 30, unit: '°C' }],
    ['pH', { parameter: 'pH', critical: 8.5, warning: 8.0, unit: 'pH' }],
    ['Turbidity', { parameter: 'Turbidity', critical: 5, warning: 3, unit: 'NTU' }]
  ]);
  
  private dataStaleThresholdMinutes = 15;
  
  /**
   * Detect threshold violations
   */
  detectThresholdIncidents(readings: SensorReading[], deviceInfo: Map<string, DeviceStatus>): Incident[] {
    const incidents: Incident[] = [];
    
    readings.forEach(reading => {
      const threshold = this.thresholds.get(reading.parameter);
      if (!threshold) return;
      
      const device = deviceInfo.get(reading.deviceId);
      if (!device) return;
      
      let severity: IncidentSeverity | null = null;
      let description = '';
      
      if (reading.value >= threshold.critical) {
        severity = 'critical';
        description = `${reading.parameter} level of ${reading.value.toFixed(1)} ${threshold.unit} exceeds critical threshold of ${threshold.critical} ${threshold.unit}. Immediate attention required.`;
      } else if (reading.value >= threshold.warning) {
        severity = 'warning';
        description = `${reading.parameter} level of ${reading.value.toFixed(1)} ${threshold.unit} exceeds warning threshold of ${threshold.warning} ${threshold.unit}. Monitor for escalation.`;
      }
      
      if (severity) {
        const now = new Date();
        const incidentStart = new Date(reading.timestamp);
        const elapsedMinutes = Math.floor((now.getTime() - incidentStart.getTime()) / 60000);
        
        incidents.push({
          id: `threshold-${reading.deviceId}-${reading.parameter}-${Date.now()}`,
          type: 'threshold_exceeded',
          severity,
          lifecycle: 'detected',
          locationKey: device.locationKey,
          locationName: device.locationName,
          deviceId: reading.deviceId,
          deviceName: device.deviceName,
          coordinates: device.coordinates,
          startTime: reading.timestamp,
          detectedAt: reading.timestamp,
          lastUpdate: new Date().toISOString(),
          elapsedMinutes,
          title: `${reading.parameter} Above Safe Limit`,
          description,
          parameter: reading.parameter,
          currentValue: reading.value,
          thresholdValue: severity === 'critical' ? threshold.critical : threshold.warning,
          unit: threshold.unit,
          trend: this.determineTrend(reading.value, threshold),
          confidence: 95,
          suggestedActions: this.getThresholdActions(reading.parameter, severity),
          priority: severity === 'critical' ? 9 : 6,
          acknowledged: false,
          escalationLevel: 0,
          escalationHistory: [],
          alertCount: 1,
          relatedAlerts: [{
            id: `alert-${reading.deviceId}-${reading.parameter}-${Date.now()}`,
            timestamp: reading.timestamp,
            severity: severity === 'critical' ? 'critical' : 'warning',
            message: description,
            deviceId: reading.deviceId,
            parameter: reading.parameter,
            value: reading.value,
            suppressed: false
          }],
          lastAlertAt: reading.timestamp,
          notificationsSuppressed: false
        });
      }
    });
    
    return incidents;
  }
  
  /**
   * Detect offline devices
   */
  detectOfflineIncidents(devices: DeviceStatus[]): Incident[] {
    const incidents: Incident[] = [];
    const now = new Date();
    
    devices.forEach(device => {
      if (!device.isOnline) {
        const lastSeen = new Date(device.lastSeen);
        const elapsedMinutes = Math.floor((now.getTime() - lastSeen.getTime()) / 60000);
        
        let severity: IncidentSeverity = 'warning';
        if (elapsedMinutes > 60) severity = 'critical';
        if (elapsedMinutes > 180) severity = 'emergency';
        
        incidents.push({
          id: `offline-${device.deviceId}-${Date.now()}`,
          type: 'device_offline',
          severity,
          lifecycle: 'detected',
          locationKey: device.locationKey,
          locationName: device.locationName,
          deviceId: device.deviceId,
          deviceName: device.deviceName,
          coordinates: device.coordinates,
          startTime: device.lastSeen,
          detectedAt: device.lastSeen,
          lastUpdate: new Date().toISOString(),
          elapsedMinutes,
          title: 'Device Communication Lost',
          description: `${device.deviceName} has been offline for ${this.formatDuration(elapsedMinutes)}. No data transmission detected.`,
          trend: elapsedMinutes > 120 ? 'worsening' : 'stable',
          confidence: 100,
          suggestedActions: this.getOfflineActions(elapsedMinutes),
          priority: severity === 'emergency' ? 10 : (severity === 'critical' ? 8 : 5),
          acknowledged: false,
          escalationLevel: elapsedMinutes > 180 ? 2 : elapsedMinutes > 60 ? 1 : 0,
          escalationHistory: [],
          alertCount: 1,
          relatedAlerts: [{
            id: `alert-offline-${device.deviceId}-${Date.now()}`,
            timestamp: device.lastSeen,
            severity: severity === 'emergency' ? 'emergency' : severity === 'critical' ? 'critical' : 'warning',
            message: `Device offline for ${this.formatDuration(elapsedMinutes)}`,
            deviceId: device.deviceId,
            suppressed: false
          }],
          lastAlertAt: new Date().toISOString(),
          notificationsSuppressed: false
        });
      }
    });
    
    return incidents;
  }
  
  /**
   * Detect stale data
   */
  detectStaleDataIncidents(readings: SensorReading[], deviceInfo: Map<string, DeviceStatus>): Incident[] {
    const incidents: Incident[] = [];
    const now = new Date();
    
    const deviceLastReading = new Map<string, Date>();
    readings.forEach(reading => {
      const timestamp = new Date(reading.timestamp);
      const current = deviceLastReading.get(reading.deviceId);
      if (!current || timestamp > current) {
        deviceLastReading.set(reading.deviceId, timestamp);
      }
    });
    
    deviceLastReading.forEach((lastReading, deviceId) => {
      const minutesSinceReading = Math.floor((now.getTime() - lastReading.getTime()) / 60000);
      
      if (minutesSinceReading >= this.dataStaleThresholdMinutes) {
        const device = deviceInfo.get(deviceId);
        if (!device) return;
        
        let severity: IncidentSeverity = 'warning';
        if (minutesSinceReading > 30) severity = 'critical';
        
        incidents.push({
          id: `stale-${deviceId}-${Date.now()}`,
          type: 'data_stale',
          severity,
          locationKey: device.locationKey,
          locationName: device.locationName,
          deviceId,
          deviceName: device.deviceName,
          coordinates: device.coordinates,
          startTime: lastReading.toISOString(),
          lastUpdate: new Date().toISOString(),
          elapsedMinutes: minutesSinceReading,
          title: 'Data Collection Stalled',
          description: `No new data received from ${device.deviceName} for ${minutesSinceReading} minutes. Sensor may be malfunctioning or transmission interrupted.`,
          trend: 'stable',
          confidence: 90,
          suggestedActions: [
            'Check device power and connectivity',
            'Verify sensor is properly connected',
            'Review recent maintenance logs',
            'Contact field technician if issue persists'
          ],
          priority: severity === 'critical' ? 7 : 4,
          acknowledged: false
        });
      }
    });
    
    return incidents;
  }
  
  /**
   * Comprehensive incident analysis
   */
  analyzeSystem(
    readings: SensorReading[], 
    devices: DeviceStatus[]
  ): Incident[] {
    const deviceMap = new Map(devices.map(d => [d.deviceId, d]));
    
    const thresholdIncidents = this.detectThresholdIncidents(readings, deviceMap);
    const offlineIncidents = this.detectOfflineIncidents(devices);
    const staleDataIncidents = this.detectStaleDataIncidents(readings, deviceMap);
    
    const allIncidents = [
      ...thresholdIncidents,
      ...offlineIncidents,
      ...staleDataIncidents
    ];
    
    // Sort by priority (highest first)
    return allIncidents.sort((a, b) => b.priority - a.priority);
  }
  
  private determineTrend(value: number, threshold: ThresholdConfig): IncidentTrend {
    if (value > threshold.critical * 1.1) return 'worsening';
    if (value < threshold.warning * 1.05) return 'improving';
    return 'stable';
  }
  
  private getThresholdActions(parameter: string, severity: IncidentSeverity): string[] {
    const baseActions = [
      `Verify ${parameter} sensor calibration`,
      'Review recent water source changes',
      'Check for contamination upstream'
    ];
    
    if (severity === 'critical') {
      return [
        'IMMEDIATE: Notify water quality team',
        'IMMEDIATE: Consider suspending distribution',
        ...baseActions,
        'Document readings for compliance report',
        'Prepare for escalation to supervisor'
      ];
    }
    
    return [
      ...baseActions,
      'Monitor for escalation over next 15 minutes',
      'Review historical trends for this location'
    ];
  }
  
  private getOfflineActions(elapsedMinutes: number): string[] {
    if (elapsedMinutes > 180) {
      return [
        'EMERGENCY: Dispatch field technician immediately',
        'Notify operations manager',
        'Activate backup monitoring if available',
        'Document outage in incident log',
        'Prepare manual sampling procedure'
      ];
    }
    
    if (elapsedMinutes > 60) {
      return [
        'URGENT: Contact field maintenance team',
        'Check cellular/network connectivity',
        'Verify power supply status',
        'Review device logs for errors',
        'Prepare for manual inspection'
      ];
    }
    
    return [
      'Check network connectivity status',
      'Attempt remote device restart',
      'Monitor for automatic reconnection',
      'Notify maintenance if offline exceeds 1 hour'
    ];
  }
  
  private formatDuration(minutes: number): string {
    if (minutes < 60) return `${minutes} minutes`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours} hour${hours !== 1 ? 's' : ''}`;
  }
}

// Singleton instance
export const incidentDetector = new IncidentDetector();
