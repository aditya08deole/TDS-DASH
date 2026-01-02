/**
 * Readiness Dashboard
 * 
 * Displays government/industry readiness assessment results
 * and tracks deployment preparation progress.
 */

import React, { useState, useEffect } from 'react';
import {
  Shield, AlertTriangle, CheckCircle, XCircle, Clock,
  FileText, Users, Settings, Activity, TrendingUp,
  AlertOctagon, ChevronRight, ChevronDown
} from 'lucide-react';
import { performReadinessAssessment } from '../utils/readinessAssessment';
import { ReadinessAssessment, ReadinessDimension, ReadinessIssue } from '../types/readiness';

export const ReadinessDashboard: React.FC = () => {
  const [assessment, setAssessment] = useState<ReadinessAssessment | null>(null);
  const [expandedDimension, setExpandedDimension] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    // Perform assessment on mount
    const result = performReadinessAssessment('System Administrator');
    setAssessment(result);
    setLoading(false);
  }, []);
  
  if (loading || !assessment) {
    return <div style={{ padding: '24px' }}>Loading assessment...</div>;
  }
  
  return (
    <div style={{
      padding: '24px',
      maxWidth: '1400px',
      margin: '0 auto'
    }}>
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{
          fontSize: '28px',
          fontWeight: 700,
          color: 'var(--text-primary)',
          marginBottom: '8px'
        }}>
          Government & Industry Readiness Assessment
        </h1>
        <div style={{
          fontSize: '14px',
          color: 'var(--text-secondary)'
        }}>
          Evaluated {assessment.assessmentDate.toLocaleString()} by {assessment.assessedBy}
        </div>
      </div>
      
      {/* Overall Score Card */}
      <div style={{
        padding: '24px',
        backgroundColor: getStatusColor(assessment.status).bg,
        border: `2px solid ${getStatusColor(assessment.status).border}`,
        borderRadius: '12px',
        marginBottom: '24px'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <div style={{
              fontSize: '48px',
              fontWeight: 700,
              color: getStatusColor(assessment.status).color,
              marginBottom: '8px'
            }}>
              {assessment.overallScore}%
            </div>
            <div style={{
              fontSize: '20px',
              fontWeight: 600,
              color: 'var(--text-primary)',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              {assessment.status.replace('-', ' ')}
            </div>
          </div>
          
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            alignItems: 'flex-end'
          }}>
            <StatusBadge
              label="Deployment Ready"
              value={assessment.institutionalApproval.isReady}
            />
            <StatusBadge
              label="Sign-off Ready"
              value={assessment.institutionalApproval.signOffReadiness}
            />
          </div>
        </div>
        
        {/* Blockers Alert */}
        {assessment.deploymentBlockers.length > 0 && (
          <div style={{
            marginTop: '16px',
            padding: '12px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '8px'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '8px'
            }}>
              <AlertOctagon size={18} color="#dc2626" />
              <span style={{
                fontSize: '14px',
                fontWeight: 700,
                color: '#991b1b'
              }}>
                {assessment.deploymentBlockers.length} Deployment Blockers
              </span>
            </div>
            <ul style={{ margin: 0, paddingLeft: '20px' }}>
              {assessment.deploymentBlockers.map((blocker, i) => (
                <li key={i} style={{ fontSize: '13px', color: '#991b1b' }}>
                  {blocker}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      
      {/* Dimensions Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
        gap: '16px',
        marginBottom: '24px'
      }}>
        {assessment.dimensions.map(dimension => (
          <DimensionCard
            key={dimension.name}
            dimension={dimension}
            expanded={expandedDimension === dimension.name}
            onToggle={() => setExpandedDimension(
              expandedDimension === dimension.name ? null : dimension.name
            )}
          />
        ))}
      </div>
      
      {/* Critical Issues */}
      {assessment.criticalIssues.length > 0 && (
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{
            fontSize: '18px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            marginBottom: '16px'
          }}>
            Critical Issues Requiring Immediate Attention
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {assessment.criticalIssues.map(issue => (
              <IssueCard key={issue.id} issue={issue} />
            ))}
          </div>
        </div>
      )}
      
      {/* Recommendations */}
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{
          fontSize: '18px',
          fontWeight: 600,
          color: 'var(--text-primary)',
          marginBottom: '16px'
        }}>
          Priority Recommendations
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {assessment.recommendations.slice(0, 5).map(rec => (
            <RecommendationCard key={rec.id} recommendation={rec} />
          ))}
        </div>
      </div>
      
      {/* Institutional Approval Status */}
      <div style={{
        padding: '20px',
        backgroundColor: 'var(--surface-elevated)',
        border: '1px solid var(--border-light)',
        borderRadius: '12px'
      }}>
        <h2 style={{
          fontSize: '18px',
          fontWeight: 600,
          color: 'var(--text-primary)',
          marginBottom: '16px'
        }}>
          Institutional Approval Criteria
        </h2>
        
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '12px',
          marginBottom: '16px'
        }}>
          {assessment.institutionalApproval.approvalCriteriaMet.map((criterion, i) => (
            <div
              key={i}
              style={{
                padding: '12px',
                backgroundColor: criterion.met ? '#f0fdf4' : '#fef2f2',
                border: `1px solid ${criterion.met ? '#bbf7d0' : '#fecaca'}`,
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px'
              }}
            >
              {criterion.met ? (
                <CheckCircle size={16} color="#16a34a" style={{ flexShrink: 0, marginTop: '2px' }} />
              ) : (
                <XCircle size={16} color="#dc2626" style={{ flexShrink: 0, marginTop: '2px' }} />
              )}
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  color: criterion.met ? '#166534' : '#991b1b',
                  marginBottom: '4px'
                }}>
                  {criterion.criterion}
                </div>
                <div style={{
                  fontSize: '11px',
                  color: criterion.met ? '#15803d' : '#b91c1c'
                }}>
                  {criterion.evidence}
                </div>
              </div>
            </div>
          ))}
        </div>
        
        <div style={{
          padding: '12px',
          backgroundColor: 'var(--surface)',
          borderRadius: '8px',
          fontSize: '13px',
          color: 'var(--text-secondary)'
        }}>
          {assessment.institutionalApproval.reviewNotes}
        </div>
      </div>
    </div>
  );
};

const DimensionCard: React.FC<{
  dimension: ReadinessDimension;
  expanded: boolean;
  onToggle: () => void;
}> = ({ dimension, expanded, onToggle }) => {
  const statusConfig = getStatusConfig(dimension.status);
  
  return (
    <div style={{
      padding: '16px',
      backgroundColor: 'var(--surface-elevated)',
      border: `1px solid ${statusConfig.borderColor}`,
      borderRadius: '8px'
    }}>
      <button
        onClick={onToggle}
        style={{
          width: '100%',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: 'transparent',
          border: 'none',
          cursor: 'pointer',
          padding: 0,
          marginBottom: expanded ? '12px' : 0
        }}
      >
        <div style={{ textAlign: 'left' }}>
          <div style={{
            fontSize: '16px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            marginBottom: '4px'
          }}>
            {dimension.name}
          </div>
          <div style={{
            fontSize: '12px',
            color: 'var(--text-secondary)'
          }}>
            Weight: {dimension.weight}% • {dimension.issues.length} issues
          </div>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            fontSize: '24px',
            fontWeight: 700,
            color: statusConfig.color
          }}>
            {dimension.score}%
          </div>
          {expanded ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
        </div>
      </button>
      
      {expanded && (
        <div>
          {/* Strengths */}
          {dimension.strengths.length > 0 && (
            <div style={{ marginBottom: '12px' }}>
              <div style={{
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                marginBottom: '6px',
                textTransform: 'uppercase'
              }}>
                Strengths
              </div>
              <ul style={{ margin: 0, paddingLeft: '20px' }}>
                {dimension.strengths.map((strength, i) => (
                  <li key={i} style={{
                    fontSize: '12px',
                    color: '#16a34a',
                    marginBottom: '4px'
                  }}>
                    {strength}
                  </li>
                ))}
              </ul>
            </div>
          )}
          
          {/* Issues */}
          {dimension.issues.length > 0 && (
            <div>
              <div style={{
                fontSize: '12px',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                marginBottom: '6px',
                textTransform: 'uppercase'
              }}>
                Issues
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {dimension.issues.map(issue => (
                  <div
                    key={issue.id}
                    style={{
                      padding: '8px',
                      backgroundColor: getSeverityColor(issue.severity).bg,
                      border: `1px solid ${getSeverityColor(issue.severity).border}`,
                      borderRadius: '4px'
                    }}
                  >
                    <div style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      color: getSeverityColor(issue.severity).color,
                      marginBottom: '2px'
                    }}>
                      [{issue.severity.toUpperCase()}] {issue.title}
                    </div>
                    <div style={{
                      fontSize: '10px',
                      color: 'var(--text-secondary)'
                    }}>
                      {issue.description}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const IssueCard: React.FC<{ issue: ReadinessIssue }> = ({ issue }) => {
  const severityConfig = getSeverityColor(issue.severity);
  
  return (
    <div style={{
      padding: '16px',
      backgroundColor: severityConfig.bg,
      border: `1px solid ${severityConfig.border}`,
      borderRadius: '8px'
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '8px'
      }}>
        <div style={{
          fontSize: '14px',
          fontWeight: 700,
          color: severityConfig.color
        }}>
          {issue.title}
        </div>
        <div style={{
          padding: '2px 8px',
          backgroundColor: severityConfig.color,
          color: 'white',
          borderRadius: '4px',
          fontSize: '10px',
          fontWeight: 700,
          textTransform: 'uppercase'
        }}>
          {issue.severity}
        </div>
      </div>
      
      <div style={{
        fontSize: '12px',
        color: 'var(--text-secondary)',
        marginBottom: '8px'
      }}>
        {issue.description}
      </div>
      
      <div style={{
        fontSize: '12px',
        color: 'var(--text-primary)',
        fontWeight: 600,
        marginBottom: '4px'
      }}>
        Recommendation:
      </div>
      <div style={{
        fontSize: '12px',
        color: 'var(--text-secondary)'
      }}>
        {issue.recommendation}
      </div>
    </div>
  );
};

const RecommendationCard: React.FC<{ recommendation: any }> = ({ recommendation }) => (
  <div style={{
    padding: '16px',
    backgroundColor: 'var(--surface-elevated)',
    border: '1px solid var(--border-light)',
    borderRadius: '8px'
  }}>
    <div style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: '8px'
    }}>
      <div style={{
        fontSize: '14px',
        fontWeight: 600,
        color: 'var(--text-primary)'
      }}>
        {recommendation.title}
      </div>
      <div style={{
        padding: '2px 8px',
        backgroundColor: recommendation.priority === 'must-have' ? '#fef2f2' : '#fffbeb',
        color: recommendation.priority === 'must-have' ? '#991b1b' : '#92400e',
        borderRadius: '4px',
        fontSize: '10px',
        fontWeight: 700,
        textTransform: 'uppercase'
      }}>
        {recommendation.priority}
      </div>
    </div>
    
    <div style={{
      fontSize: '12px',
      color: 'var(--text-secondary)'
    }}>
      {recommendation.description}
    </div>
  </div>
);

const StatusBadge: React.FC<{ label: string; value: boolean }> = ({ label, value }) => (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '4px 12px',
    backgroundColor: value ? '#f0fdf4' : '#fef2f2',
    border: `1px solid ${value ? '#bbf7d0' : '#fecaca'}`,
    borderRadius: '4px'
  }}>
    {value ? (
      <CheckCircle size={14} color="#16a34a" />
    ) : (
      <XCircle size={14} color="#dc2626" />
    )}
    <span style={{
      fontSize: '12px',
      fontWeight: 600,
      color: value ? '#166534' : '#991b1b'
    }}>
      {label}
    </span>
  </div>
);

function getStatusColor(status: string) {
  const colors = {
    'not-ready': { bg: '#fef2f2', border: '#fecaca', color: '#dc2626' },
    'needs-work': { bg: '#fffbeb', border: '#fde68a', color: '#d97706' },
    'ready': { bg: '#f0fdf4', border: '#bbf7d0', color: '#16a34a' },
    'excellent': { bg: '#eff6ff', border: '#bfdbfe', color: '#2563eb' }
  };
  return colors[status as keyof typeof colors] || colors['not-ready'];
}

function getStatusConfig(status: string) {
  const configs = {
    'pass': { color: '#16a34a', borderColor: '#bbf7d0' },
    'conditional': { color: '#d97706', borderColor: '#fde68a' },
    'fail': { color: '#dc2626', borderColor: '#fecaca' }
  };
  return configs[status as keyof typeof configs] || configs['fail'];
}

function getSeverityColor(severity: string) {
  const colors = {
    'blocker': { bg: '#7f1d1d', border: '#991b1b', color: '#fef2f2' },
    'critical': { bg: '#fef2f2', border: '#fecaca', color: '#991b1b' },
    'major': { bg: '#fffbeb', border: '#fde68a', color: '#92400e' },
    'minor': { bg: '#f3f4f6', border: '#d1d5db', color: '#374151' }
  };
  return colors[severity as keyof typeof colors] || colors['minor'];
}
