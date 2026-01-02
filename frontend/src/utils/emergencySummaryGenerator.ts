/**
 * Emergency Summary Generator
 * 
 * Generates plain-language emergency summaries for incident mode.
 * Designed for 2 AM comprehension under stress.
 */

import { EmergencyIncidentSummary } from '../types/incidentMode';

export interface SummaryGenerationInput {
  incident: {
    id: string;
    title: string;
    description: string;
    severity: 'critical' | 'emergency';
    category: string;
    startTime: Date;
    deviceId: string;
    locationId: string;
    currentValue?: number;
    thresholdValue?: number;
    trend?: 'stable' | 'improving' | 'worsening';
  };
  device: {
    name: string;
    type: string;
    location: string;
  };
  location: {
    name: string;
    type: string;
    coordinates?: [number, number];
    population?: number;
    criticalInfrastructure?: boolean;
  };
  dataConfidence: {
    level: number;
    state: string;
    anomalies: string[];
    lastVerified?: Date;
  };
  relatedIncidents?: string[];
}

/**
 * Generate emergency summary for incident mode display
 */
export function generateEmergencySummary(input: SummaryGenerationInput): EmergencyIncidentSummary {
  const { incident, device, location, dataConfidence, relatedIncidents } = input;
  
  // Calculate elapsed time
  const now = new Date();
  const elapsed = now.getTime() - incident.startTime.getTime();
  const elapsedMinutes = Math.floor(elapsed / 60000);
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  const remainingMinutes = elapsedMinutes % 60;
  
  let elapsedString: string;
  if (elapsedHours > 0) {
    elapsedString = `${elapsedHours}h ${remainingMinutes}m`;
  } else {
    elapsedString = `${elapsedMinutes} minutes`;
  }
  
  // Generate what is wrong (plain language)
  const whatIsWrong = generateWhatIsWrong(incident, device);
  
  // Generate physical context
  const physicalContext = generatePhysicalContext(location, device);
  
  // Generate severity scope
  const scope = generateScope(incident, location);
  
  // Generate impact description
  const impactDescription = generateImpact(incident, location);
  
  // Generate trend summary
  const trendSummary = generateTrend(incident);
  
  // Generate "what this means"
  const whatThisMeans = generateMeaning(incident, location);
  
  // Generate suggested next steps
  const suggestedNextSteps = generateNextSteps(incident, dataConfidence);
  
  // Data confidence warning
  const confidenceWarning = dataConfidence.level < 70 
    ? `Low confidence (${dataConfidence.level}%): ${dataConfidence.anomalies.join(', ') || 'sensor reliability issues'}`
    : undefined;
  
  return {
    whatIsWrong,
    whereIsIt: {
      locationName: location.name,
      physicalContext,
      coordinates: location.coordinates,
      affectedRadius: calculateAffectedRadius(incident, location)
    },
    howSevere: {
      level: incident.severity,
      scope,
      impactDescription
    },
    sinceWhen: {
      startTime: incident.startTime,
      elapsedTime: elapsedString,
      trendSummary
    },
    whatThisMeans,
    suggestedNextSteps,
    dataConfidence: {
      level: dataConfidence.level,
      warning: confidenceWarning,
      lastVerifiedAt: dataConfidence.lastVerified,
      useWithCaution: dataConfidence.level < 70 || dataConfidence.anomalies.length > 0
    },
    relatedIncidents: relatedIncidents || [],
    affectedPopulation: location.population,
    regulatoryImplications: generateRegulatoryNote(incident, location)
  };
}

function generateWhatIsWrong(incident: any, device: any): string {
  const category = incident.category.toLowerCase();
  const deviceType = device.type.toLowerCase();
  
  // Map technical categories to plain language
  const descriptions: Record<string, string> = {
    'water_quality': `Water quality issue detected at ${device.name}`,
    'chemical': `Chemical parameter out of safe range at ${device.name}`,
    'ph': `pH level ${incident.currentValue ? `at ${incident.currentValue}` : 'outside safe limits'}`,
    'turbidity': `Water turbidity elevated at ${device.name}`,
    'chlorine': `Chlorine level ${incident.currentValue ? `at ${incident.currentValue} mg/L` : 'outside specification'}`,
    'pressure': `System pressure ${incident.currentValue ? `at ${incident.currentValue} PSI` : 'abnormal'}`,
    'flow': `Flow rate ${incident.currentValue ? `at ${incident.currentValue} L/s` : 'abnormal'}`,
    'temperature': `Temperature ${incident.currentValue ? `at ${incident.currentValue}°C` : 'out of range'}`,
    'device_offline': `${device.name} not responding`,
    'sensor_fault': `Sensor malfunction detected at ${device.name}`,
    'data_anomaly': `Unusual data pattern from ${device.name}`
  };
  
  // Try category match
  for (const [key, value] of Object.entries(descriptions)) {
    if (category.includes(key)) {
      return value;
    }
  }
  
  // Fallback to title
  return incident.title;
}

function generatePhysicalContext(location: any, device: any): string {
  const locType = location.type?.toLowerCase() || '';
  const locName = location.name;
  
  // Add context based on location type
  if (locType.includes('treatment') || locType.includes('plant')) {
    return `${locName} - Water Treatment Facility`;
  } else if (locType.includes('pump') || locType.includes('station')) {
    return `${locName} - Pumping Station`;
  } else if (locType.includes('reservoir') || locType.includes('tank')) {
    return `${locName} - Water Storage`;
  } else if (locType.includes('distribution')) {
    return `${locName} - Distribution Network`;
  } else {
    return `${locName} - ${device.location}`;
  }
}

function generateScope(incident: any, location: any): string {
  const parts: string[] = [];
  
  // Device count (simplified - would check related incidents)
  parts.push('1 device affected');
  
  // Population impact
  if (location.population) {
    const popString = location.population >= 1000 
      ? `${Math.floor(location.population / 1000)}k` 
      : location.population.toString();
    parts.push(`${popString} population at risk`);
  }
  
  // Critical infrastructure flag
  if (location.criticalInfrastructure) {
    parts.push('critical infrastructure');
  }
  
  return parts.join(', ');
}

function generateImpact(incident: any, location: any): string {
  const category = incident.category.toLowerCase();
  const severity = incident.severity;
  
  // Severity-based impact descriptions
  if (severity === 'emergency') {
    if (category.includes('water_quality') || category.includes('chemical') || category.includes('ph')) {
      return 'Water quality below safe limits - supply may be compromised';
    } else if (category.includes('pressure') || category.includes('flow')) {
      return 'Supply pressure critical - service interruption possible';
    } else if (category.includes('device_offline')) {
      return 'Monitoring capability lost - unable to verify safety';
    }
    return 'Immediate attention required - service or safety at risk';
  } else {
    // Critical
    if (category.includes('water_quality') || category.includes('chemical')) {
      return 'Water quality degraded - approaching unsafe levels';
    } else if (category.includes('pressure') || category.includes('flow')) {
      return 'Supply pressure abnormal - service quality affected';
    } else if (category.includes('sensor')) {
      return 'Sensor reliability degraded - data trustworthiness reduced';
    }
    return 'Requires attention - potential service degradation';
  }
}

function generateTrend(incident: any): string {
  const trend = incident.trend || 'stable';
  const elapsed = new Date().getTime() - incident.startTime.getTime();
  const hours = Math.floor(elapsed / 3600000);
  
  if (trend === 'worsening') {
    return hours < 1 
      ? 'Worsening - values declining' 
      : `Worsening - declining for ${hours} hours`;
  } else if (trend === 'improving') {
    return 'Improving - values recovering';
  } else {
    return 'Stable - no significant change';
  }
}

function generateMeaning(incident: any, location: any): string {
  const category = incident.category.toLowerCase();
  const severity = incident.severity;
  
  // Context-aware operational explanations
  if (category.includes('ph')) {
    if (severity === 'emergency') {
      return 'pH outside acceptable range. Water may be corrosive or unsafe for consumption. Treatment process may require adjustment.';
    }
    return 'pH trending toward limits. Monitor closely. Treatment adjustment may be needed if trend continues.';
  }
  
  if (category.includes('turbidity')) {
    if (severity === 'emergency') {
      return 'Turbidity exceeds safe limits. Water clarity compromised. Filtration or source issue likely. May require supply interruption.';
    }
    return 'Turbidity elevated. Source water quality or filtration efficiency reduced. Investigate treatment process.';
  }
  
  if (category.includes('chlorine')) {
    if (severity === 'emergency') {
      return 'Chlorine residual critical. Disinfection may be insufficient. Risk of microbial contamination. Verify dosing system.';
    }
    return 'Chlorine residual low. Disinfection effectiveness reduced. Check dosing equipment and chemical supply.';
  }
  
  if (category.includes('pressure')) {
    if (severity === 'emergency') {
      return 'Pressure critically low. Supply interruption likely. Check for main break, pump failure, or valve closure.';
    }
    return 'Pressure abnormal. Service quality may be affected. Verify pump operation and check for leaks.';
  }
  
  if (category.includes('device_offline') || category.includes('sensor')) {
    return 'Device not responding or sensor unreliable. Unable to verify water quality or system status. Restore monitoring capability.';
  }
  
  // Generic fallback
  if (severity === 'emergency') {
    return 'Critical condition detected requiring immediate operator attention. Service continuity or public safety may be at risk.';
  }
  return 'Abnormal condition detected requiring investigation. Take action to prevent escalation.';
}

function generateNextSteps(incident: any, dataConfidence: any): string[] {
  const steps: string[] = [];
  const category = incident.category.toLowerCase();
  const severity = incident.severity;
  
  // Data confidence check first
  if (dataConfidence.level < 70 || dataConfidence.anomalies.length > 0) {
    steps.push('Verify sensor is functioning correctly - data confidence is low');
  }
  
  // Severity-based actions
  if (severity === 'emergency') {
    steps.push('Acknowledge incident immediately');
    steps.push('Notify on-call supervisor or manager');
  } else {
    steps.push('Review incident details and recent trends');
  }
  
  // Category-specific actions
  if (category.includes('water_quality') || category.includes('chemical') || category.includes('ph')) {
    steps.push('Check treatment process settings and chemical dosing');
    steps.push('Review source water quality if available');
    if (severity === 'emergency') {
      steps.push('Consider initiating supply hold or public notification per SOP');
    }
  }
  
  if (category.includes('pressure') || category.includes('flow')) {
    steps.push('Check pump operation status');
    steps.push('Review system for potential leaks or valve issues');
  }
  
  if (category.includes('device_offline') || category.includes('sensor')) {
    steps.push('Attempt to contact device or restart if possible');
    steps.push('Dispatch technician if issue persists');
    steps.push('Use alternate monitoring until restored');
  }
  
  // Always document
  steps.push('Document all actions taken in system log');
  
  return steps;
}

function calculateAffectedRadius(incident: any, location: any): number | undefined {
  // Simple radius calculation based on location type
  const locType = location.type?.toLowerCase() || '';
  
  if (locType.includes('treatment') || locType.includes('plant')) {
    return 5000; // 5km for treatment plants
  } else if (locType.includes('pump')) {
    return 2000; // 2km for pump stations
  } else if (locType.includes('reservoir')) {
    return 3000; // 3km for reservoirs
  }
  
  return undefined;
}

function generateRegulatoryNote(incident: any, location: any): string | undefined {
  const severity = incident.severity;
  const category = incident.category.toLowerCase();
  
  // Only for emergency + specific categories
  if (severity !== 'emergency') return undefined;
  
  if (category.includes('water_quality') || category.includes('chemical') || category.includes('ph')) {
    return 'May require regulatory notification per Safe Drinking Water Act if confirmed';
  }
  
  if (category.includes('device_offline') && location.criticalInfrastructure) {
    return 'Critical monitoring outage - document in compliance log';
  }
  
  return undefined;
}

/**
 * Format elapsed time in human-readable format
 */
export function formatElapsedTime(startTime: Date): string {
  const now = new Date();
  const elapsed = now.getTime() - startTime.getTime();
  const minutes = Math.floor(elapsed / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) {
    const remainingHours = hours % 24;
    return `${days}d ${remainingHours}h`;
  } else if (hours > 0) {
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  } else {
    return `${minutes} minutes`;
  }
}
