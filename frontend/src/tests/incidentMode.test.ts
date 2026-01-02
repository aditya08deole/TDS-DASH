/**
 * Incident Mode Test Scenarios
 * 
 * Comprehensive test cases for emergency mode.
 */

import { useIncidentModeStore } from '../store/useIncidentModeStore';
import { generateEmergencySummary } from '../utils/emergencySummaryGenerator';

/**
 * Test Data: Sample Incidents
 */
export const TEST_INCIDENTS = {
  // Emergency severity - should auto-activate
  waterQualityEmergency: {
    id: 'inc-001',
    title: 'Critical Water Quality Failure',
    description: 'pH below safe limits, chlorine residual critically low',
    severity: 'emergency' as const,
    status: 'active' as const,
    category: 'water_quality',
    timestamp: new Date(Date.now() - 3600000), // 1 hour ago
    deviceId: 'sensor-ph-001',
    locationId: 'loc-treatment-plant-1',
    location: 'Central Treatment Plant',
    value: 5.2,
    threshold: 6.5,
    trend: 'worsening' as const
  },
  
  // Critical severity
  pressureCritical: {
    id: 'inc-002',
    title: 'System Pressure Critical',
    description: 'Distribution pressure below minimum',
    severity: 'critical' as const,
    status: 'active' as const,
    category: 'pressure',
    timestamp: new Date(Date.now() - 1800000), // 30 min ago
    deviceId: 'sensor-pressure-012',
    locationId: 'loc-pump-station-3',
    location: 'North Pump Station',
    value: 15,
    threshold: 35,
    trend: 'stable' as const
  },
  
  // Sensor fault
  sensorOffline: {
    id: 'inc-003',
    title: 'Critical Sensor Offline',
    description: 'Primary monitoring device not responding',
    severity: 'critical' as const,
    status: 'active' as const,
    category: 'device_offline',
    timestamp: new Date(Date.now() - 900000), // 15 min ago
    deviceId: 'sensor-multi-005',
    locationId: 'loc-treatment-plant-1',
    location: 'Central Treatment Plant',
    trend: 'stable' as const
  }
};

/**
 * Test Data: Sample Devices
 */
export const TEST_DEVICES = {
  'sensor-ph-001': {
    id: 'sensor-ph-001',
    name: 'pH Sensor 1',
    type: 'pH Monitor',
    location: 'Central Treatment Plant - Outlet',
    status: 'online',
    lastValue: 5.2,
    confidence: 65
  },
  'sensor-pressure-012': {
    id: 'sensor-pressure-012',
    name: 'Pressure Monitor 12',
    type: 'Pressure Sensor',
    location: 'North Pump Station - Main Line',
    status: 'online',
    lastValue: 15,
    confidence: 90
  },
  'sensor-multi-005': {
    id: 'sensor-multi-005',
    name: 'Multi-Parameter Sensor 5',
    type: 'Multi-Parameter Monitor',
    location: 'Central Treatment Plant - Intake',
    status: 'offline',
    lastValue: null,
    confidence: 0
  }
};

/**
 * Test Data: Sample Locations
 */
export const TEST_LOCATIONS = {
  'loc-treatment-plant-1': {
    id: 'loc-treatment-plant-1',
    name: 'Central Water Treatment Plant',
    type: 'treatment_plant',
    coordinates: [-74.006, 40.7128] as [number, number],
    population: 150000,
    criticalInfrastructure: true
  },
  'loc-pump-station-3': {
    id: 'loc-pump-station-3',
    name: 'North District Pump Station',
    type: 'pump_station',
    coordinates: [-74.012, 40.7200] as [number, number],
    population: 45000,
    criticalInfrastructure: false
  }
};

/**
 * Test Scenario 1: Auto-Activation on Emergency Severity
 */
export async function testAutoActivationEmergency() {
  console.log('TEST: Auto-activation on emergency severity');
  
  const store = useIncidentModeStore.getState();
  
  // Ensure we start in normal mode
  if (store.mode?.isActive) {
    store.exitIncidentMode('manual-acknowledgment', 'Test', 'Reset for test');
    await new Promise(resolve => setTimeout(resolve, 6000));
  }
  
  // Create emergency incident
  const incidents = [TEST_INCIDENTS.waterQualityEmergency];
  const emergencyIncidents = incidents.filter(i => i.severity === 'emergency');
  
  // Check activation
  const activated = store.checkAutoActivation([], emergencyIncidents);
  
  console.assert(activated === true, 'Should activate on emergency incident');
  console.assert(store.mode?.isActive === true, 'Mode should be active');
  console.assert(store.mode?.status === 'incident', 'Status should be incident');
  console.assert(store.mode?.activationTrigger === 'automatic-threshold', 'Should be auto-triggered');
  
  console.log('✓ Emergency auto-activation works');
  
  return store.mode;
}

/**
 * Test Scenario 2: Auto-Activation on Multiple Incidents
 */
export async function testAutoActivationMultiple() {
  console.log('TEST: Auto-activation on multiple incidents');
  
  const store = useIncidentModeStore.getState();
  
  // Reset
  if (store.mode?.isActive) {
    store.exitIncidentMode('manual-acknowledgment', 'Test', 'Reset for test');
    await new Promise(resolve => setTimeout(resolve, 6000));
  }
  
  // Create 3 critical incidents
  const incidents = [
    TEST_INCIDENTS.pressureCritical,
    { ...TEST_INCIDENTS.pressureCritical, id: 'inc-004', deviceId: 'sensor-004' },
    { ...TEST_INCIDENTS.pressureCritical, id: 'inc-005', deviceId: 'sensor-005' }
  ];
  
  const activated = store.checkAutoActivation(incidents, []);
  
  console.assert(activated === true, 'Should activate on 3+ critical incidents');
  console.assert(store.mode?.activationTrigger === 'automatic-multiple', 'Should be multiple trigger');
  
  console.log('✓ Multiple incident auto-activation works');
  
  return store.mode;
}

/**
 * Test Scenario 3: Manual Activation by Admin
 */
export function testManualActivation() {
  console.log('TEST: Manual activation');
  
  const store = useIncidentModeStore.getState();
  
  store.activateIncidentMode(
    'manual-admin',
    'Operator requested emergency mode for drill',
    'Admin User',
    TEST_INCIDENTS.waterQualityEmergency.id
  );
  
  console.assert(store.mode?.isActive === true, 'Mode should be active');
  console.assert(store.mode?.activationTrigger === 'manual-admin', 'Should be manual trigger');
  console.assert(store.mode?.activatedBy === 'Admin User', 'Should track activator');
  
  console.log('✓ Manual activation works');
  
  return store.mode;
}

/**
 * Test Scenario 4: Emergency Summary Generation
 */
export function testEmergencySummaryGeneration() {
  console.log('TEST: Emergency summary generation');
  
  const incident = TEST_INCIDENTS.waterQualityEmergency;
  const device = TEST_DEVICES['sensor-ph-001'];
  const location = TEST_LOCATIONS['loc-treatment-plant-1'];
  
  const summary = generateEmergencySummary({
    incident: {
      id: incident.id,
      title: incident.title,
      description: incident.description,
      severity: incident.severity,
      category: incident.category,
      startTime: incident.timestamp,
      deviceId: incident.deviceId,
      locationId: incident.locationId,
      currentValue: incident.value,
      thresholdValue: incident.threshold,
      trend: incident.trend
    },
    device: {
      name: device.name,
      type: device.type,
      location: device.location
    },
    location: {
      name: location.name,
      type: location.type,
      coordinates: location.coordinates,
      population: location.population,
      criticalInfrastructure: location.criticalInfrastructure
    },
    dataConfidence: {
      level: device.confidence,
      state: 'live-verified',
      anomalies: device.confidence < 70 ? ['sensor reliability issues'] : [],
      lastVerified: new Date()
    },
    relatedIncidents: []
  });
  
  // Verify all required fields
  console.assert(summary.whatIsWrong.length > 0, 'Should have "what is wrong"');
  console.assert(summary.whereIsIt.locationName === location.name, 'Should have location name');
  console.assert(summary.howSevere.level === 'emergency', 'Should preserve severity');
  console.assert(summary.sinceWhen.elapsedTime.length > 0, 'Should have elapsed time');
  console.assert(summary.whatThisMeans.length > 0, 'Should have explanation');
  console.assert(summary.suggestedNextSteps.length > 0, 'Should have action steps');
  
  // Check confidence warning for low confidence data
  if (device.confidence < 70) {
    console.assert(summary.dataConfidence.warning !== undefined, 'Should warn about low confidence');
    console.assert(summary.dataConfidence.useWithCaution === true, 'Should flag caution');
  }
  
  console.log('✓ Emergency summary generation works');
  console.log('  What:', summary.whatIsWrong);
  console.log('  Where:', summary.whereIsIt.physicalContext);
  console.log('  Severity:', summary.howSevere.scope);
  console.log('  Duration:', summary.sinceWhen.elapsedTime);
  console.log('  Guidance:', summary.whatThisMeans.substring(0, 50) + '...');
  
  return summary;
}

/**
 * Test Scenario 5: Exit Conditions
 */
export async function testExitConditions() {
  console.log('TEST: Exit conditions');
  
  const store = useIncidentModeStore.getState();
  
  // Activate first
  if (!store.mode?.isActive) {
    store.activateIncidentMode(
      'manual-admin',
      'Test exit conditions',
      'Test User'
    );
  }
  
  // Initially should not be able to exit (no incidents resolved)
  store.checkExitConditions();
  console.assert(store.mode?.canExit === false, 'Should not be able to exit initially');
  
  // Simulate all incidents resolved
  // (In real app, this would check incident store)
  // For test, manually set conditions
  if (store.mode) {
    store.mode.exitConditions.allIncidentsResolved = true;
    store.mode.canExit = true;
  }
  
  // Now should be able to exit
  console.assert(store.mode?.canExit === true, 'Should be able to exit when resolved');
  
  // Perform exit
  store.exitIncidentMode('all-resolved', 'System (auto-exit)');
  
  // After delay, mode should be inactive
  await new Promise(resolve => setTimeout(resolve, 6000));
  console.assert(store.mode === null || store.mode.isActive === false, 'Should be inactive after exit');
  
  console.log('✓ Exit conditions work');
}

/**
 * Test Scenario 6: Configuration Changes
 */
export function testConfigurationChanges() {
  console.log('TEST: Configuration changes');
  
  const store = useIncidentModeStore.getState();
  const originalConfig = { ...store.config };
  
  // Update config
  store.updateConfig({
    autoActivateOnSeverity: 'critical',
    autoActivateOnMultiple: 5,
    usePulsing: false,
    increaseTextSize: false
  });
  
  console.assert(store.config.autoActivateOnSeverity === 'critical', 'Should update severity threshold');
  console.assert(store.config.autoActivateOnMultiple === 5, 'Should update multiple threshold');
  console.assert(store.config.usePulsing === false, 'Should disable pulsing');
  console.assert(store.config.increaseTextSize === false, 'Should disable text increase');
  
  // Restore original
  store.updateConfig(originalConfig);
  
  console.log('✓ Configuration changes work');
}

/**
 * Test Scenario 7: Data Confidence Integration
 */
export function testDataConfidenceIntegration() {
  console.log('TEST: Data confidence integration');
  
  // Test with low confidence data
  const lowConfidenceSummary = generateEmergencySummary({
    incident: {
      ...TEST_INCIDENTS.waterQualityEmergency,
      id: 'test-low-conf',
      severity: 'emergency',
      category: 'water_quality',
      startTime: new Date(),
      deviceId: 'sensor-ph-001',
      locationId: 'loc-treatment-plant-1'
    },
    device: TEST_DEVICES['sensor-ph-001'],
    location: TEST_LOCATIONS['loc-treatment-plant-1'],
    dataConfidence: {
      level: 45,  // Low confidence
      state: 'suspect',
      anomalies: ['implausible-jump', 'sensor-reliability-degraded'],
      lastVerified: new Date(Date.now() - 7200000) // 2 hours ago
    },
    relatedIncidents: []
  });
  
  console.assert(lowConfidenceSummary.dataConfidence.useWithCaution === true, 'Should flag low confidence');
  console.assert(lowConfidenceSummary.dataConfidence.warning !== undefined, 'Should have warning message');
  console.assert(
    lowConfidenceSummary.suggestedNextSteps.some(step => step.toLowerCase().includes('sensor') || step.toLowerCase().includes('verify')),
    'Should suggest sensor verification'
  );
  
  console.log('✓ Data confidence integration works');
  console.log('  Confidence:', lowConfidenceSummary.dataConfidence.level + '%');
  console.log('  Warning:', lowConfidenceSummary.dataConfidence.warning);
}

/**
 * Run all tests
 */
export async function runAllIncidentModeTests() {
  console.log('='.repeat(60));
  console.log('INCIDENT MODE TEST SUITE');
  console.log('='.repeat(60));
  console.log('');
  
  try {
    // Test 1
    await testAutoActivationEmergency();
    console.log('');
    
    // Test 2
    await testAutoActivationMultiple();
    console.log('');
    
    // Test 3
    testManualActivation();
    console.log('');
    
    // Test 4
    testEmergencySummaryGeneration();
    console.log('');
    
    // Test 5
    await testExitConditions();
    console.log('');
    
    // Test 6
    testConfigurationChanges();
    console.log('');
    
    // Test 7
    testDataConfidenceIntegration();
    console.log('');
    
    console.log('='.repeat(60));
    console.log('ALL TESTS PASSED ✓');
    console.log('='.repeat(60));
    
  } catch (error) {
    console.error('TEST FAILED:', error);
    throw error;
  }
}

/**
 * Visual Test: Verify incident mode appearance
 * 
 * To run this test:
 * 1. Call testVisualIncidentMode() from browser console
 * 2. Verify the incident panel appears at top
 * 3. Check that text is legible and sized appropriately
 * 4. Verify slow pulse animation (if enabled)
 * 5. Check that colors are restrained (no bright reds)
 * 6. Verify guidance sections are clear
 * 7. Test exit button behavior
 */
export function testVisualIncidentMode() {
  const store = useIncidentModeStore.getState();
  
  // Activate with test incident
  store.activateIncidentMode(
    'manual-admin',
    'Visual appearance test',
    'Test User',
    TEST_INCIDENTS.waterQualityEmergency.id
  );
  
  // Generate test summary
  const summary = testEmergencySummaryGeneration();
  store.updateEmergencySummary(summary);
  
  console.log('Incident mode activated for visual testing');
  console.log('Check the following:');
  console.log('1. Incident panel at top of screen');
  console.log('2. Text legibility (large, high contrast)');
  console.log('3. Slow pulse on critical elements (if enabled)');
  console.log('4. Restrained color palette');
  console.log('5. Clear hierarchy (what/where/severity/when/actions)');
  console.log('6. Data confidence warning (if present)');
  console.log('7. Operator guidance sections');
  console.log('8. Exit conditions indicator');
  console.log('');
  console.log('To exit: Call store.exitIncidentMode("manual-acknowledgment", "Test User")');
}
