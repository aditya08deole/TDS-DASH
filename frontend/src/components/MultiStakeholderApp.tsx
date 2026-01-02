/**
 * Multi-Stakeholder Dashboard Integration Example
 * 
 * Demonstrates how to integrate the stakeholder system into your application
 * Shows single data source feeding role-differentiated views
 */

import React, { useEffect, useState } from 'react';
import { StakeholderDashboard } from './stakeholder/StakeholderDashboard';
import { StakeholderViewSelector } from './stakeholder/StakeholderViewSelector';
import { useStakeholderStore } from '../utils/stakeholderRoles';
import { BaseIncident, BaseDevice, BaseMetric } from '../utils/dataAggregation';

/**
 * Main Application Component with Multi-Stakeholder Support
 */
export const MultiStakeholderApp: React.FC = () => {
  const { currentUser, setUser } = useStakeholderStore();
  const [incidents, setIncidents] = useState<BaseIncident[]>([]);
  const [devices, setDevices] = useState<BaseDevice[]>([]);
  const [metrics, setMetrics] = useState<BaseMetric[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Initialize user on mount
  useEffect(() => {
    // In production, this would come from authentication
    // For demo, set a sample user
    if (!currentUser) {
      setUser({
        id: 'user_001',
        name: 'John Doe',
        email: 'john.doe@example.com',
        roles: ['administrator', 'operator'] // User has multiple roles
      });
    }
  }, [currentUser, setUser]);
  
  // Fetch data (single source for all views)
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // In production, these would be API calls
        // For demo, using sample data
        const [incidentData, deviceData, metricData] = await Promise.all([
          fetchIncidents(),
          fetchDevices(),
          fetchMetrics()
        ]);
        
        setIncidents(incidentData);
        setDevices(deviceData);
        setMetrics(metricData);
      } catch (error) {
        console.error('[App] Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
    
    // Set up periodic refresh
    const refreshInterval = setInterval(fetchData, 30000); // 30s
    
    return () => clearInterval(refreshInterval);
  }, []);
  
  if (loading) {
    return <div className="loading-screen">Loading...</div>;
  }
  
  return (
    <div className="multi-stakeholder-app">
      {/* View Selector - Only shows for authorized users */}
      <StakeholderViewSelector />
      
      {/* Main Dashboard - Adapts based on current role */}
      <StakeholderDashboard
        incidents={incidents}
        devices={devices}
        metrics={metrics}
      />
    </div>
  );
};

/**
 * Sample data fetchers
 * In production, replace with actual API calls
 */

async function fetchIncidents(): Promise<BaseIncident[]> {
  // Simulate API call
  await new Promise(resolve => setTimeout(resolve, 500));
  
  return [
    {
      id: 'inc_001',
      severity: 'critical',
      location: {
        id: 'loc_001',
        name: 'Central Water Treatment Plant',
        coordinates: { lat: 28.6139, lon: 77.2090 },
        region: 'North District'
      },
      description: 'High turbidity detected in filtration unit 3. Automated shutdown triggered.',
      detectedAt: Date.now() - 3600000, // 1 hour ago
      status: 'active',
      affectedDevices: ['device_103', 'device_104', 'device_105'],
      operatorNotes: [
        'Maintenance team dispatched',
        'Filter replacement required',
        'Expected resolution time: 2 hours'
      ],
      confidenceScore: 95,
      publicAffecting: true,
      estimatedResolutionTime: 2
    },
    {
      id: 'inc_002',
      severity: 'major',
      location: {
        id: 'loc_002',
        name: 'East Distribution Center',
        coordinates: { lat: 28.6289, lon: 77.2065 },
        region: 'East District'
      },
      description: 'Pressure fluctuation detected in distribution line B',
      detectedAt: Date.now() - 7200000, // 2 hours ago
      status: 'acknowledged',
      affectedDevices: ['device_201', 'device_202'],
      operatorNotes: ['Valve adjustment in progress'],
      confidenceScore: 88,
      publicAffecting: false,
      estimatedResolutionTime: 1
    },
    {
      id: 'inc_003',
      severity: 'minor',
      location: {
        id: 'loc_003',
        name: 'South Monitoring Station',
        coordinates: { lat: 28.5355, lon: 77.3910 },
        region: 'South District'
      },
      description: 'Sensor calibration drift detected on flow meter FM-45',
      detectedAt: Date.now() - 10800000, // 3 hours ago
      status: 'active',
      affectedDevices: ['device_345'],
      operatorNotes: ['Scheduled for next maintenance window'],
      confidenceScore: 92,
      publicAffecting: false,
      estimatedResolutionTime: 0.5
    }
  ];
}

async function fetchDevices(): Promise<BaseDevice[]> {
  await new Promise(resolve => setTimeout(resolve, 500));
  
  return [
    {
      id: 'device_001',
      name: 'Primary Flow Meter',
      type: 'flow_meter',
      location: { id: 'loc_001', name: 'Central Plant', region: 'North District' },
      status: 'online',
      lastSeen: Date.now() - 30000,
      metrics: { flow_rate: 1250, pressure: 4.2 },
      maintenanceMode: false
    },
    {
      id: 'device_103',
      name: 'Turbidity Sensor Unit 3',
      type: 'turbidity_sensor',
      location: { id: 'loc_001', name: 'Central Plant', region: 'North District' },
      status: 'degraded',
      lastSeen: Date.now() - 120000,
      metrics: { turbidity: 15.3, confidence: 85 },
      maintenanceMode: false
    },
    {
      id: 'device_201',
      name: 'Pressure Sensor B',
      type: 'pressure_sensor',
      location: { id: 'loc_002', name: 'East Distribution', region: 'East District' },
      status: 'online',
      lastSeen: Date.now() - 45000,
      metrics: { pressure: 3.8 },
      maintenanceMode: false
    },
    {
      id: 'device_345',
      name: 'Flow Meter FM-45',
      type: 'flow_meter',
      location: { id: 'loc_003', name: 'South Station', region: 'South District' },
      status: 'online',
      lastSeen: Date.now() - 60000,
      metrics: { flow_rate: 890, calibration_offset: 2.1 },
      maintenanceMode: false
    },
    {
      id: 'device_999',
      name: 'Backup Sensor Array',
      type: 'sensor_array',
      location: { id: 'loc_001', name: 'Central Plant', region: 'North District' },
      status: 'maintenance',
      lastSeen: Date.now() - 7200000,
      metrics: {},
      maintenanceMode: true
    }
  ];
}

async function fetchMetrics(): Promise<BaseMetric[]> {
  await new Promise(resolve => setTimeout(resolve, 500));
  
  const now = Date.now();
  return [
    {
      id: 'metric_001',
      category: 'Water Quality',
      name: 'Average Turbidity',
      value: 3.2,
      unit: 'NTU',
      timestamp: now,
      deviceId: 'device_103',
      locationId: 'loc_001',
      confidenceScore: 95
    },
    {
      id: 'metric_002',
      category: 'System Performance',
      name: 'Total Flow Rate',
      value: 4250,
      unit: 'L/min',
      timestamp: now,
      deviceId: 'device_001',
      locationId: 'loc_001',
      confidenceScore: 98
    },
    {
      id: 'metric_003',
      category: 'System Performance',
      name: 'System Pressure',
      value: 4.1,
      unit: 'bar',
      timestamp: now,
      deviceId: 'device_201',
      locationId: 'loc_002',
      confidenceScore: 97
    },
    {
      id: 'metric_004',
      category: 'Water Quality',
      name: 'pH Level',
      value: 7.4,
      unit: 'pH',
      timestamp: now,
      deviceId: 'device_001',
      locationId: 'loc_001',
      confidenceScore: 96
    }
  ];
}

/**
 * Quick Start Integration Guide
 * 
 * To integrate multi-stakeholder views into your existing application:
 * 
 * 1. Install dependencies (already in your project):
 *    - zustand (state management)
 *    - React 18+
 * 
 * 2. Import the stakeholder system:
 *    ```typescript
 *    import { useStakeholderStore } from './utils/stakeholderRoles';
 *    import { StakeholderDashboard } from './components/stakeholder/StakeholderDashboard';
 *    import { StakeholderViewSelector } from './components/stakeholder/StakeholderViewSelector';
 *    ```
 * 
 * 3. Initialize user context (from your auth system):
 *    ```typescript
 *    const { setUser } = useStakeholderStore();
 *    
 *    useEffect(() => {
 *      // After user logs in
 *      setUser({
 *        id: user.id,
 *        name: user.name,
 *        email: user.email,
 *        roles: user.roles // ['administrator', 'operator', 'decision_maker', 'public']
 *      });
 *    }, [user]);
 *    ```
 * 
 * 4. Fetch your data (single source):
 *    ```typescript
 *    const [incidents, setIncidents] = useState<BaseIncident[]>([]);
 *    const [devices, setDevices] = useState<BaseDevice[]>([]);
 *    const [metrics, setMetrics] = useState<BaseMetric[]>([]);
 *    
 *    useEffect(() => {
 *      // Fetch from your existing API
 *      fetchIncidents().then(setIncidents);
 *      fetchDevices().then(setDevices);
 *      fetchMetrics().then(setMetrics);
 *    }, []);
 *    ```
 * 
 * 5. Render the stakeholder dashboard:
 *    ```typescript
 *    <div className="app">
 *      <StakeholderViewSelector />
 *      <StakeholderDashboard
 *        incidents={incidents}
 *        devices={devices}
 *        metrics={metrics}
 *      />
 *    </div>
 *    ```
 * 
 * 6. Add CSS styling (see stakeholder.css)
 * 
 * That's it! The dashboard will automatically:
 * - Filter data based on current role
 * - Aggregate data for decision-maker/public views
 * - Sanitize sensitive information for public view
 * - Adapt language tone to audience
 * - Enforce view switching permissions
 * - Log view transitions for audit
 * 
 * Key Features:
 * - Single data source ensures consistency
 * - Role-based filtering happens client-side (fast)
 * - No duplicate code for different views
 * - Public-safe by default
 * - Audit trail for accountability
 * - Responsive to role changes
 */

export default MultiStakeholderApp;
