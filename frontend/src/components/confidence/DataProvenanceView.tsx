/**
 * Data Provenance View
 * 
 * Lightweight view for Admins showing data pipeline, validation,
 * and audit trail without cluttering the primary monitoring UI.
 */

import React, { useState } from 'react';
import { 
  Database, Server, Monitor, Clock, CheckCircle, XCircle,
  ChevronDown, ChevronRight, Shield, FileText, Activity,
  Cpu, Wifi, Filter, ArrowRight
} from 'lucide-react';
import { DataProvenance, ValidationStep, FilteringStep } from '../../types/dataConfidence';

interface DataProvenanceViewProps {
  provenance: DataProvenance;
  isExpanded?: boolean;
  onToggle?: () => void;
}

export const DataProvenanceView: React.FC<DataProvenanceViewProps> = ({
  provenance,
  isExpanded = false,
  onToggle
}) => {
  const [expanded, setExpanded] = useState(isExpanded);
  
  const handleToggle = () => {
    setExpanded(!expanded);
    onToggle?.();
  };
  
  return (
    <div style={{
      backgroundColor: 'var(--surface-elevated)',
      border: '1px solid var(--border-light)',
      borderRadius: '8px',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <button
        onClick={handleToggle}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          backgroundColor: 'transparent',
          border: 'none',
          cursor: 'pointer',
          color: 'var(--text-primary)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FileText size={16} color="var(--accent-blue)" />
          <span style={{ fontSize: '13px', fontWeight: 600 }}>
            Data Provenance
          </span>
          <span style={{
            fontSize: '10px',
            padding: '2px 6px',
            backgroundColor: 'var(--surface)',
            borderRadius: '4px',
            color: 'var(--text-tertiary)'
          }}>
            {provenance.deviceId}
          </span>
        </div>
        {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
      </button>
      
      {expanded && (
        <div style={{ padding: '0 16px 16px' }}>
          {/* Timeline Pipeline */}
          <div style={{ marginBottom: '16px' }}>
            <div style={{
              fontSize: '11px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginBottom: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Data Pipeline
            </div>
            <PipelineTimeline provenance={provenance} />
          </div>
          
          {/* Validation Steps */}
          {provenance.validationApplied.length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <div style={{
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                marginBottom: '8px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                Validation Steps
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {provenance.validationApplied.map((step, i) => (
                  <ValidationStepItem key={i} step={step} />
                ))}
              </div>
            </div>
          )}
          
          {/* Filtering Steps */}
          {provenance.filteringApplied.length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <div style={{
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                marginBottom: '8px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                Filtering Applied
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {provenance.filteringApplied.map((step, i) => (
                  <FilteringStepItem key={i} step={step} />
                ))}
              </div>
            </div>
          )}
          
          {/* Integrity Check */}
          <div style={{
            padding: '12px',
            backgroundColor: 'var(--surface)',
            borderRadius: '6px'
          }}>
            <div style={{
              fontSize: '11px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginBottom: '8px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Data Integrity
            </div>
            <div style={{ display: 'flex', gap: '16px' }}>
              <IntegrityItem
                label="Checksum"
                valid={provenance.checksumValid}
              />
              {provenance.signatureValid !== undefined && (
                <IntegrityItem
                  label="Signature"
                  valid={provenance.signatureValid}
                />
              )}
            </div>
          </div>
          
          {/* Confidence Progression */}
          <div style={{ marginTop: '16px' }}>
            <div style={{
              fontSize: '11px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginBottom: '8px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px'
            }}>
              Confidence at Each Stage
            </div>
            <ConfidenceProgression
              raw={provenance.rawConfidence}
              processed={provenance.processedConfidence}
              display={provenance.displayConfidence}
            />
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Pipeline timeline showing data flow
 */
const PipelineTimeline: React.FC<{ provenance: DataProvenance }> = ({ provenance }) => {
  const stages = [
    {
      icon: Cpu,
      label: 'Device',
      time: provenance.deviceTimestamp,
      color: '#3b82f6'
    },
    {
      icon: Server,
      label: 'Server Received',
      time: provenance.serverReceivedAt,
      color: '#8b5cf6'
    },
    {
      icon: Filter,
      label: 'Processed',
      time: provenance.processedAt,
      color: '#10b981'
    },
    {
      icon: Monitor,
      label: 'Displayed',
      time: provenance.displayedAt,
      color: '#f59e0b'
    }
  ];
  
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
      {stages.map((stage, i) => (
        <React.Fragment key={i}>
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '4px'
          }}>
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              backgroundColor: `${stage.color}20`,
              border: `2px solid ${stage.color}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <stage.icon size={14} color={stage.color} />
            </div>
            <div style={{
              fontSize: '9px',
              fontWeight: 600,
              color: 'var(--text-secondary)',
              textAlign: 'center'
            }}>
              {stage.label}
            </div>
            <div style={{
              fontSize: '9px',
              color: 'var(--text-tertiary)'
            }}>
              {formatTime(stage.time)}
            </div>
          </div>
          {i < stages.length - 1 && (
            <ArrowRight size={12} color="var(--text-tertiary)" style={{ marginBottom: '24px' }} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};

const ValidationStepItem: React.FC<{ step: ValidationStep }> = ({ step }) => (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '6px 10px',
    backgroundColor: step.passed ? '#f0fdf4' : '#fef2f2',
    border: `1px solid ${step.passed ? '#bbf7d0' : '#fecaca'}`,
    borderRadius: '4px'
  }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
      {step.passed ? (
        <CheckCircle size={12} color="#10b981" />
      ) : (
        <XCircle size={12} color="#ef4444" />
      )}
      <span style={{ fontSize: '11px', color: 'var(--text-primary)' }}>
        {step.name}
      </span>
    </div>
    <span style={{ fontSize: '9px', color: 'var(--text-tertiary)' }}>
      {formatTime(step.timestamp)}
    </span>
  </div>
);

const FilteringStepItem: React.FC<{ step: FilteringStep }> = ({ step }) => (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '6px 10px',
    backgroundColor: 'var(--surface)',
    border: '1px solid var(--border-light)',
    borderRadius: '4px'
  }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
      <Filter size={12} color="var(--text-secondary)" />
      <span style={{ fontSize: '11px', color: 'var(--text-primary)' }}>
        {step.name}
      </span>
      <span style={{
        fontSize: '9px',
        padding: '1px 4px',
        backgroundColor: 'var(--surface-elevated)',
        borderRadius: '2px',
        color: 'var(--text-tertiary)'
      }}>
        {step.type}
      </span>
    </div>
    <span style={{
      fontSize: '10px',
      color: step.applied ? '#10b981' : 'var(--text-tertiary)'
    }}>
      {step.applied ? 'Applied' : 'Skipped'}
    </span>
  </div>
);

const IntegrityItem: React.FC<{ label: string; valid: boolean }> = ({ label, valid }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
    {valid ? (
      <Shield size={14} color="#10b981" />
    ) : (
      <XCircle size={14} color="#ef4444" />
    )}
    <span style={{
      fontSize: '11px',
      color: valid ? '#10b981' : '#ef4444',
      fontWeight: 600
    }}>
      {label}: {valid ? 'Valid' : 'Invalid'}
    </span>
  </div>
);

const ConfidenceProgression: React.FC<{
  raw: number;
  processed: number;
  display: number;
}> = ({ raw, processed, display }) => {
  const getColor = (level: number) => {
    if (level >= 80) return '#10b981';
    if (level >= 50) return '#f59e0b';
    return '#ef4444';
  };
  
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px'
    }}>
      <ConfidenceStage label="Raw" value={raw} color={getColor(raw)} />
      <ArrowRight size={12} color="var(--text-tertiary)" />
      <ConfidenceStage label="Processed" value={processed} color={getColor(processed)} />
      <ArrowRight size={12} color="var(--text-tertiary)" />
      <ConfidenceStage label="Display" value={display} color={getColor(display)} />
    </div>
  );
};

const ConfidenceStage: React.FC<{
  label: string;
  value: number;
  color: string;
}> = ({ label, value, color }) => (
  <div style={{
    padding: '8px 12px',
    backgroundColor: 'var(--surface)',
    border: '1px solid var(--border-light)',
    borderRadius: '6px',
    textAlign: 'center'
  }}>
    <div style={{
      fontSize: '16px',
      fontWeight: 700,
      color
    }}>
      {value}%
    </div>
    <div style={{
      fontSize: '9px',
      color: 'var(--text-tertiary)',
      textTransform: 'uppercase'
    }}>
      {label}
    </div>
  </div>
);

function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

/**
 * Compact provenance tooltip for inline use
 */
export const ProvenanceTooltip: React.FC<{
  provenance: DataProvenance;
  children: React.ReactNode;
}> = ({ provenance, children }) => {
  const [showTooltip, setShowTooltip] = useState(false);
  
  return (
    <div
      style={{ position: 'relative', display: 'inline-block' }}
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      {children}
      {showTooltip && (
        <div style={{
          position: 'absolute',
          bottom: '100%',
          left: '50%',
          transform: 'translateX(-50%)',
          marginBottom: '8px',
          padding: '12px',
          backgroundColor: 'var(--surface-elevated)',
          border: '1px solid var(--border-light)',
          borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          zIndex: 1000,
          minWidth: '200px'
        }}>
          <div style={{
            fontSize: '10px',
            color: 'var(--text-tertiary)',
            marginBottom: '8px'
          }}>
            Data Source: {provenance.source}
          </div>
          <div style={{
            fontSize: '10px',
            color: 'var(--text-tertiary)',
            marginBottom: '4px'
          }}>
            Pipeline: {provenance.pipeline}
          </div>
          <div style={{
            fontSize: '10px',
            color: 'var(--text-tertiary)'
          }}>
            Confidence: {provenance.displayConfidence}%
          </div>
        </div>
      )}
    </div>
  );
};
