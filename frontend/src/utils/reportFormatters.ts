/**
 * Report Formatters
 * 
 * Converts report data structures into exportable formats:
 * - PDF-ready HTML
 * - CSV for analysis
 * - JSON for archival
 * 
 * Ensures human-readable output with proper context
 */

import {
  IncidentReport,
  OperationalReport,
  ComplianceReport,
  ReportFormat
} from './reportTypes';

/**
 * Format timestamp for human reading
 */
function formatTimestamp(timestamp: number): string {
  return new Date(timestamp).toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short'
  });
}

/**
 * Format duration in minutes to human-readable
 */
function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes.toFixed(0)} minutes`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins.toFixed(0)}m`;
}

/**
 * Incident Report PDF Formatter
 */
export function formatIncidentReportPDF(report: IncidentReport): string {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${report.metadata.reportTitle}</title>
  <style>
    @page {
      size: A4;
      margin: 2cm;
      @top-right {
        content: "Page " counter(page) " of " counter(pages);
      }
    }
    
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      line-height: 1.6;
      color: #1f2937;
      max-width: 800px;
      margin: 0 auto;
    }
    
    .header {
      border-bottom: 3px solid #dc2626;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    
    .header h1 {
      margin: 0;
      color: #dc2626;
      font-size: 28px;
    }
    
    .header .metadata {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-top: 15px;
      font-size: 13px;
      color: #6b7280;
    }
    
    .status-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
    }
    
    .status-critical { background: #fef2f2; color: #dc2626; border: 1px solid #dc2626; }
    .status-major { background: #fff7ed; color: #ea580c; border: 1px solid #ea580c; }
    .status-resolved { background: #f0fdf4; color: #15803d; border: 1px solid #15803d; }
    
    .section {
      margin: 30px 0;
      page-break-inside: avoid;
    }
    
    .section h2 {
      color: #1f2937;
      font-size: 20px;
      border-bottom: 2px solid #e5e7eb;
      padding-bottom: 8px;
      margin-bottom: 15px;
    }
    
    .executive-summary {
      background: #f9fafb;
      border-left: 4px solid #3b82f6;
      padding: 20px;
      margin: 20px 0;
    }
    
    .executive-summary h3 {
      margin-top: 0;
      color: #1e40af;
    }
    
    .info-grid {
      display: grid;
      grid-template-columns: 200px 1fr;
      gap: 10px 20px;
      margin: 15px 0;
    }
    
    .info-label {
      font-weight: 600;
      color: #6b7280;
    }
    
    .info-value {
      color: #1f2937;
    }
    
    .timeline {
      border-left: 3px solid #e5e7eb;
      padding-left: 20px;
      margin: 20px 0;
    }
    
    .timeline-event {
      position: relative;
      margin-bottom: 20px;
      padding: 15px;
      background: #fff;
      border: 1px solid #e5e7eb;
      border-radius: 6px;
    }
    
    .timeline-event::before {
      content: '';
      position: absolute;
      left: -26px;
      top: 15px;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: #3b82f6;
      border: 3px solid #fff;
    }
    
    .timeline-event-time {
      font-size: 12px;
      color: #6b7280;
      margin-bottom: 5px;
    }
    
    .timeline-event-desc {
      font-size: 14px;
      color: #1f2937;
    }
    
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 15px 0;
      font-size: 13px;
    }
    
    thead {
      background: #f9fafb;
    }
    
    th, td {
      text-align: left;
      padding: 10px;
      border: 1px solid #e5e7eb;
    }
    
    th {
      font-weight: 600;
      color: #374151;
    }
    
    .note-card {
      background: #fffbeb;
      border: 1px solid #fde68a;
      border-radius: 6px;
      padding: 12px;
      margin: 10px 0;
    }
    
    .note-header {
      font-size: 12px;
      color: #92400e;
      margin-bottom: 6px;
    }
    
    .note-content {
      font-size: 14px;
      color: #1f2937;
    }
    
    .footer {
      margin-top: 50px;
      padding-top: 20px;
      border-top: 2px solid #e5e7eb;
      font-size: 11px;
      color: #9ca3af;
      text-align: center;
    }
    
    .checksum {
      font-family: 'Courier New', monospace;
      background: #f3f4f6;
      padding: 8px;
      border-radius: 4px;
      font-size: 10px;
      word-break: break-all;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>${report.metadata.reportTitle}</h1>
    <div class="metadata">
      <div><strong>Report ID:</strong> ${report.metadata.reportId}</div>
      <div><strong>Generated:</strong> ${formatTimestamp(report.metadata.generatedAt)}</div>
      <div><strong>Generated By:</strong> ${report.metadata.generatedBy}</div>
      <div><strong>Status:</strong> <span class="status-badge status-${report.metadata.reportStatus}">${report.metadata.reportStatus}</span></div>
    </div>
  </div>
  
  <div class="executive-summary">
    <h3>Executive Summary</h3>
    <div class="info-grid">
      <div class="info-label">Incident ID:</div>
      <div class="info-value">${report.executiveSummary.incidentId}</div>
      
      <div class="info-label">Severity:</div>
      <div class="info-value">
        <span class="status-badge status-${report.executiveSummary.severity}">${report.executiveSummary.severity.toUpperCase()}</span>
      </div>
      
      <div class="info-label">Status:</div>
      <div class="info-value">${report.executiveSummary.status}</div>
      
      <div class="info-label">Detected:</div>
      <div class="info-value">${formatTimestamp(report.executiveSummary.detectedAt)}</div>
      
      ${report.executiveSummary.resolvedAt ? `
      <div class="info-label">Resolved:</div>
      <div class="info-value">${formatTimestamp(report.executiveSummary.resolvedAt)}</div>
      
      <div class="info-label">Duration:</div>
      <div class="info-value">${formatDuration(report.executiveSummary.durationMinutes || 0)}</div>
      ` : ''}
      
      <div class="info-label">Affected Assets:</div>
      <div class="info-value">${report.executiveSummary.affectedAssets.join(', ')}</div>
    </div>
    
    <div style="margin-top: 15px;">
      <div class="info-label">Impact Description:</div>
      <p>${report.executiveSummary.impactDescription}</p>
    </div>
    
    ${report.executiveSummary.rootCause ? `
    <div style="margin-top: 15px;">
      <div class="info-label">Root Cause:</div>
      <p>${report.executiveSummary.rootCause}</p>
    </div>
    ` : ''}
    
    ${report.executiveSummary.resolutionSummary ? `
    <div style="margin-top: 15px;">
      <div class="info-label">Resolution Summary:</div>
      <p>${report.executiveSummary.resolutionSummary}</p>
    </div>
    ` : ''}
  </div>
  
  <div class="section">
    <h2>Incident Timeline</h2>
    <div class="timeline">
      ${report.timeline.map(event => `
        <div class="timeline-event">
          <div class="timeline-event-time">${formatTimestamp(event.timestamp)} ${event.operator ? `• ${event.operator}` : ''}</div>
          <div class="timeline-event-desc">
            <strong>${event.eventType.toUpperCase()}:</strong> ${event.description}
            ${event.automatedResponse ? ' <em>(Automated)</em>' : ''}
          </div>
        </div>
      `).join('')}
    </div>
  </div>
  
  ${report.affectedAssets.length > 0 ? `
  <div class="section">
    <h2>Affected Assets</h2>
    <table>
      <thead>
        <tr>
          <th>Device ID</th>
          <th>Device Name</th>
          <th>Location</th>
          <th>Status</th>
          <th>Data Gap</th>
        </tr>
      </thead>
      <tbody>
        ${report.affectedAssets.map(asset => `
          <tr>
            <td>${asset.deviceId}</td>
            <td>${asset.deviceName}</td>
            <td>${asset.location}</td>
            <td>${asset.status}</td>
            <td>${asset.dataGapDuringIncident ? 'Yes' : 'No'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
  ` : ''}
  
  ${report.operatorActions.length > 0 ? `
  <div class="section">
    <h2>Operator Actions</h2>
    <table>
      <thead>
        <tr>
          <th>Time</th>
          <th>Operator</th>
          <th>Action Type</th>
          <th>Description</th>
          <th>Outcome</th>
        </tr>
      </thead>
      <tbody>
        ${report.operatorActions.map(action => `
          <tr>
            <td>${formatTimestamp(action.timestamp)}</td>
            <td>${action.operatorId}</td>
            <td>${action.actionType}</td>
            <td>${action.description}</td>
            <td>${action.outcome || '-'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>
  ` : ''}
  
  ${report.operatorNotes.length > 0 ? `
  <div class="section">
    <h2>Operator Notes</h2>
    ${report.operatorNotes.map(note => `
      <div class="note-card">
        <div class="note-header">
          ${formatTimestamp(note.timestamp)} • ${note.operator} • ${note.category}
        </div>
        <div class="note-content">${note.content}</div>
      </div>
    `).join('')}
  </div>
  ` : ''}
  
  <div class="section">
    <h2>Data Quality Context</h2>
    <div class="info-grid">
      <div class="info-label">Confidence Level:</div>
      <div class="info-value">${report.dataQualityContext.confidenceLevel}</div>
      
      <div class="info-label">Data Availability:</div>
      <div class="info-value">${(report.dataQualityContext.dataAvailability * 100).toFixed(1)}%</div>
      
      <div class="info-label">Anomalies Detected:</div>
      <div class="info-value">${report.dataQualityContext.anomaliesDetected}</div>
      
      <div class="info-label">Calibration Status:</div>
      <div class="info-value">${report.dataQualityContext.calibrationStatus}</div>
    </div>
  </div>
  
  <div class="footer">
    <p><strong>Report Verification</strong></p>
    <p>This report was generated from authoritative system records.</p>
    <p>Report Checksum: <span class="checksum">${report.metadata.checksum}</span></p>
    <p>Generated: ${formatTimestamp(report.metadata.generatedAt)} by ${report.metadata.generatedBy}</p>
    ${report.metadata.finalizedBy ? `<p>Finalized: ${formatTimestamp(report.metadata.finalizedAt!)} by ${report.metadata.finalizedBy}</p>` : ''}
  </div>
</body>
</html>
  `;
  
  return html;
}

/**
 * Incident Report CSV Formatter
 */
export function formatIncidentReportCSV(report: IncidentReport): string {
  const lines: string[] = [];
  
  // Metadata
  lines.push('INCIDENT REPORT');
  lines.push(`Report ID,${report.metadata.reportId}`);
  lines.push(`Generated,${formatTimestamp(report.metadata.generatedAt)}`);
  lines.push(`Generated By,${report.metadata.generatedBy}`);
  lines.push('');
  
  // Executive Summary
  lines.push('EXECUTIVE SUMMARY');
  lines.push(`Incident ID,${report.executiveSummary.incidentId}`);
  lines.push(`Severity,${report.executiveSummary.severity}`);
  lines.push(`Status,${report.executiveSummary.status}`);
  lines.push(`Detected,${formatTimestamp(report.executiveSummary.detectedAt)}`);
  if (report.executiveSummary.resolvedAt) {
    lines.push(`Resolved,${formatTimestamp(report.executiveSummary.resolvedAt)}`);
    lines.push(`Duration (minutes),${report.executiveSummary.durationMinutes}`);
  }
  lines.push(`Affected Assets,"${report.executiveSummary.affectedAssets.join(', ')}"`);
  lines.push(`Impact Description,"${report.executiveSummary.impactDescription}"`);
  if (report.executiveSummary.rootCause) {
    lines.push(`Root Cause,"${report.executiveSummary.rootCause}"`);
  }
  lines.push('');
  
  // Timeline
  lines.push('TIMELINE');
  lines.push('Timestamp,Event Type,Description,Operator,Automated');
  report.timeline.forEach(event => {
    lines.push(`${formatTimestamp(event.timestamp)},${event.eventType},"${event.description}",${event.operator || 'N/A'},${event.automatedResponse ? 'Yes' : 'No'}`);
  });
  lines.push('');
  
  // Affected Assets
  if (report.affectedAssets.length > 0) {
    lines.push('AFFECTED ASSETS');
    lines.push('Device ID,Device Name,Location,Status,Data Gap');
    report.affectedAssets.forEach(asset => {
      lines.push(`${asset.deviceId},${asset.deviceName},${asset.location},${asset.status},${asset.dataGapDuringIncident ? 'Yes' : 'No'}`);
    });
    lines.push('');
  }
  
  // Operator Actions
  if (report.operatorActions.length > 0) {
    lines.push('OPERATOR ACTIONS');
    lines.push('Timestamp,Operator,Action Type,Description,Outcome');
    report.operatorActions.forEach(action => {
      lines.push(`${formatTimestamp(action.timestamp)},${action.operatorId},${action.actionType},"${action.description}","${action.outcome || 'N/A'}"`);
    });
    lines.push('');
  }
  
  return lines.join('\n');
}

/**
 * Operational Report PDF Formatter
 */
export function formatOperationalReportPDF(report: OperationalReport): string {
  // Similar structure to incident report, focusing on metrics and trends
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${report.metadata.reportTitle}</title>
  <style>
    /* Reuse styles from incident report */
    body { font-family: 'Segoe UI', sans-serif; line-height: 1.6; color: #1f2937; }
    .header { border-bottom: 3px solid #3b82f6; padding-bottom: 20px; margin-bottom: 30px; }
    .header h1 { margin: 0; color: #1e40af; font-size: 28px; }
    .metrics-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin: 20px 0; }
    .metric-card { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 15px; text-align: center; }
    .metric-value { font-size: 32px; font-weight: 700; color: #1f2937; margin: 10px 0; }
    .metric-label { font-size: 13px; color: #6b7280; text-transform: uppercase; }
    table { width: 100%; border-collapse: collapse; margin: 15px 0; font-size: 13px; }
    th, td { text-align: left; padding: 10px; border: 1px solid #e5e7eb; }
    thead { background: #f9fafb; }
  </style>
</head>
<body>
  <div class="header">
    <h1>${report.metadata.reportTitle}</h1>
    <p>Report Period: ${report.summary.reportPeriod}</p>
  </div>
  
  <h2>Summary Metrics</h2>
  <div class="metrics-grid">
    <div class="metric-card">
      <div class="metric-label">Total Devices</div>
      <div class="metric-value">${report.summary.totalDevices}</div>
    </div>
    <div class="metric-card">
      <div class="metric-label">System Uptime</div>
      <div class="metric-value">${report.summary.systemUptimePercent.toFixed(1)}%</div>
    </div>
    <div class="metric-card">
      <div class="metric-label">Data Availability</div>
      <div class="metric-value">${report.summary.dataAvailabilityPercent.toFixed(1)}%</div>
    </div>
    <div class="metric-card">
      <div class="metric-label">Total Alerts</div>
      <div class="metric-value">${report.summary.totalAlerts}</div>
    </div>
    <div class="metric-card">
      <div class="metric-label">Critical Alerts</div>
      <div class="metric-value">${report.summary.criticalAlerts}</div>
    </div>
    <div class="metric-card">
      <div class="metric-label">Avg Response Time</div>
      <div class="metric-value">${report.summary.averageResponseTime.toFixed(0)}min</div>
    </div>
  </div>
  
  <h2>Device Performance</h2>
  <table>
    <thead>
      <tr>
        <th>Device</th>
        <th>Location</th>
        <th>Uptime</th>
        <th>Data Points</th>
        <th>Alerts</th>
      </tr>
    </thead>
    <tbody>
      ${report.devicePerformance.slice(0, 20).map(device => `
        <tr>
          <td>${device.deviceName}</td>
          <td>${device.location}</td>
          <td>${device.uptimePercent.toFixed(1)}%</td>
          <td>${device.dataPoints}</td>
          <td>${device.alertsGenerated}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>
</body>
</html>
  `;
}

/**
 * Compliance Report PDF Formatter
 */
export function formatComplianceReportPDF(report: ComplianceReport): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${report.metadata.reportTitle}</title>
  <style>
    body { font-family: 'Segoe UI', sans-serif; line-height: 1.6; color: #1f2937; }
    .header { border-bottom: 3px solid #7c3aed; padding-bottom: 20px; margin-bottom: 30px; }
    .header h1 { margin: 0; color: #6b21a8; font-size: 28px; }
    .compliance-badge { display: inline-block; padding: 6px 14px; border-radius: 12px; font-size: 12px; font-weight: 600; }
    .compliant { background: #f0fdf4; color: #15803d; border: 1px solid #15803d; }
    .non-compliant { background: #fef2f2; color: #dc2626; border: 1px solid #dc2626; }
    table { width: 100%; border-collapse: collapse; margin: 15px 0; font-size: 13px; }
    th, td { text-align: left; padding: 10px; border: 1px solid #e5e7eb; }
    thead { background: #f9fafb; }
    .certification { background: #eff6ff; border: 2px solid #3b82f6; border-radius: 8px; padding: 20px; margin: 30px 0; }
  </style>
</head>
<body>
  <div class="header">
    <h1>${report.metadata.reportTitle}</h1>
    <p><strong>Regulatory Body:</strong> ${report.regulatoryContext.regulatoryBody}</p>
    <p><strong>Compliance Period:</strong> ${report.regulatoryContext.compliancePeriod}</p>
  </div>
  
  <h2>Data Completeness</h2>
  <p>
    <strong>Completeness:</strong> ${report.dataCompleteness.completenessPercent.toFixed(1)}% 
    <span class="compliance-badge ${report.dataCompleteness.compliant ? 'compliant' : 'non-compliant'}">
      ${report.dataCompleteness.compliant ? 'COMPLIANT' : 'NON-COMPLIANT'}
    </span>
  </p>
  <p><strong>Required:</strong> ${report.dataCompleteness.requiredDataPoints} data points</p>
  <p><strong>Actual:</strong> ${report.dataCompleteness.actualDataPoints} data points</p>
  
  <h2>Alert Response Compliance</h2>
  <p>
    <strong>Required Response Time:</strong> ${report.alertResponseCompliance.requiredResponseTime} minutes
  </p>
  <p>
    <strong>Average Actual Response Time:</strong> ${report.alertResponseCompliance.averageActualResponseTime.toFixed(1)} minutes
    <span class="compliance-badge ${report.alertResponseCompliance.compliant ? 'compliant' : 'non-compliant'}">
      ${report.alertResponseCompliance.compliant ? 'COMPLIANT' : 'NON-COMPLIANT'}
    </span>
  </p>
  
  ${report.thresholdCompliance.length > 0 ? `
  <h2>Threshold Compliance</h2>
  <table>
    <thead>
      <tr>
        <th>Parameter</th>
        <th>Limit</th>
        <th>Exceedances</th>
        <th>Max Observed</th>
        <th>Average</th>
      </tr>
    </thead>
    <tbody>
      ${report.thresholdCompliance.map(threshold => `
        <tr>
          <td>${threshold.parameterName}</td>
          <td>${threshold.regulatoryLimit} ${threshold.unit}</td>
          <td>${threshold.exceedances} (${threshold.exceedancePercent.toFixed(1)}%)</td>
          <td>${threshold.maxValueObserved} ${threshold.unit}</td>
          <td>${threshold.averageValue.toFixed(2)} ${threshold.unit}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>
  ` : ''}
  
  <div class="certification">
    <h3>Certification</h3>
    <p>${report.certification.certificationStatement}</p>
    <p><strong>Certified By:</strong> ${report.certification.certifiedBy}</p>
    <p><strong>Certification Date:</strong> ${formatTimestamp(report.certification.certifiedAt)}</p>
    ${report.certification.approvedBy ? `<p><strong>Approved By:</strong> ${report.certification.approvedBy}</p>` : ''}
  </div>
</body>
</html>
  `;
}

/**
 * Export report to specified format
 */
export function exportReport(
  report: IncidentReport | OperationalReport | ComplianceReport,
  format: ReportFormat
): string {
  switch (format) {
    case 'pdf':
    case 'html':
      if ('executiveSummary' in report) {
        return formatIncidentReportPDF(report as IncidentReport);
      } else if ('summary' in report) {
        return formatOperationalReportPDF(report as OperationalReport);
      } else {
        return formatComplianceReportPDF(report as ComplianceReport);
      }
    
    case 'csv':
      if ('executiveSummary' in report) {
        return formatIncidentReportCSV(report as IncidentReport);
      }
      return 'CSV export not implemented for this report type';
    
    case 'json':
      return JSON.stringify(report, null, 2);
    
    default:
      return JSON.stringify(report, null, 2);
  }
}
