/**
 * Language Adaptation System
 * 
 * Translates technical/operational language to audience-appropriate framing
 * Ensures consistent but contextually appropriate communication
 * 
 * Language Tones:
 * - Technical: Operators (precise, detailed, actionable)
 * - Professional: Decision-makers (clear, outcome-focused, concise)
 * - Public: External viewers (calm, transparent, reassuring, non-alarming)
 */

import { StakeholderRole, getLanguageTone } from './stakeholderRoles';
import { SystemHealthStatus } from './dataAggregation';

export type LanguageTone = 'technical' | 'professional' | 'public';

/**
 * Status descriptors by language tone
 */
const STATUS_LANGUAGE: Record<string, Record<LanguageTone, string>> = {
  // System health
  healthy: {
    technical: 'All systems operational',
    professional: 'System operating normally',
    public: 'Everything is working as expected'
  },
  degraded: {
    technical: 'Performance degraded - non-critical issues detected',
    professional: 'Minor service disruptions detected',
    public: 'System is working with minor issues being addressed'
  },
  impaired: {
    technical: 'System impaired - multiple active incidents',
    professional: 'Service quality reduced',
    public: 'We are aware of some issues and working to resolve them'
  },
  critical: {
    technical: 'CRITICAL - immediate attention required',
    professional: 'Critical service disruption',
    public: 'We are experiencing service issues and working to restore normal operation'
  },
  
  // Incident severity
  minor: {
    technical: 'Minor incident - monitoring',
    professional: 'Low-impact issue',
    public: 'Minor issue being monitored'
  },
  major: {
    technical: 'Major incident - active response',
    professional: 'Significant service impact',
    public: 'Service disruption affecting some areas'
  },
  critical_incident: {
    technical: 'Critical incident - all resources engaged',
    professional: 'Critical service failure',
    public: 'Major service disruption - restoration in progress'
  },
  
  // Device status
  online: {
    technical: 'Device online - normal operation',
    professional: 'Operational',
    public: 'Working normally'
  },
  offline: {
    technical: 'Device offline - no communication',
    professional: 'Not operational',
    public: 'Temporarily unavailable'
  },
  degraded_device: {
    technical: 'Device degraded - partial functionality',
    professional: 'Operating with reduced capability',
    public: 'Working with reduced functionality'
  },
  maintenance: {
    technical: 'Device in maintenance mode',
    professional: 'Scheduled maintenance',
    public: 'Undergoing planned maintenance'
  },
  
  // Trends
  increasing: {
    technical: 'Incident rate increasing',
    professional: 'Rising issue frequency',
    public: 'We are seeing an increase in issues'
  },
  stable: {
    technical: 'Stable incident rate',
    professional: 'Consistent service level',
    public: 'Conditions are stable'
  },
  decreasing: {
    technical: 'Incident rate decreasing',
    professional: 'Improving service level',
    public: 'Conditions are improving'
  },
  
  // Metric status
  within_range: {
    technical: 'Metrics within normal operating parameters',
    professional: 'Performance metrics normal',
    public: 'All measurements are within normal range'
  },
  outside_range: {
    technical: 'Metrics outside normal parameters - investigating',
    professional: 'Performance anomaly detected',
    public: 'We are monitoring some measurements that are outside normal range'
  },
  
  // Time expressions
  just_now: {
    technical: 'Just now',
    professional: 'Moments ago',
    public: 'Just now'
  },
  minutes_ago: {
    technical: '{n} minutes ago',
    professional: '{n} minutes ago',
    public: 'A few minutes ago'
  },
  hours_ago: {
    technical: '{n} hours ago',
    professional: '{n} hours ago',
    public: 'Earlier today'
  }
};

/**
 * Get status description in appropriate language
 */
export function getStatusDescription(
  statusKey: string,
  tone?: LanguageTone,
  replacements?: Record<string, string>
): string {
  const actualTone = tone || getLanguageTone();
  const language = STATUS_LANGUAGE[statusKey];
  
  if (!language) {
    console.warn(`[Language] Unknown status key: ${statusKey}`);
    return statusKey;
  }
  
  let description = language[actualTone] || language.technical;
  
  // Apply replacements
  if (replacements) {
    Object.entries(replacements).forEach(([key, value]) => {
      description = description.replace(`{${key}}`, value);
    });
  }
  
  return description;
}

/**
 * Describe system health in appropriate language
 */
export function describeSystemHealth(
  health: SystemHealthStatus,
  role: StakeholderRole
): {
  summary: string;
  details: string[];
  actionable: boolean;
} {
  const tone = getLanguageTone(role);
  const summary = getStatusDescription(health.overall, tone);
  const details: string[] = [];
  
  switch (tone) {
    case 'technical':
      details.push(`${health.incidents.active} active incidents (${health.incidents.critical} critical)`);
      details.push(`${health.devices.total} devices, ${health.devices.availabilityPercent}% available`);
      if (health.confidence < 100) {
        details.push(`Data confidence: ${health.confidence}%`);
      }
      return { summary, details, actionable: true };
    
    case 'professional':
      if (health.incidents.active > 0) {
        details.push(`${health.incidents.active} active issue${health.incidents.active > 1 ? 's' : ''}`);
      }
      details.push(`System availability: ${health.devices.availabilityPercent}%`);
      return { summary, details, actionable: false };
    
    case 'public':
      if (health.overall === 'critical' || health.overall === 'impaired') {
        details.push('Our team is actively working to resolve these issues');
        details.push('Service may be affected in some areas');
      } else if (health.overall === 'degraded') {
        details.push('Minor issues are being addressed');
      } else {
        details.push('All systems are operating normally');
      }
      return { summary, details, actionable: false };
    
    default:
      return { summary, details: [], actionable: false };
  }
}

/**
 * Format incident description for role
 */
export function formatIncidentDescription(
  description: string,
  severity: 'minor' | 'major' | 'critical',
  role: StakeholderRole
): string {
  const tone = getLanguageTone(role);
  
  switch (tone) {
    case 'technical':
      // Keep full technical description
      return description;
    
    case 'professional':
      // Slightly simplified but specific
      if (description.length > 150) {
        return description.substring(0, 147) + '...';
      }
      return description;
    
    case 'public':
      // Generalized, non-alarming
      const publicDescriptions = {
        critical: 'A service disruption is affecting normal operations',
        major: 'A service issue is impacting some areas',
        minor: 'A minor issue is being monitored'
      };
      return publicDescriptions[severity];
    
    default:
      return description;
  }
}

/**
 * Format time ago in appropriate language
 */
export function formatTimeAgo(
  timestamp: number,
  tone?: LanguageTone
): string {
  const actualTone = tone || getLanguageTone();
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  
  if (seconds < 60) {
    return getStatusDescription('just_now', actualTone);
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    if (actualTone === 'public' && minutes > 10) {
      return getStatusDescription('minutes_ago', actualTone);
    }
    return getStatusDescription('minutes_ago', actualTone, { n: minutes.toString() });
  } else if (seconds < 86400) {
    const hours = Math.floor(seconds / 3600);
    if (actualTone === 'public') {
      return getStatusDescription('hours_ago', actualTone);
    }
    return getStatusDescription('hours_ago', actualTone, { n: hours.toString() });
  } else {
    const days = Math.floor(seconds / 86400);
    return `${days} day${days > 1 ? 's' : ''} ago`;
  }
}

/**
 * Format availability percentage with appropriate precision
 */
export function formatAvailability(
  percent: number,
  tone?: LanguageTone
): string {
  const actualTone = tone || getLanguageTone();
  
  switch (actualTone) {
    case 'technical':
      return `${percent.toFixed(2)}%`;
    
    case 'professional':
      return `${Math.round(percent * 10) / 10}%`;
    
    case 'public':
      if (percent >= 99) {
        return 'near 100%';
      } else if (percent >= 95) {
        return 'over 95%';
      } else if (percent >= 90) {
        return 'approximately 90%';
      } else {
        return 'reduced availability';
      }
    
    default:
      return `${percent}%`;
  }
}

/**
 * Generate call-to-action text based on role and context
 */
export function getCallToAction(
  context: 'incident' | 'alert' | 'maintenance' | 'update',
  role: StakeholderRole
): string | null {
  const tone = getLanguageTone(role);
  
  if (tone === 'public') {
    // Public viewers don't get action prompts
    return null;
  }
  
  const actions = {
    incident: {
      technical: 'Review and acknowledge incident',
      professional: 'View incident details'
    },
    alert: {
      technical: 'Acknowledge alert',
      professional: 'Review alert'
    },
    maintenance: {
      technical: 'View maintenance schedule',
      professional: 'View planned maintenance'
    },
    update: {
      technical: 'Apply system update',
      professional: 'Review system update'
    }
  };
  
  return actions[context][tone as 'technical' | 'professional'];
}

/**
 * Format metric value with appropriate detail level
 */
export function formatMetricValue(
  value: number,
  unit: string,
  tone?: LanguageTone
): string {
  const actualTone = tone || getLanguageTone();
  
  switch (actualTone) {
    case 'technical':
      return `${value.toFixed(2)} ${unit}`;
    
    case 'professional':
      return `${Math.round(value * 10) / 10} ${unit}`;
    
    case 'public':
      // Round to nearest integer for public
      return `${Math.round(value)} ${unit}`;
    
    default:
      return `${value} ${unit}`;
  }
}

/**
 * Get severity label appropriate for audience
 */
export function getSeverityLabel(
  severity: 'minor' | 'major' | 'critical',
  tone?: LanguageTone
): string {
  const actualTone = tone || getLanguageTone();
  
  const labels = {
    minor: {
      technical: 'MINOR',
      professional: 'Low Impact',
      public: 'Minor'
    },
    major: {
      technical: 'MAJOR',
      professional: 'Significant',
      public: 'Service Impact'
    },
    critical: {
      technical: 'CRITICAL',
      professional: 'Critical',
      public: 'Major Impact'
    }
  };
  
  return labels[severity][actualTone];
}

/**
 * Generate appropriate section titles
 */
export function getSectionTitle(
  section: 'incidents' | 'devices' | 'metrics' | 'alerts' | 'status',
  tone?: LanguageTone
): string {
  const actualTone = tone || getLanguageTone();
  
  const titles = {
    incidents: {
      technical: 'Active Incidents',
      professional: 'Current Issues',
      public: 'Service Status'
    },
    devices: {
      technical: 'Device Status',
      professional: 'System Components',
      public: 'System Status'
    },
    metrics: {
      technical: 'Performance Metrics',
      professional: 'System Performance',
      public: 'System Indicators'
    },
    alerts: {
      technical: 'System Alerts',
      professional: 'Notifications',
      public: 'Updates'
    },
    status: {
      technical: 'System Status',
      professional: 'Overall Status',
      public: 'Current Status'
    }
  };
  
  return titles[section][actualTone];
}

/**
 * Generate help text for UI elements
 */
export function getHelpText(
  element: 'availability' | 'confidence' | 'trend' | 'incident_count',
  tone?: LanguageTone
): string {
  const actualTone = tone || getLanguageTone();
  
  const helpTexts = {
    availability: {
      technical: 'Percentage of devices reporting online status over last 24 hours',
      professional: 'System availability over the past day',
      public: 'How reliably the system has been working'
    },
    confidence: {
      technical: 'Data confidence score based on sensor reliability and freshness',
      professional: 'Reliability of current data',
      public: 'How current this information is'
    },
    trend: {
      technical: 'Incident rate trend compared to previous time period',
      professional: 'Direction of service quality change',
      public: 'Whether conditions are improving or not'
    },
    incident_count: {
      technical: 'Number of unresolved incidents requiring operator attention',
      professional: 'Active service issues',
      public: 'Issues currently being addressed'
    }
  };
  
  return helpTexts[element][actualTone];
}
