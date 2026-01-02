import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Activity, MapPin, Wifi, WifiOff, CheckCircle,
  XCircle, AlertTriangle, Calendar, HardDrive, Cpu, Signal,
  Thermometer, Droplet, Zap, TrendingUp, Clock, User, Loader2
} from 'lucide-react';
import { authenticatedGet } from '../utils/api';
import { useNavigationStore } from '../store/useNavigationStore';

const DEVICE_TYPE_ICONS: Record<string, string> = {
  tank: '🏗️',
  borewell: '🚰',
  meter: '⚡',
  pipeline: '🔧',
  sensor: '📡'
};

const STATUS_CONFIG: Record<string, { color: string; label: string; icon: any }> = {
  operational: { color: 'var(--status-success)', label: 'Operational', icon: CheckCircle },
  warning: { color: 'var(--status-warning)', label: 'Warning', icon: AlertTriangle },
  critical: { color: 'var(--status-error)', label: 'Critical', icon: AlertTriangle },
  offline: { color: 'var(--text-tertiary)', label: 'Offline', icon: WifiOff },
  disabled: { color: 'var(--text-disabled)', label: 'Disabled', icon: XCircle },
  pending: { color: 'var(--status-info)', label: 'Pending', icon: Activity }
};

export const DeviceDashboard: React.FC = () => {
  const { deviceId } = useParams<{ deviceId: string }>();
  const navigate = useNavigate();
  const { selectDevice } = useNavigationStore();
  
  const [device, setDevice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    if (deviceId) {
      loadDeviceDetails(deviceId);
      selectDevice(deviceId);
    }
  }, [deviceId]);
  
  const loadDeviceDetails = async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await authenticatedGet(`/navigation/devices/${id}`);
      setDevice(response);
    } catch (err: any) {
      setError(err.message || 'Failed to load device details');
    } finally {
      setLoading(false);
    }
  };
  
  const handleBackClick = () => {
    navigate(-1);
  };
  
  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '400px',
        gap: '12px',
        color: 'var(--text-secondary)'
      }}>
        <Loader2 size={24} style={{ animation: 'spin 1s linear infinite' }} />
        <span>Loading device...</span>
      </div>
    );
  }
  
  if (error || !device) {
    return (
      <div style={{
        padding: '40px',
        textAlign: 'center'
      }}>
        <AlertTriangle size={48} color="var(--status-error)" style={{ marginBottom: '16px' }} />
        <h2 style={{ 
          color: 'var(--text-primary)',
          marginBottom: '8px',
          fontSize: '20px'
        }}>
          Device Not Found
        </h2>
        <p style={{ 
          color: 'var(--text-secondary)',
          marginBottom: '24px'
        }}>
          {error || 'The requested device could not be loaded'}
        </p>
        <button
          onClick={handleBackClick}
          style={{
            padding: '10px 20px',
            backgroundColor: 'var(--primary-color)',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px',
            fontWeight: 500
          }}
        >
          Go Back
        </button>
      </div>
    );
  }
  
  const statusConfig = STATUS_CONFIG[device.status];
  const StatusIcon = statusConfig?.icon || Activity;
  
  return (
    <div style={{
      padding: '24px',
      maxWidth: '1400px',
      margin: '0 auto'
    }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <button
          onClick={handleBackClick}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'none',
            border: 'none',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            fontSize: '14px',
            marginBottom: '16px',
            padding: '4px 0'
          }}
        >
          <ArrowLeft size={16} />
          <span>Back</span>
        </button>
        
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
          <span style={{ fontSize: '48px' }}>
            {DEVICE_TYPE_ICONS[device.type] || '📡'}
          </span>
          <div style={{ flex: 1 }}>
            <h1 style={{
              fontSize: '28px',
              fontWeight: 700,
              color: 'var(--text-primary)',
              margin: '0 0 8px 0'
            }}>
              {device.name}
            </h1>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap'
            }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 14px',
                backgroundColor: 'var(--bg-secondary)',
                borderRadius: '20px',
                fontSize: '14px',
                fontWeight: 500
              }}>
                <div
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    backgroundColor: statusConfig?.color || 'var(--text-tertiary)'
                  }}
                />
                <span style={{ color: 'var(--text-primary)' }}>
                  {statusConfig?.label || device.status}
                </span>
              </div>
              
              {device.is_validated ? (
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  backgroundColor: 'var(--bg-success)',
                  color: 'var(--status-success)',
                  borderRadius: '20px',
                  fontSize: '14px',
                  fontWeight: 500
                }}>
                  <CheckCircle size={14} />
                  <span>Validated</span>
                </div>
              ) : (
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  backgroundColor: 'var(--bg-tertiary)',
                  color: 'var(--text-tertiary)',
                  borderRadius: '20px',
                  fontSize: '14px',
                  fontWeight: 500
                }}>
                  <XCircle size={14} />
                  <span>Not Validated</span>
                </div>
              )}
              
              <span style={{
                fontSize: '14px',
                color: 'var(--text-tertiary)',
                fontFamily: 'monospace'
              }}>
                {device.metadata.device_id}
              </span>
            </div>
          </div>
        </div>
      </div>
      
      {/* Content Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
        gap: '20px'
      }}>
        {/* Location Information */}
        <div style={{
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-default)',
          borderRadius: '8px',
          padding: '20px'
        }}>
          <h2 style={{
            fontSize: '16px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <MapPin size={18} color="var(--primary-color)" />
            Location
          </h2>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <InfoRow 
              label="Coordinates" 
              value={`${device.position.lat.toFixed(6)}, ${device.position.lng.toFixed(6)}`}
              monospace
            />
            {device.location_description && (
              <InfoRow 
                label="Description" 
                value={device.location_description}
              />
            )}
          </div>
        </div>
        
        {/* Device Metadata */}
        <div style={{
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-default)',
          borderRadius: '8px',
          padding: '20px'
        }}>
          <h2 style={{
            fontSize: '16px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <HardDrive size={18} color="var(--primary-color)" />
            Device Information
          </h2>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <InfoRow label="Device ID" value={device.metadata.device_id} monospace />
            {device.metadata.sim_number && (
              <InfoRow label="SIM Number" value={device.metadata.sim_number} monospace />
            )}
            <InfoRow 
              label="Install Date" 
              value={new Date(device.metadata.install_date).toLocaleDateString()}
            />
            {device.metadata.firmware_version && (
              <InfoRow label="Firmware" value={device.metadata.firmware_version} />
            )}
            {device.metadata.hardware_revision && (
              <InfoRow label="Hardware" value={device.metadata.hardware_revision} />
            )}
            {device.last_seen && (
              <InfoRow 
                label="Last Seen" 
                value={new Date(device.last_seen).toLocaleString()}
              />
            )}
          </div>
        </div>
        
        {/* ThingSpeak Configuration */}
        <div style={{
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-default)',
          borderRadius: '8px',
          padding: '20px'
        }}>
          <h2 style={{
            fontSize: '16px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <Signal size={18} color="var(--primary-color)" />
            Data Source
          </h2>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <InfoRow label="Channel ID" value={device.thingspeak.channel_id} monospace />
            <InfoRow 
              label="API Key" 
              value={`${device.thingspeak.read_api_key.substring(0, 8)}...`}
              monospace
            />
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '8px',
              marginTop: '8px'
            }}>
              <FieldBadge icon={<Droplet size={14} />} label="TDS" field={device.thingspeak.field_tds} />
              <FieldBadge icon={<Thermometer size={14} />} label="Temp" field={device.thingspeak.field_temperature} />
              <FieldBadge icon={<Zap size={14} />} label="Volt" field={device.thingspeak.field_voltage} />
            </div>
          </div>
        </div>
        
        {/* Alert Thresholds */}
        <div style={{
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-default)',
          borderRadius: '8px',
          padding: '20px'
        }}>
          <h2 style={{
            fontSize: '16px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <AlertTriangle size={18} color="var(--primary-color)" />
            Alert Thresholds
          </h2>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {device.thresholds.tds_max && (
              <ThresholdRow 
                icon={<Droplet size={16} />}
                label="TDS Maximum" 
                value={`${device.thresholds.tds_max} ppm`}
              />
            )}
            {device.thresholds.temperature_max && (
              <ThresholdRow 
                icon={<Thermometer size={16} />}
                label="Temperature Maximum" 
                value={`${device.thresholds.temperature_max}°C`}
              />
            )}
            {device.thresholds.voltage_min && (
              <ThresholdRow 
                icon={<Zap size={16} />}
                label="Voltage Minimum" 
                value={`${device.thresholds.voltage_min}V`}
              />
            )}
          </div>
        </div>
        
        {/* Audit Trail */}
        <div style={{
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-default)',
          borderRadius: '8px',
          padding: '20px',
          gridColumn: 'span 1'
        }}>
          <h2 style={{
            fontSize: '16px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            marginBottom: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <Clock size={18} color="var(--primary-color)" />
            Audit Trail
          </h2>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <AuditRow 
              label="Created By"
              value={device.audit.created_by}
              timestamp={device.audit.created_at}
            />
            {device.audit.modified_by && (
              <AuditRow 
                label="Modified By"
                value={device.audit.modified_by}
                timestamp={device.audit.modified_at}
              />
            )}
            {device.audit.disabled_by && (
              <AuditRow 
                label="Disabled By"
                value={device.audit.disabled_by}
                timestamp={device.audit.disabled_at}
                reason={device.audit.disabled_reason}
              />
            )}
          </div>
        </div>
      </div>
      
      {/* Validation Errors */}
      {device.validation_errors && device.validation_errors.length > 0 && (
        <div style={{
          marginTop: '20px',
          backgroundColor: 'var(--bg-error)',
          border: '1px solid var(--status-error)',
          borderRadius: '8px',
          padding: '20px'
        }}>
          <h2 style={{
            fontSize: '16px',
            fontWeight: 600,
            color: 'var(--text-primary)',
            marginBottom: '12px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <AlertTriangle size={18} color="var(--status-error)" />
            Validation Issues
          </h2>
          <ul style={{
            margin: 0,
            paddingLeft: '20px',
            color: 'var(--text-primary)'
          }}>
            {device.validation_errors.map((error: string, index: number) => (
              <li key={index} style={{ marginBottom: '4px' }}>
                {error}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

// Helper Components
const InfoRow: React.FC<{ label: string; value: string; monospace?: boolean }> = ({ 
  label, 
  value, 
  monospace 
}) => (
  <div style={{
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '12px'
  }}>
    <span style={{
      fontSize: '14px',
      color: 'var(--text-secondary)',
      minWidth: '100px'
    }}>
      {label}:
    </span>
    <span style={{
      fontSize: '14px',
      color: 'var(--text-primary)',
      fontWeight: 500,
      textAlign: 'right',
      fontFamily: monospace ? 'monospace' : 'inherit'
    }}>
      {value}
    </span>
  </div>
);

const FieldBadge: React.FC<{ icon: React.ReactNode; label: string; field: number }> = ({
  icon,
  label,
  field
}) => (
  <div style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '8px',
    backgroundColor: 'var(--bg-tertiary)',
    borderRadius: '6px',
    gap: '4px'
  }}>
    <div style={{ color: 'var(--text-secondary)' }}>{icon}</div>
    <span style={{
      fontSize: '12px',
      color: 'var(--text-secondary)'
    }}>
      {label}
    </span>
    <span style={{
      fontSize: '14px',
      fontWeight: 600,
      color: 'var(--text-primary)'
    }}>
      Field {field}
    </span>
  </div>
);

const ThresholdRow: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({
  icon,
  label,
  value
}) => (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '10px',
    backgroundColor: 'var(--bg-tertiary)',
    borderRadius: '6px'
  }}>
    <div style={{ color: 'var(--status-warning)' }}>{icon}</div>
    <div style={{ flex: 1 }}>
      <div style={{
        fontSize: '13px',
        color: 'var(--text-secondary)'
      }}>
        {label}
      </div>
    </div>
    <span style={{
      fontSize: '14px',
      fontWeight: 600,
      color: 'var(--text-primary)',
      fontFamily: 'monospace'
    }}>
      {value}
    </span>
  </div>
);

const AuditRow: React.FC<{ 
  label: string; 
  value: string; 
  timestamp: string;
  reason?: string | null;
}> = ({ label, value, timestamp, reason }) => (
  <div style={{
    padding: '10px',
    backgroundColor: 'var(--bg-tertiary)',
    borderRadius: '6px'
  }}>
    <div style={{
      fontSize: '13px',
      color: 'var(--text-secondary)',
      marginBottom: '4px'
    }}>
      {label}
    </div>
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      marginBottom: '4px'
    }}>
      <User size={14} color="var(--text-primary)" />
      <span style={{
        fontSize: '14px',
        fontWeight: 500,
        color: 'var(--text-primary)'
      }}>
        {value}
      </span>
    </div>
    <div style={{
      fontSize: '12px',
      color: 'var(--text-tertiary)'
    }}>
      {new Date(timestamp).toLocaleString()}
    </div>
    {reason && (
      <div style={{
        marginTop: '6px',
        fontSize: '12px',
        color: 'var(--text-secondary)',
        fontStyle: 'italic'
      }}>
        Reason: {reason}
      </div>
    )}
  </div>
);
