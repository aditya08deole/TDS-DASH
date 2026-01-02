/**
 * Report Types and Data Structures
 * 
 * Defines audit-grade, immutable report structures for:
 * - Incident Reports
 * - Operational Reports  
 * - Compliance/Regulatory Reports
 * 
 * Reports are time-anchored, traceable, and suitable for regulatory review
 */

export type ReportType = 
  | 'incident'
  | 'operational'
  | 'compliance'
  | 'shift-summary'
  | 'device-performance'
  | 'alert-analysis';

export type ReportStatus = 
  | 'draft'
  | 'finalized'
  | 'archived'
  | 'superseded';

export type ReportFormat = 
  | 'pdf'
  | 'csv'
  | 'json'
  | 'html';

export interface ReportMetadata {
  reportId: string;
  reportType: ReportType;
  reportTitle: string;
  reportStatus: ReportStatus;
  
  // Time anchoring
  generatedAt: number;
  generatedBy: string;
  timeRangeStart: number;
  timeRangeEnd: number;
  
  // Scope
  scopeDescription: string;
  includedDevices: string[];
  includedLocations: string[];
  includedIncidents: string[];
  
  // Versioning and integrity
  version: string;
  checksum?: string; // SHA-256 of report content
  digitalSignature?: string;
  
  // Audit trail
  finalizedAt?: number;
  finalizedBy?: string;
  archivedAt?: number;
  supersededBy?: string; // reportId
  
  // Access control
  accessLevel: 'public' | 'internal' | 'restricted' | 'confidential';
  authorizedRoles: string[];
  
  // Distribution
  exportedFormats: ReportFormat[];
  sharedWith: string[];
  sharedAt?: number[];
}

/**
 * Incident Report
 * Documents what happened, when, where, how system responded, who acted
 */
export interface IncidentReport {
  metadata: ReportMetadata;
  
  // Executive Summary
  executiveSummary: {
    incidentId: string;
    severity: string;
    status: string;
    detectedAt: number;
    resolvedAt?: number;
    durationMinutes?: number;
    affectedAssets: string[];
    impactDescription: string;
    rootCause?: string;
    resolutionSummary?: string;
  };
  
  // Timeline
  timeline: {
    eventId: string;
    timestamp: number;
    eventType: 'detection' | 'alert' | 'acknowledgment' | 'action' | 'escalation' | 'resolution';
    description: string;
    operator?: string;
    automatedResponse?: boolean;
  }[];
  
  // Affected Assets
  affectedAssets: {
    deviceId: string;
    deviceName: string;
    location: string;
    status: string;
    dataGapDuringIncident: boolean;
    lastReadingBefore: number;
    firstReadingAfter?: number;
  }[];
  
  // Alerts Generated
  alerts: {
    alertId: string;
    timestamp: number;
    alertType: string;
    severity: string;
    message: string;
    acknowledgedBy?: string;
    acknowledgedAt?: number;
  }[];
  
  // Operator Actions
  operatorActions: {
    actionId: string;
    timestamp: number;
    operatorId: string;
    actionType: string;
    description: string;
    outcome?: string;
  }[];
  
  // System Response
  systemResponse: {
    automatedActionsTriggered: string[];
    notificationsSent: number;
    escalationTriggered: boolean;
    gracefulDegradationActivated: boolean;
    platformHealthImpact?: string;
  };
  
  // Data Quality Context
  dataQualityContext: {
    confidenceLevel: string;
    dataAvailability: number;
    anomaliesDetected: number;
    calibrationStatus: string;
  };
  
  // Ownership and Accountability
  ownershipRecord: {
    assignedOwner?: string;
    ownershipAssignedAt?: number;
    acknowledgedBy?: string;
    acknowledgedAt?: number;
    escalatedTo?: string;
    escalatedAt?: number;
  };
  
  // Notes and Annotations
  operatorNotes: {
    noteId: string;
    timestamp: number;
    operator: string;
    category: string;
    content: string;
  }[];
  
  // Attachments
  attachments: {
    attachmentId: string;
    filename: string;
    fileType: string;
    description: string;
    attachedAt: number;
    attachedBy: string;
  }[];
}

/**
 * Operational Report
 * System health, uptime, data availability over defined period
 */
export interface OperationalReport {
  metadata: ReportMetadata;
  
  // Summary Metrics
  summary: {
    reportPeriod: string;
    totalDevices: number;
    activeDevices: number;
    inactiveDevices: number;
    totalAlerts: number;
    criticalAlerts: number;
    averageResponseTime: number;
    systemUptimePercent: number;
    dataAvailabilityPercent: number;
  };
  
  // System Health
  systemHealth: {
    timestamp: number;
    healthState: string;
    degradationMode?: string;
    pipelineStatus: {
      stage: string;
      status: string;
      latency?: number;
    }[];
    selfTestResults: {
      testName: string;
      status: string;
      lastRun: number;
    }[];
  }[];
  
  // Device Performance
  devicePerformance: {
    deviceId: string;
    deviceName: string;
    location: string;
    uptimePercent: number;
    dataPoints: number;
    missedReadings: number;
    alertsGenerated: number;
    averageReadingInterval: number;
    lastCalibration?: number;
    anomaliesDetected: number;
  }[];
  
  // Alert Analysis
  alertAnalysis: {
    alertType: string;
    count: number;
    averageSeverity: string;
    averageResponseTime: number;
    peakHours: number[];
    affectedDevices: string[];
  }[];
  
  // Data Quality Trends
  dataQualityTrends: {
    date: string;
    overallConfidence: string;
    highConfidencePercent: number;
    mediumConfidencePercent: number;
    lowConfidencePercent: number;
    dataGaps: number;
    calibrationsDue: number;
  }[];
  
  // Incident Summary
  incidentSummary: {
    totalIncidents: number;
    criticalIncidents: number;
    majorIncidents: number;
    minorIncidents: number;
    averageResolutionTime: number;
    openIncidents: number;
    escalatedIncidents: number;
  };
  
  // Shift Performance
  shiftPerformance: {
    shiftName: string;
    shiftPeriod: string;
    primaryOperator: string;
    incidentsHandled: number;
    averageResponseTime: number;
    handoverCompleted: boolean;
    notesCreated: number;
  }[];
}

/**
 * Compliance/Regulatory Report
 * Threshold adherence, policy compliance, regulatory requirements
 */
export interface ComplianceReport {
  metadata: ReportMetadata;
  
  // Regulatory Context
  regulatoryContext: {
    jurisdiction: string;
    regulatoryBody: string;
    applicableStandards: string[];
    compliancePeriod: string;
    reportingRequirement: string;
  };
  
  // Threshold Compliance
  thresholdCompliance: {
    parameterId: string;
    parameterName: string;
    unit: string;
    regulatoryLimit: number;
    limitType: 'max' | 'min' | 'range';
    
    // Measurements during period
    totalMeasurements: number;
    exceedances: number;
    exceedancePercent: number;
    maxValueObserved: number;
    minValueObserved: number;
    averageValue: number;
    
    // Exceedance details
    exceedanceEvents: {
      timestamp: number;
      deviceId: string;
      location: string;
      value: number;
      duration: number;
      actionTaken: string;
      reportedToAuthority: boolean;
    }[];
  }[];
  
  // Data Completeness
  dataCompleteness: {
    requiredDataPoints: number;
    actualDataPoints: number;
    completenessPercent: number;
    missingDataReason: {
      reason: string;
      count: number;
      justification: string;
    }[];
    
    // Regulatory requirement for data availability
    requiredAvailability: number;
    actualAvailability: number;
    compliant: boolean;
  };
  
  // Alert Response Compliance
  alertResponseCompliance: {
    criticalAlertsGenerated: number;
    criticalAlertsAcknowledgedOnTime: number;
    requiredResponseTime: number; // minutes
    averageActualResponseTime: number;
    compliant: boolean;
    
    delayedResponses: {
      alertId: string;
      timestamp: number;
      responseTime: number;
      reason: string;
    }[];
  };
  
  // Calibration Compliance
  calibrationCompliance: {
    deviceId: string;
    deviceName: string;
    requiredCalibrationInterval: number; // days
    lastCalibration: number;
    nextCalibrationDue: number;
    overdue: boolean;
    overdueBy?: number; // days
    calibrationRecords: {
      timestamp: number;
      performedBy: string;
      result: string;
      certificateNumber?: string;
    }[];
  }[];
  
  // Incident Reporting Compliance
  incidentReportingCompliance: {
    reportableIncidents: number;
    reportedToAuthority: number;
    reportedOnTime: number;
    requiredReportingTime: number; // hours
    
    lateReports: {
      incidentId: string;
      occurredAt: number;
      reportedAt?: number;
      delayHours?: number;
      reason: string;
    }[];
  };
  
  // Audit Trail Integrity
  auditTrailIntegrity: {
    totalAuditEntries: number;
    entriesWithGaps: number;
    tamperedEntries: number;
    integrityVerified: boolean;
    checksumValidated: boolean;
  };
  
  // Non-Compliance Summary
  nonComplianceSummary: {
    category: string;
    severity: 'critical' | 'major' | 'minor';
    description: string;
    occurredAt: number;
    correctiveAction: string;
    preventiveAction: string;
    status: 'open' | 'addressed' | 'closed';
  }[];
  
  // Certification
  certification: {
    certifiedBy: string;
    certifiedAt: number;
    certificationStatement: string;
    reviewedBy?: string;
    approvedBy?: string;
  };
}

/**
 * Report Generation Request
 */
export interface ReportGenerationRequest {
  reportType: ReportType;
  timeRangeStart: number;
  timeRangeEnd: number;
  
  // Scope filters
  deviceIds?: string[];
  locationIds?: string[];
  incidentIds?: string[];
  severityLevels?: string[];
  
  // Options
  includeCharts: boolean;
  includeRawData: boolean;
  formatOptions: {
    format: ReportFormat;
    pageSize?: 'A4' | 'Letter';
    orientation?: 'portrait' | 'landscape';
    includeHeader: boolean;
    includeFooter: boolean;
    includeTOC: boolean;
  };
  
  // Metadata
  requestedBy: string;
  purpose: string;
  accessLevel: ReportMetadata['accessLevel'];
}

/**
 * Report Archive Entry
 */
export interface ReportArchiveEntry {
  reportId: string;
  reportType: ReportType;
  reportTitle: string;
  generatedAt: number;
  generatedBy: string;
  status: ReportStatus;
  checksum: string;
  fileSize: number;
  storagePath: string;
  retentionUntil?: number;
  tags: string[];
}
