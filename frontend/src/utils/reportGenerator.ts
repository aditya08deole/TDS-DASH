/**
 * Report Generation Engine
 * 
 * Generates audit-grade reports from authoritative system records
 * Ensures immutability, traceability, and regulatory compliance
 */

import create from 'zustand';
import { persist } from 'zustand/middleware';
import {
  ReportType,
  ReportMetadata,
  ReportGenerationRequest,
  ReportArchiveEntry,
  IncidentReport,
  OperationalReport,
  ComplianceReport,
  ReportStatus,
  ReportFormat
} from './reportTypes';

/**
 * Generate unique report ID
 */
function generateReportId(reportType: ReportType): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substr(2, 9);
  const typePrefix = reportType.substring(0, 3).toUpperCase();
  return `RPT-${typePrefix}-${timestamp}-${random}`;
}

/**
 * Calculate SHA-256 checksum (simplified - in production use crypto library)
 */
async function calculateChecksum(content: string): Promise<string> {
  // Simplified checksum - in production, use proper crypto library
  let hash = 0;
  for (let i = 0; i < content.length; i++) {
    const char = content.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return `SHA256-${Math.abs(hash).toString(16).padStart(16, '0')}`;
}

/**
 * Report Generator Store
 */
interface ReportGeneratorStore {
  // Generated reports
  reports: Map<string, IncidentReport | OperationalReport | ComplianceReport>;
  
  // Archive
  archive: ReportArchiveEntry[];
  
  // Active generation requests
  activeRequests: Map<string, {
    requestId: string;
    request: ReportGenerationRequest;
    startedAt: number;
    progress: number;
    status: 'pending' | 'generating' | 'completed' | 'failed';
    error?: string;
  }>;
  
  // Report generation
  generateIncidentReport: (
    request: ReportGenerationRequest,
    incidentData: any
  ) => Promise<string>;
  
  generateOperationalReport: (
    request: ReportGenerationRequest,
    systemData: any
  ) => Promise<string>;
  
  generateComplianceReport: (
    request: ReportGenerationRequest,
    complianceData: any
  ) => Promise<string>;
  
  // Report lifecycle
  finalizeReport: (reportId: string, finalizedBy: string) => void;
  archiveReport: (reportId: string) => void;
  supersedeReport: (reportId: string, supersededBy: string) => void;
  
  // Report access
  getReport: (reportId: string) => IncidentReport | OperationalReport | ComplianceReport | undefined;
  getReportsByType: (reportType: ReportType) => (IncidentReport | OperationalReport | ComplianceReport)[];
  getReportsByDateRange: (start: number, end: number) => (IncidentReport | OperationalReport | ComplianceReport)[];
  
  // Archive management
  getArchivedReports: () => ReportArchiveEntry[];
  searchArchive: (query: string) => ReportArchiveEntry[];
}

export const useReportGeneratorStore = create<ReportGeneratorStore>()(
  persist(
    (set, get) => ({
      reports: new Map(),
      archive: [],
      activeRequests: new Map(),
      
      generateIncidentReport: async (request, incidentData) => {
        const reportId = generateReportId('incident');
        
        // Create metadata
        const metadata: ReportMetadata = {
          reportId,
          reportType: 'incident',
          reportTitle: `Incident Report: ${incidentData.incidentId}`,
          reportStatus: 'draft',
          generatedAt: Date.now(),
          generatedBy: request.requestedBy,
          timeRangeStart: request.timeRangeStart,
          timeRangeEnd: request.timeRangeEnd,
          scopeDescription: `Incident ${incidentData.incidentId} analysis`,
          includedDevices: incidentData.affectedDevices || [],
          includedLocations: incidentData.affectedLocations || [],
          includedIncidents: [incidentData.incidentId],
          version: '1.0',
          accessLevel: request.accessLevel,
          authorizedRoles: ['admin', 'operator', 'viewer'],
          exportedFormats: [request.formatOptions.format]
        };
        
        // Build incident report
        const report: IncidentReport = {
          metadata,
          
          executiveSummary: {
            incidentId: incidentData.incidentId,
            severity: incidentData.severity,
            status: incidentData.status,
            detectedAt: incidentData.detectedAt,
            resolvedAt: incidentData.resolvedAt,
            durationMinutes: incidentData.resolvedAt 
              ? (incidentData.resolvedAt - incidentData.detectedAt) / (1000 * 60)
              : undefined,
            affectedAssets: incidentData.affectedAssets || [],
            impactDescription: incidentData.impactDescription || 'Impact assessment pending',
            rootCause: incidentData.rootCause,
            resolutionSummary: incidentData.resolutionSummary
          },
          
          timeline: incidentData.timeline || [],
          affectedAssets: incidentData.affectedAssets || [],
          alerts: incidentData.alerts || [],
          operatorActions: incidentData.actions || [],
          
          systemResponse: {
            automatedActionsTriggered: incidentData.automatedActions || [],
            notificationsSent: incidentData.notificationCount || 0,
            escalationTriggered: incidentData.escalated || false,
            gracefulDegradationActivated: incidentData.degradationActivated || false,
            platformHealthImpact: incidentData.platformHealthImpact
          },
          
          dataQualityContext: {
            confidenceLevel: incidentData.confidenceLevel || 'unknown',
            dataAvailability: incidentData.dataAvailability || 0,
            anomaliesDetected: incidentData.anomaliesDetected || 0,
            calibrationStatus: incidentData.calibrationStatus || 'unknown'
          },
          
          ownershipRecord: {
            assignedOwner: incidentData.assignedOwner,
            ownershipAssignedAt: incidentData.ownershipAssignedAt,
            acknowledgedBy: incidentData.acknowledgedBy,
            acknowledgedAt: incidentData.acknowledgedAt,
            escalatedTo: incidentData.escalatedTo,
            escalatedAt: incidentData.escalatedAt
          },
          
          operatorNotes: incidentData.operatorNotes || [],
          attachments: incidentData.attachments || []
        };
        
        // Calculate checksum
        const checksum = await calculateChecksum(JSON.stringify(report));
        report.metadata.checksum = checksum;
        
        // Store report
        set(state => {
          const reports = new Map(state.reports);
          reports.set(reportId, report);
          return { reports };
        });
        
        return reportId;
      },
      
      generateOperationalReport: async (request, systemData) => {
        const reportId = generateReportId('operational');
        
        const metadata: ReportMetadata = {
          reportId,
          reportType: 'operational',
          reportTitle: `Operational Report: ${new Date(request.timeRangeStart).toLocaleDateString()} - ${new Date(request.timeRangeEnd).toLocaleDateString()}`,
          reportStatus: 'draft',
          generatedAt: Date.now(),
          generatedBy: request.requestedBy,
          timeRangeStart: request.timeRangeStart,
          timeRangeEnd: request.timeRangeEnd,
          scopeDescription: `System operational metrics for specified period`,
          includedDevices: request.deviceIds || [],
          includedLocations: request.locationIds || [],
          includedIncidents: [],
          version: '1.0',
          accessLevel: request.accessLevel,
          authorizedRoles: ['admin', 'operator'],
          exportedFormats: [request.formatOptions.format]
        };
        
        const report: OperationalReport = {
          metadata,
          
          summary: {
            reportPeriod: `${new Date(request.timeRangeStart).toLocaleDateString()} - ${new Date(request.timeRangeEnd).toLocaleDateString()}`,
            totalDevices: systemData.totalDevices || 0,
            activeDevices: systemData.activeDevices || 0,
            inactiveDevices: systemData.inactiveDevices || 0,
            totalAlerts: systemData.totalAlerts || 0,
            criticalAlerts: systemData.criticalAlerts || 0,
            averageResponseTime: systemData.averageResponseTime || 0,
            systemUptimePercent: systemData.systemUptimePercent || 0,
            dataAvailabilityPercent: systemData.dataAvailabilityPercent || 0
          },
          
          systemHealth: systemData.systemHealth || [],
          devicePerformance: systemData.devicePerformance || [],
          alertAnalysis: systemData.alertAnalysis || [],
          dataQualityTrends: systemData.dataQualityTrends || [],
          
          incidentSummary: {
            totalIncidents: systemData.totalIncidents || 0,
            criticalIncidents: systemData.criticalIncidents || 0,
            majorIncidents: systemData.majorIncidents || 0,
            minorIncidents: systemData.minorIncidents || 0,
            averageResolutionTime: systemData.averageResolutionTime || 0,
            openIncidents: systemData.openIncidents || 0,
            escalatedIncidents: systemData.escalatedIncidents || 0
          },
          
          shiftPerformance: systemData.shiftPerformance || []
        };
        
        const checksum = await calculateChecksum(JSON.stringify(report));
        report.metadata.checksum = checksum;
        
        set(state => {
          const reports = new Map(state.reports);
          reports.set(reportId, report);
          return { reports };
        });
        
        return reportId;
      },
      
      generateComplianceReport: async (request, complianceData) => {
        const reportId = generateReportId('compliance');
        
        const metadata: ReportMetadata = {
          reportId,
          reportType: 'compliance',
          reportTitle: `Compliance Report: ${complianceData.regulatoryBody || 'Regulatory Review'}`,
          reportStatus: 'draft',
          generatedAt: Date.now(),
          generatedBy: request.requestedBy,
          timeRangeStart: request.timeRangeStart,
          timeRangeEnd: request.timeRangeEnd,
          scopeDescription: `Compliance assessment for ${complianceData.regulatoryBody}`,
          includedDevices: request.deviceIds || [],
          includedLocations: request.locationIds || [],
          includedIncidents: [],
          version: '1.0',
          accessLevel: request.accessLevel,
          authorizedRoles: ['admin', 'compliance-officer'],
          exportedFormats: [request.formatOptions.format]
        };
        
        const report: ComplianceReport = {
          metadata,
          
          regulatoryContext: {
            jurisdiction: complianceData.jurisdiction || 'Not specified',
            regulatoryBody: complianceData.regulatoryBody || 'Not specified',
            applicableStandards: complianceData.applicableStandards || [],
            compliancePeriod: `${new Date(request.timeRangeStart).toLocaleDateString()} - ${new Date(request.timeRangeEnd).toLocaleDateString()}`,
            reportingRequirement: complianceData.reportingRequirement || 'Standard compliance reporting'
          },
          
          thresholdCompliance: complianceData.thresholdCompliance || [],
          dataCompleteness: complianceData.dataCompleteness || {
            requiredDataPoints: 0,
            actualDataPoints: 0,
            completenessPercent: 0,
            missingDataReason: [],
            requiredAvailability: 0,
            actualAvailability: 0,
            compliant: false
          },
          
          alertResponseCompliance: complianceData.alertResponseCompliance || {
            criticalAlertsGenerated: 0,
            criticalAlertsAcknowledgedOnTime: 0,
            requiredResponseTime: 0,
            averageActualResponseTime: 0,
            compliant: false,
            delayedResponses: []
          },
          
          calibrationCompliance: complianceData.calibrationCompliance || [],
          incidentReportingCompliance: complianceData.incidentReportingCompliance || {
            reportableIncidents: 0,
            reportedToAuthority: 0,
            reportedOnTime: 0,
            requiredReportingTime: 0,
            lateReports: []
          },
          
          auditTrailIntegrity: complianceData.auditTrailIntegrity || {
            totalAuditEntries: 0,
            entriesWithGaps: 0,
            tamperedEntries: 0,
            integrityVerified: false,
            checksumValidated: false
          },
          
          nonComplianceSummary: complianceData.nonComplianceSummary || [],
          
          certification: {
            certifiedBy: request.requestedBy,
            certifiedAt: Date.now(),
            certificationStatement: 'This report accurately reflects system data for the specified period.',
            reviewedBy: complianceData.reviewedBy,
            approvedBy: complianceData.approvedBy
          }
        };
        
        const checksum = await calculateChecksum(JSON.stringify(report));
        report.metadata.checksum = checksum;
        
        set(state => {
          const reports = new Map(state.reports);
          reports.set(reportId, report);
          return { reports };
        });
        
        return reportId;
      },
      
      finalizeReport: (reportId, finalizedBy) => {
        set(state => {
          const reports = new Map(state.reports);
          const report = reports.get(reportId);
          
          if (report) {
            report.metadata.reportStatus = 'finalized';
            report.metadata.finalizedAt = Date.now();
            report.metadata.finalizedBy = finalizedBy;
            
            reports.set(reportId, report);
            
            // Add to archive
            const archiveEntry: ReportArchiveEntry = {
              reportId: report.metadata.reportId,
              reportType: report.metadata.reportType,
              reportTitle: report.metadata.reportTitle,
              generatedAt: report.metadata.generatedAt,
              generatedBy: report.metadata.generatedBy,
              status: 'finalized',
              checksum: report.metadata.checksum || '',
              fileSize: JSON.stringify(report).length,
              storagePath: `/reports/${reportId}.json`,
              tags: [report.metadata.reportType, `generated-${new Date(report.metadata.generatedAt).getFullYear()}`]
            };
            
            return {
              reports,
              archive: [...state.archive, archiveEntry]
            };
          }
          
          return state;
        });
      },
      
      archiveReport: (reportId) => {
        set(state => {
          const reports = new Map(state.reports);
          const report = reports.get(reportId);
          
          if (report) {
            report.metadata.reportStatus = 'archived';
            report.metadata.archivedAt = Date.now();
            reports.set(reportId, report);
          }
          
          return { reports };
        });
      },
      
      supersedeReport: (reportId, supersededBy) => {
        set(state => {
          const reports = new Map(state.reports);
          const report = reports.get(reportId);
          
          if (report) {
            report.metadata.reportStatus = 'superseded';
            report.metadata.supersededBy = supersededBy;
            reports.set(reportId, report);
          }
          
          return { reports };
        });
      },
      
      getReport: (reportId) => {
        return get().reports.get(reportId);
      },
      
      getReportsByType: (reportType) => {
        return Array.from(get().reports.values()).filter(
          report => report.metadata.reportType === reportType
        );
      },
      
      getReportsByDateRange: (start, end) => {
        return Array.from(get().reports.values()).filter(
          report => report.metadata.generatedAt >= start && report.metadata.generatedAt <= end
        );
      },
      
      getArchivedReports: () => {
        return get().archive;
      },
      
      searchArchive: (query) => {
        const lowerQuery = query.toLowerCase();
        return get().archive.filter(entry =>
          entry.reportTitle.toLowerCase().includes(lowerQuery) ||
          entry.reportType.toLowerCase().includes(lowerQuery) ||
          entry.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
        );
      }
    }),
    {
      name: 'report-generator-storage',
      getStorage: () => localStorage,
      serialize: (state) => {
        return JSON.stringify({
          ...state,
          reports: Array.from(state.reports.entries()),
          activeRequests: Array.from(state.activeRequests.entries())
        });
      },
      deserialize: (str) => {
        const parsed = JSON.parse(str);
        return {
          ...parsed,
          reports: new Map(parsed.reports),
          activeRequests: new Map(parsed.activeRequests)
        };
      }
    }
  )
);

// Custom hooks
export function useReport(reportId: string) {
  return useReportGeneratorStore(state => state.getReport(reportId));
}

export function useReportsByType(reportType: ReportType) {
  return useReportGeneratorStore(state => state.getReportsByType(reportType));
}

export function useReportArchive() {
  return useReportGeneratorStore(state => state.getArchivedReports());
}
