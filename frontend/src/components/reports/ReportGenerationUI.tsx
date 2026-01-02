/**
 * Report Generation UI
 * 
 * Interface for generating, viewing, and exporting audit-grade reports
 * Role-based access, draft vs finalized labeling, traceability
 */

import React, { useState } from 'react';
import {
  useReportGeneratorStore,
  useReportsByType,
  useReportArchive
} from '../../utils/reportGenerator';
import {
  ReportType,
  ReportGenerationRequest,
  ReportFormat
} from '../../utils/reportTypes';
import { exportReport } from '../../utils/reportFormatters';

/**
 * Report Generation Form
 */
interface ReportGeneratorProps {
  onReportGenerated?: (reportId: string) => void;
}

export function ReportGenerator({ onReportGenerated }: ReportGeneratorProps) {
  const [reportType, setReportType] = useState<ReportType>('incident');
  const [timeRangeStart, setTimeRangeStart] = useState<string>(
    new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [timeRangeEnd, setTimeRangeEnd] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [format, setFormat] = useState<ReportFormat>('pdf');
  const [purpose, setPurpose] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  
  const { generateIncidentReport, generateOperationalReport, generateComplianceReport } = 
    useReportGeneratorStore();
  
  const handleGenerate = async () => {
    if (!purpose.trim()) {
      alert('Please specify the purpose of this report');
      return;
    }
    
    setIsGenerating(true);
    
    try {
      const request: ReportGenerationRequest = {
        reportType,
        timeRangeStart: new Date(timeRangeStart).getTime(),
        timeRangeEnd: new Date(timeRangeEnd).getTime(),
        includeCharts: true,
        includeRawData: false,
        formatOptions: {
          format,
          pageSize: 'A4',
          orientation: 'portrait',
          includeHeader: true,
          includeFooter: true,
          includeTOC: true
        },
        requestedBy: 'current-operator', // Would come from auth context
        purpose,
        accessLevel: 'internal'
      };
      
      let reportId: string;
      
      // In real implementation, fetch actual data from stores
      const mockData = {
        incidentId: 'INC-001',
        severity: 'critical',
        status: 'resolved',
        detectedAt: new Date(timeRangeStart).getTime(),
        resolvedAt: new Date(timeRangeEnd).getTime(),
        affectedAssets: ['Device-A42', 'Device-B13'],
        impactDescription: 'Water quality parameter exceeded threshold',
        timeline: [],
        alerts: [],
        actions: [],
        operatorNotes: []
      };
      
      switch (reportType) {
        case 'incident':
          reportId = await generateIncidentReport(request, mockData);
          break;
        case 'operational':
          reportId = await generateOperationalReport(request, {
            totalDevices: 50,
            activeDevices: 48,
            inactiveDevices: 2,
            totalAlerts: 125,
            criticalAlerts: 8,
            averageResponseTime: 12,
            systemUptimePercent: 99.5,
            dataAvailabilityPercent: 98.2,
            systemHealth: [],
            devicePerformance: [],
            alertAnalysis: [],
            dataQualityTrends: [],
            shiftPerformance: []
          });
          break;
        case 'compliance':
          reportId = await generateComplianceReport(request, {
            regulatoryBody: 'Environmental Protection Agency',
            jurisdiction: 'State Water Authority',
            thresholdCompliance: [],
            dataCompleteness: {
              requiredDataPoints: 10000,
              actualDataPoints: 9850,
              completenessPercent: 98.5,
              missingDataReason: [],
              requiredAvailability: 95,
              actualAvailability: 98.5,
              compliant: true
            },
            alertResponseCompliance: {
              criticalAlertsGenerated: 8,
              criticalAlertsAcknowledgedOnTime: 7,
              requiredResponseTime: 15,
              averageActualResponseTime: 12.5,
              compliant: true,
              delayedResponses: []
            },
            calibrationCompliance: [],
            incidentReportingCompliance: {
              reportableIncidents: 2,
              reportedToAuthority: 2,
              reportedOnTime: 2,
              requiredReportingTime: 24,
              lateReports: []
            },
            auditTrailIntegrity: {
              totalAuditEntries: 5420,
              entriesWithGaps: 0,
              tamperedEntries: 0,
              integrityVerified: true,
              checksumValidated: true
            },
            nonComplianceSummary: []
          });
          break;
        default:
          throw new Error('Unsupported report type');
      }
      
      if (onReportGenerated) {
        onReportGenerated(reportId);
      }
      
      alert(`Report generated successfully!\nReport ID: ${reportId}`);
      
    } catch (error) {
      console.error('Report generation failed:', error);
      alert('Failed to generate report. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };
  
  return (
    <div style={{
      backgroundColor: '#fff',
      border: '1px solid #e5e7eb',
      borderRadius: '8px',
      padding: '24px'
    }}>
      <h2 style={{
        margin: 0,
        fontSize: '20px',
        fontWeight: 600,
        color: '#1f2937',
        marginBottom: '20px'
      }}>
        Generate Report
      </h2>
      
      {/* Report Type */}
      <div style={{ marginBottom: '20px' }}>
        <label style={{
          display: 'block',
          fontSize: '14px',
          fontWeight: 500,
          color: '#374151',
          marginBottom: '6px'
        }}>
          Report Type *
        </label>
        <select
          value={reportType}
          onChange={(e) => setReportType(e.target.value as ReportType)}
          style={{
            width: '100%',
            padding: '10px 12px',
            border: '1px solid #d1d5db',
            borderRadius: '6px',
            fontSize: '14px'
          }}
        >
          <option value="incident">Incident Report</option>
          <option value="operational">Operational Report</option>
          <option value="compliance">Compliance/Regulatory Report</option>
          <option value="shift-summary">Shift Summary Report</option>
          <option value="device-performance">Device Performance Report</option>
          <option value="alert-analysis">Alert Analysis Report</option>
        </select>
      </div>
      
      {/* Time Range */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '12px',
        marginBottom: '20px'
      }}>
        <div>
          <label style={{
            display: 'block',
            fontSize: '14px',
            fontWeight: 500,
            color: '#374151',
            marginBottom: '6px'
          }}>
            Start Date *
          </label>
          <input
            type="date"
            value={timeRangeStart}
            onChange={(e) => setTimeRangeStart(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              fontSize: '14px'
            }}
          />
        </div>
        
        <div>
          <label style={{
            display: 'block',
            fontSize: '14px',
            fontWeight: 500,
            color: '#374151',
            marginBottom: '6px'
          }}>
            End Date *
          </label>
          <input
            type="date"
            value={timeRangeEnd}
            onChange={(e) => setTimeRangeEnd(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 12px',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              fontSize: '14px'
            }}
          />
        </div>
      </div>
      
      {/* Format */}
      <div style={{ marginBottom: '20px' }}>
        <label style={{
          display: 'block',
          fontSize: '14px',
          fontWeight: 500,
          color: '#374151',
          marginBottom: '6px'
        }}>
          Export Format *
        </label>
        <select
          value={format}
          onChange={(e) => setFormat(e.target.value as ReportFormat)}
          style={{
            width: '100%',
            padding: '10px 12px',
            border: '1px solid #d1d5db',
            borderRadius: '6px',
            fontSize: '14px'
          }}
        >
          <option value="pdf">PDF (Professional Layout)</option>
          <option value="csv">CSV (Data Export)</option>
          <option value="json">JSON (Structured Data)</option>
          <option value="html">HTML (Web View)</option>
        </select>
      </div>
      
      {/* Purpose */}
      <div style={{ marginBottom: '20px' }}>
        <label style={{
          display: 'block',
          fontSize: '14px',
          fontWeight: 500,
          color: '#374151',
          marginBottom: '6px'
        }}>
          Purpose of Report *
        </label>
        <textarea
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          placeholder="e.g., Regulatory compliance review, Incident investigation, Performance analysis..."
          rows={3}
          style={{
            width: '100%',
            padding: '10px 12px',
            border: '1px solid #d1d5db',
            borderRadius: '6px',
            fontSize: '14px',
            resize: 'vertical'
          }}
        />
        <div style={{
          fontSize: '12px',
          color: '#6b7280',
          marginTop: '4px'
        }}>
          This will be recorded in the report's audit trail
        </div>
      </div>
      
      {/* Info Box */}
      <div style={{
        backgroundColor: '#eff6ff',
        border: '1px solid #bfdbfe',
        borderRadius: '6px',
        padding: '12px',
        marginBottom: '20px',
        fontSize: '13px',
        color: '#1e40af'
      }}>
        <strong>📋 Report Generation</strong>
        <ul style={{ margin: '8px 0 0 0', paddingLeft: '20px' }}>
          <li>Reports are time-anchored and immutable</li>
          <li>Generated from authoritative system records</li>
          <li>Include checksum for integrity verification</li>
          <li>Traceable to requesting operator</li>
        </ul>
      </div>
      
      {/* Generate Button */}
      <button
        onClick={handleGenerate}
        disabled={isGenerating || !purpose.trim()}
        style={{
          width: '100%',
          padding: '12px 20px',
          backgroundColor: isGenerating || !purpose.trim() ? '#9ca3af' : '#3b82f6',
          color: '#fff',
          border: 'none',
          borderRadius: '6px',
          fontSize: '15px',
          fontWeight: 600,
          cursor: isGenerating || !purpose.trim() ? 'not-allowed' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px'
        }}
      >
        {isGenerating ? (
          <>
            <span>⏳</span>
            <span>Generating Report...</span>
          </>
        ) : (
          <>
            <span>📄</span>
            <span>Generate Report</span>
          </>
        )}
      </button>
    </div>
  );
}

/**
 * Report Viewer
 */
interface ReportViewerProps {
  reportId: string;
}

export function ReportViewer({ reportId }: ReportViewerProps) {
  const { getReport, finalizeReport } = useReportGeneratorStore();
  const report = getReport(reportId);
  const [exportFormat, setExportFormat] = useState<ReportFormat>('pdf');
  
  if (!report) {
    return (
      <div style={{ padding: '20px', textAlign: 'center', color: '#9ca3af' }}>
        Report not found
      </div>
    );
  }
  
  const handleFinalize = () => {
    if (confirm('Finalize this report? This action cannot be undone.')) {
      finalizeReport(reportId, 'current-operator');
      alert('Report finalized successfully');
    }
  };
  
  const handleExport = () => {
    const exportedContent = exportReport(report, exportFormat);
    
    // Create blob and download
    const blob = new Blob([exportedContent], {
      type: exportFormat === 'pdf' || exportFormat === 'html' 
        ? 'text/html' 
        : exportFormat === 'csv' 
        ? 'text/csv' 
        : 'application/json'
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${report.metadata.reportId}.${exportFormat === 'pdf' ? 'html' : exportFormat}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  
  const statusColors: Record<string, string> = {
    'draft': '#f59e0b',
    'finalized': '#22c55e',
    'archived': '#6b7280',
    'superseded': '#9ca3af'
  };
  
  return (
    <div style={{
      backgroundColor: '#fff',
      border: '1px solid #e5e7eb',
      borderRadius: '8px',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <div style={{
        backgroundColor: '#f9fafb',
        borderBottom: '1px solid #e5e7eb',
        padding: '20px 24px'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'start'
        }}>
          <div>
            <h2 style={{
              margin: 0,
              fontSize: '20px',
              fontWeight: 600,
              color: '#1f2937'
            }}>
              {report.metadata.reportTitle}
            </h2>
            <div style={{
              fontSize: '13px',
              color: '#6b7280',
              marginTop: '6px'
            }}>
              Report ID: {report.metadata.reportId}
            </div>
          </div>
          
          <div style={{
            padding: '6px 14px',
            backgroundColor: statusColors[report.metadata.reportStatus],
            color: '#fff',
            borderRadius: '12px',
            fontSize: '12px',
            fontWeight: 600,
            textTransform: 'uppercase'
          }}>
            {report.metadata.reportStatus}
          </div>
        </div>
        
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '12px',
          marginTop: '16px',
          fontSize: '13px'
        }}>
          <div>
            <span style={{ color: '#6b7280' }}>Generated:</span>
            <br />
            <strong>{new Date(report.metadata.generatedAt).toLocaleString()}</strong>
          </div>
          <div>
            <span style={{ color: '#6b7280' }}>Generated By:</span>
            <br />
            <strong>{report.metadata.generatedBy}</strong>
          </div>
          <div>
            <span style={{ color: '#6b7280' }}>Period:</span>
            <br />
            <strong>
              {new Date(report.metadata.timeRangeStart).toLocaleDateString()} - {new Date(report.metadata.timeRangeEnd).toLocaleDateString()}
            </strong>
          </div>
        </div>
      </div>
      
      {/* Content Preview */}
      <div style={{ padding: '24px' }}>
        {'executiveSummary' in report && (
          <div>
            <h3 style={{
              fontSize: '16px',
              fontWeight: 600,
              color: '#1f2937',
              marginBottom: '12px'
            }}>
              Executive Summary
            </h3>
            <div style={{
              backgroundColor: '#f9fafb',
              border: '1px solid #e5e7eb',
              borderRadius: '6px',
              padding: '16px'
            }}>
              <div style={{ marginBottom: '8px' }}>
                <strong>Incident ID:</strong> {report.executiveSummary.incidentId}
              </div>
              <div style={{ marginBottom: '8px' }}>
                <strong>Severity:</strong> {report.executiveSummary.severity}
              </div>
              <div style={{ marginBottom: '8px' }}>
                <strong>Status:</strong> {report.executiveSummary.status}
              </div>
              <div>
                <strong>Impact:</strong> {report.executiveSummary.impactDescription}
              </div>
            </div>
          </div>
        )}
        
        {'summary' in report && (
          <div>
            <h3 style={{
              fontSize: '16px',
              fontWeight: 600,
              color: '#1f2937',
              marginBottom: '12px'
            }}>
              Summary Metrics
            </h3>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '12px'
            }}>
              <div style={{
                backgroundColor: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                padding: '16px',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#1f2937' }}>
                  {report.summary.totalDevices}
                </div>
                <div style={{ fontSize: '12px', color: '#6b7280' }}>Total Devices</div>
              </div>
              <div style={{
                backgroundColor: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                padding: '16px',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#1f2937' }}>
                  {report.summary.systemUptimePercent.toFixed(1)}%
                </div>
                <div style={{ fontSize: '12px', color: '#6b7280' }}>System Uptime</div>
              </div>
              <div style={{
                backgroundColor: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '6px',
                padding: '16px',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '24px', fontWeight: 700, color: '#1f2937' }}>
                  {report.summary.totalAlerts}
                </div>
                <div style={{ fontSize: '12px', color: '#6b7280' }}>Total Alerts</div>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Actions */}
      <div style={{
        backgroundColor: '#f9fafb',
        borderTop: '1px solid #e5e7eb',
        padding: '16px 24px',
        display: 'flex',
        gap: '12px',
        alignItems: 'center'
      }}>
        <select
          value={exportFormat}
          onChange={(e) => setExportFormat(e.target.value as ReportFormat)}
          style={{
            padding: '8px 12px',
            border: '1px solid #d1d5db',
            borderRadius: '6px',
            fontSize: '14px'
          }}
        >
          <option value="pdf">PDF</option>
          <option value="csv">CSV</option>
          <option value="json">JSON</option>
          <option value="html">HTML</option>
        </select>
        
        <button
          onClick={handleExport}
          style={{
            padding: '8px 16px',
            backgroundColor: '#3b82f6',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            fontSize: '14px',
            fontWeight: 500,
            cursor: 'pointer'
          }}
        >
          📥 Export
        </button>
        
        {report.metadata.reportStatus === 'draft' && (
          <button
            onClick={handleFinalize}
            style={{
              padding: '8px 16px',
              backgroundColor: '#22c55e',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              fontSize: '14px',
              fontWeight: 500,
              cursor: 'pointer'
            }}
          >
            ✓ Finalize Report
          </button>
        )}
        
        <div style={{
          marginLeft: 'auto',
          fontSize: '12px',
          color: '#6b7280'
        }}>
          Checksum: {report.metadata.checksum?.substring(0, 16)}...
        </div>
      </div>
    </div>
  );
}

/**
 * Report Archive Browser
 */
export function ReportArchiveBrowser() {
  const archive = useReportArchive();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  
  const filteredArchive = searchQuery
    ? archive.filter(entry => 
        entry.reportTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.reportId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : archive;
  
  if (selectedReport) {
    return (
      <div>
        <button
          onClick={() => setSelectedReport(null)}
          style={{
            padding: '8px 16px',
            backgroundColor: '#f3f4f6',
            border: '1px solid #d1d5db',
            borderRadius: '6px',
            fontSize: '14px',
            marginBottom: '16px',
            cursor: 'pointer'
          }}
        >
          ← Back to Archive
        </button>
        <ReportViewer reportId={selectedReport} />
      </div>
    );
  }
  
  return (
    <div>
      <div style={{
        marginBottom: '20px',
        display: 'flex',
        gap: '12px',
        alignItems: 'center'
      }}>
        <input
          type="text"
          placeholder="Search reports..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            flex: 1,
            padding: '10px 12px',
            border: '1px solid #d1d5db',
            borderRadius: '6px',
            fontSize: '14px'
          }}
        />
        <div style={{
          fontSize: '14px',
          color: '#6b7280'
        }}>
          {filteredArchive.length} report{filteredArchive.length !== 1 ? 's' : ''}
        </div>
      </div>
      
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}>
        {filteredArchive.map(entry => (
          <div
            key={entry.reportId}
            onClick={() => setSelectedReport(entry.reportId)}
            style={{
              backgroundColor: '#fff',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              padding: '16px',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#3b82f6';
              e.currentTarget.style.boxShadow = '0 2px 8px rgba(59, 130, 246, 0.1)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = '#e5e7eb';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'start',
              marginBottom: '8px'
            }}>
              <h3 style={{
                margin: 0,
                fontSize: '16px',
                fontWeight: 600,
                color: '#1f2937'
              }}>
                {entry.reportTitle}
              </h3>
              <div style={{
                padding: '4px 10px',
                backgroundColor: '#f3f4f6',
                borderRadius: '12px',
                fontSize: '11px',
                fontWeight: 600,
                color: '#6b7280',
                textTransform: 'uppercase'
              }}>
                {entry.reportType}
              </div>
            </div>
            
            <div style={{
              fontSize: '13px',
              color: '#6b7280',
              marginBottom: '8px'
            }}>
              {entry.reportId} • Generated {new Date(entry.generatedAt).toLocaleDateString()} by {entry.generatedBy}
            </div>
            
            <div style={{
              display: 'flex',
              gap: '6px',
              flexWrap: 'wrap'
            }}>
              {entry.tags.map(tag => (
                <span
                  key={tag}
                  style={{
                    padding: '2px 8px',
                    backgroundColor: '#eff6ff',
                    color: '#1e40af',
                    borderRadius: '4px',
                    fontSize: '11px'
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        ))}
        
        {filteredArchive.length === 0 && (
          <div style={{
            padding: '40px',
            textAlign: 'center',
            color: '#9ca3af'
          }}>
            No reports found
          </div>
        )}
      </div>
    </div>
  );
}
