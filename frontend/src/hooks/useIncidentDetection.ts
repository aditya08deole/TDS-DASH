import { useEffect } from 'react';
import { useIncidentStore } from '../store/useIncidentStore';
import { incidentDetector } from '../utils/incidentDetector';
import { useSensorStore } from '../store/useSensorStore';

/**
 * Incident Detection Hook
 * Continuously analyzes sensor data for incidents
 * Integrates with existing refresh cycle
 */

export const useIncidentDetection = (intervalMs: number = 5000) => {
  const { setIncidents } = useIncidentStore();
  const { devices: sensorDevices } = useSensorStore();
  
  useEffect(() => {
    const detectIncidents = () => {
      try {
        // Convert sensor store devices to format expected by detector
        const readings = sensorDevices
          .filter(d => d.tds > 0)
          .map(d => ({
            deviceId: d.id,
            parameter: 'TDS',
            value: d.tds,
            timestamp: new Date().toISOString(),
            unit: 'ppm'
          }));
        
        const deviceStatuses = sensorDevices.map(d => ({
          deviceId: d.id,
          deviceName: d.name,
          locationKey: d.location.toLowerCase().replace(/\s+/g, '_'),
          locationName: d.location,
          coordinates: [d.position?.lat, d.position?.lng] as [number, number],
          lastSeen: new Date().toISOString(),
          isOnline: d.status !== 'offline'
        }));
        
        // Analyze system for incidents
        const detectedIncidents = incidentDetector.analyzeSystem(readings, deviceStatuses);
        
        // Update incident store
        setIncidents(detectedIncidents);
        
      } catch (error) {
        console.error('Incident detection error:', error);
      }
    };
    
    // Initial detection
    detectIncidents();
    
    // Set up interval
    const interval = setInterval(detectIncidents, intervalMs);
    
    return () => clearInterval(interval);
  }, [sensorDevices, setIncidents, intervalMs]);
};
