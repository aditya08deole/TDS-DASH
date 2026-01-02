import React, { useState, useEffect } from 'react';
import { 
  Plus, Edit2, Trash2, Power, PowerOff, CheckCircle, XCircle, 
  AlertTriangle, MapPin, Wifi, WifiOff, Shield, Clock, Database,
  Eye, Save, X
} from 'lucide-react';
import { authenticatedGet, authenticatedPost, authenticatedPut, authenticatedDelete } from '../utils/api';
import { CreateDeviceModal } from '../components/DeviceModal';

interface Device {
  id: string;
  name: string;
  type: string;
  status: string;
  position: { lat: number; lng: number };
  location_description: string | null;
  metadata: {
    device_id: string;
    sim_number: string | null;
    install_date: string;
    last_maintenance: string | null;
    firmware_version: string | null;
    hardware_revision: string | null;
  };
  thingspeak: {
    channel_id: string;
    read_api_key: string;
    field_tds: number;
    field_temperature: number;
    field_voltage: number;
  };
  thresholds: {
    tds_max: number;
    temperature_max: number;
    voltage_min: number;
  };
  audit: {
    created_by: string;
    created_at: string;
    modified_by: string | null;
    modified_at: string | null;
    disabled_by: string | null;
    disabled_at: string | null;
    disabled_reason: string | null;
  };
  is_validated: boolean;
  validation_errors: string[];
  last_validation_attempt: string | null;
  is_enabled: boolean;
  last_seen: string | null;
}

const DEVICE_TYPES = [
  { value: 'tank', label: 'Water Tank', icon: '🏗️' },
  { value: 'borewell', label: 'Borewell', icon: '🚰' },
  { value: 'meter', label: 'Flow Meter', icon: '⚡' },
  { value: 'pipeline', label: 'Pipeline', icon: '🔧' },
  { value: 'sensor', label: 'Sensor', icon: '📡' }
];

const STATUS_CONFIG = {
  operational: { color: '#10B981', bgColor: 'rgba(16, 185, 129, 0.1)', label: 'Operational' },
  warning: { color: '#F59E0B', bgColor: 'rgba(245, 158, 11, 0.1)', label: 'Warning' },
  critical: { color: '#DC2626', bgColor: 'rgba(220, 38, 38, 0.1)', label: 'Critical' },
  offline: { color: '#6B7280', bgColor: 'rgba(107, 114, 128, 0.1)', label: 'Offline' },
  disabled: { color: '#4B5563', bgColor: 'rgba(75, 85, 99, 0.1)', label: 'Disabled' },
  pending: { color: '#8B5CF6', bgColor: 'rgba(139, 92, 246, 0.1)', label: 'Pending Validation' }
};

export const DeviceManagement: React.FC = () => {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [viewingAudit, setViewingAudit] = useState<string | null>(null);
  const [includeDisabled, setIncludeDisabled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDevices();
  }, [includeDisabled]);

  const loadDevices = async () => {
    try {
      setLoading(true);
      const response = await authenticatedGet(`/devices?include_disabled=${includeDisabled}`);
      setDevices(response.devices);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to load devices');
    } finally {
      setLoading(false);
    }
  };

  const handleDisable = async (deviceId: string) => {
    const reason = prompt('Enter reason for disabling this device:');
    if (!reason) return;

    try {
      await authenticatedPost(`/devices/${deviceId}/disable?reason=${encodeURIComponent(reason)}`);
      loadDevices();
    } catch (err: any) {
      alert(`Failed to disable device: ${err.message}`);
    }
  };

  const handleEnable = async (deviceId: string) => {
    try {
      await authenticatedPost(`/devices/${deviceId}/enable`);
      loadDevices();
    } catch (err: any) {
      alert(`Failed to enable device: ${err.message}`);
    }
  };

  const handleDelete = async (deviceId: string, deviceName: string) => {
    if (!confirm(`Are you sure you want to PERMANENTLY delete "${deviceName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await authenticatedDelete(`/devices/${deviceId}`);
      loadDevices();
    } catch (err: any) {
      alert(`Failed to delete device: ${err.message}`);
    }
  };

  const handleValidate = async (deviceId: string) => {
    try {
      const result = await authenticatedPost(`/devices/${deviceId}/validate`);
      alert(result.validation_result.is_valid 
        ? 'Device validated successfully!' 
        : `Validation failed:\n${result.validation_result.errors.join('\n')}`);
      loadDevices();
    } catch (err: any) {
      alert(`Validation error: ${err.message}`);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <Database className="w-12 h-12 text-[var(--brand-primary)] mx-auto mb-4 animate-pulse" />
          <div style={{ color: 'var(--text-secondary)' }}>Loading devices...</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ 
      padding: '32px', 
      backgroundColor: 'var(--bg-primary)',
      minHeight: '100%'
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '32px'
      }}>
        <div>
          <h1 style={{
            fontSize: '32px',
            fontWeight: 900,
            color: 'var(--text-primary)',
            marginBottom: '8px'
          }}>
            Device Asset Management
          </h1>
          <p style={{ 
            color: 'var(--text-secondary)', 
            fontSize: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            <Shield className="w-4 h-4 text-[var(--brand-primary)]" />
            Admin-Only Infrastructure Configuration
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <label style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13px',
            color: 'var(--text-secondary)',
            cursor: 'pointer'
          }}>
            <input 
              type="checkbox"
              checked={includeDisabled}
              onChange={(e) => setIncludeDisabled(e.target.checked)}
              style={{ cursor: 'pointer' }}
            />
            Show Disabled Devices
          </label>

          <button
            onClick={() => setShowCreateModal(true)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 24px',
              background: 'linear-gradient(135deg, var(--brand-primary), var(--brand-secondary))',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontSize: '14px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'transform 0.2s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <Plus className="w-5 h-5" />
            Deploy New Device
          </button>
        </div>
      </div>

      {error && (
        <div style={{
          padding: '16px',
          backgroundColor: 'var(--status-error-bg)',
          border: '1px solid var(--status-error-border)',
          borderRadius: '12px',
          marginBottom: '24px',
          color: 'var(--status-error-text)'
        }}>
          {error}
        </div>
      )}

      {/* Device Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))',
        gap: '24px'
      }}>
        {devices.map(device => (
          <DeviceCard 
            key={device.id}
            device={device}
            onEdit={setEditingDevice}
            onDisable={handleDisable}
            onEnable={handleEnable}
            onDelete={handleDelete}
            onValidate={handleValidate}
            onViewAudit={setViewingAudit}
          />
        ))}
      </div>

      {devices.length === 0 && (
        <div style={{
          textAlign: 'center',
          padding: '80px 20px',
          color: 'var(--text-tertiary)'
        }}>
          <Database className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <div style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px' }}>
            No Devices Deployed
          </div>
          <div style={{ fontSize: '14px' }}>
            {includeDisabled ? 'No devices found in the system' : 'Click "Deploy New Device" to add your first device'}
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <CreateDeviceModal 
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            loadDevices();
          }}
        />
      )}

      {/* Edit Modal */}
      {editingDevice && (
        <EditDeviceModal
          device={editingDevice}
          onClose={() => setEditingDevice(null)}
          onSuccess={() => {
            setEditingDevice(null);
            loadDevices();
          }}
        />
      )}

      {/* Audit Log Modal */}
      {viewingAudit && (
        <AuditLogModal
          deviceId={viewingAudit}
          onClose={() => setViewingAudit(null)}
        />
      )}
    </div>
  );
};

// Device Card Component
const DeviceCard: React.FC<{
  device: Device;
  onEdit: (device: Device) => void;
  onDisable: (id: string) => void;
  onEnable: (id: string) => void;
  onDelete: (id: string, name: string) => void;
  onValidate: (id: string) => void;
  onViewAudit: (id: string) => void;
}> = ({ device, onEdit, onDisable, onEnable, onDelete, onValidate, onViewAudit }) => {
  const statusConfig = STATUS_CONFIG[device.status as keyof typeof STATUS_CONFIG];
  const deviceType = DEVICE_TYPES.find(t => t.value === device.type);

  return (
    <div style={{
      backgroundColor: 'var(--bg-secondary)',
      border: '1px solid var(--border-default)',
      borderRadius: '16px',
      padding: '20px',
      transition: 'all 0.2s',
      opacity: device.is_enabled ? 1 : 0.6
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span style={{ fontSize: '24px' }}>{deviceType?.icon}</span>
            <h3 style={{ 
              fontSize: '18px', 
              fontWeight: 800, 
              color: 'var(--text-primary)',
              margin: 0
            }}>
              {device.name}
            </h3>
          </div>
          <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', fontFamily: 'monospace' }}>
            {device.metadata.device_id}
          </div>
        </div>

        <div style={{
          padding: '6px 12px',
          borderRadius: '8px',
          backgroundColor: statusConfig.bgColor,
          border: `1px solid ${statusConfig.color}`,
          fontSize: '11px',
          fontWeight: 700,
          color: statusConfig.color,
          textTransform: 'uppercase'
        }}>
          {statusConfig.label}
        </div>
      </div>

      {/* Location */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        marginBottom: '12px',
        fontSize: '13px',
        color: 'var(--text-secondary)'
      }}>
        <MapPin className="w-4 h-4" />
        <span>{device.position.lat.toFixed(6)}, {device.position.lng.toFixed(6)}</span>
      </div>

      {/* Validation Status */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        marginBottom: '16px',
        fontSize: '12px'
      }}>
        {device.is_validated ? (
          <>
            <CheckCircle className="w-4 h-4 text-[#10B981]" />
            <span style={{ color: '#10B981', fontWeight: 600 }}>Validated</span>
            {device.last_seen && (
              <span style={{ color: 'var(--text-tertiary)', marginLeft: '8px' }}>
                Last seen: {new Date(device.last_seen).toLocaleString()}
              </span>
            )}
          </>
        ) : (
          <>
            <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />
            <span style={{ color: '#F59E0B', fontWeight: 600 }}>Validation Pending</span>
          </>
        )}
      </div>

      {/* ThingSpeak Info */}
      <div style={{
        padding: '12px',
        backgroundColor: 'var(--bg-tertiary)',
        borderRadius: '8px',
        marginBottom: '16px',
        fontSize: '12px'
      }}>
        <div style={{ color: 'var(--text-tertiary)', marginBottom: '4px' }}>ThingSpeak Channel</div>
        <div style={{ color: 'var(--text-primary)', fontWeight: 600, fontFamily: 'monospace' }}>
          {device.thingspeak.channel_id}
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button
          onClick={() => onEdit(device)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 12px',
            fontSize: '12px',
            fontWeight: 600,
            backgroundColor: 'var(--bg-tertiary)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-default)',
            borderRadius: '8px',
            cursor: 'pointer'
          }}
        >
          <Edit2 className="w-4 h-4" />
          Edit
        </button>

        <button
          onClick={() => onValidate(device.id)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 12px',
            fontSize: '12px',
            fontWeight: 600,
            backgroundColor: 'var(--bg-tertiary)',
            color: 'var(--brand-primary)',
            border: '1px solid var(--brand-primary)',
            borderRadius: '8px',
            cursor: 'pointer'
          }}
        >
          <Wifi className="w-4 h-4" />
          Validate
        </button>

        {device.is_enabled ? (
          <button
            onClick={() => onDisable(device.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 12px',
              fontSize: '12px',
              fontWeight: 600,
              backgroundColor: 'var(--status-warning-bg)',
              color: 'var(--status-warning-text)',
              border: '1px solid var(--status-warning-border)',
              borderRadius: '8px',
              cursor: 'pointer'
            }}
          >
            <PowerOff className="w-4 h-4" />
            Disable
          </button>
        ) : (
          <button
            onClick={() => onEnable(device.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 12px',
              fontSize: '12px',
              fontWeight: 600,
              backgroundColor: 'var(--status-success-bg)',
              color: 'var(--status-success-text)',
              border: '1px solid var(--status-success-border)',
              borderRadius: '8px',
              cursor: 'pointer'
            }}
          >
            <Power className="w-4 h-4" />
            Enable
          </button>
        )}

        <button
          onClick={() => onViewAudit(device.id)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 12px',
            fontSize: '12px',
            fontWeight: 600,
            backgroundColor: 'var(--bg-tertiary)',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border-default)',
            borderRadius: '8px',
            cursor: 'pointer'
          }}
        >
          <Clock className="w-4 h-4" />
          Audit
        </button>

        <button
          onClick={() => onDelete(device.id, device.name)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 12px',
            fontSize: '12px',
            fontWeight: 600,
            backgroundColor: 'var(--status-error-bg)',
            color: 'var(--status-error-text)',
            border: '1px solid var(--status-error-border)',
            borderRadius: '8px',
            cursor: 'pointer',
            marginLeft: 'auto'
          }}
        >
          <Trash2 className="w-4 h-4" />
          Delete
        </button>
      </div>
    </div>
  );
};

// Edit and Audit modals (simplified for now)
const EditDeviceModal: React.FC<{
  device: Device;
  onClose: () => void;
  onSuccess: () => void;
}> = ({ device, onClose, onSuccess }) => {
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10000
    }}>
      <div style={{
        backgroundColor: 'var(--bg-primary)',
        padding: '32px',
        borderRadius: '16px',
        maxWidth: '500px',
        border: '1px solid var(--border-default)'
      }}>
        <h3 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '16px' }}>
          Edit Device: {device.name}
        </h3>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
          Edit functionality will be available in the next update. Use the main form to create new devices.
        </p>
        <button
          onClick={onClose}
          style={{
            padding: '12px 24px',
            backgroundColor: 'var(--brand-primary)',
            color: 'white',
            border: 'none',
            borderRadius: '10px',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          Close
        </button>
      </div>
    </div>
  );
};

const AuditLogModal: React.FC<{
  deviceId: string;
  onClose: () => void;
}> = ({ deviceId, onClose }) => {
  const [auditLog, setAuditLog] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAudit = async () => {
      try {
        const response = await authenticatedGet(`/devices/${deviceId}/audit`);
        setAuditLog(response.audit_log);
      } catch (err) {
        console.error('Failed to load audit log:', err);
      } finally {
        setLoading(false);
      }
    };
    loadAudit();
  }, [deviceId]);

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10000,
      padding: '20px'
    }}>
      <div style={{
        backgroundColor: 'var(--bg-primary)',
        borderRadius: '16px',
        maxWidth: '700px',
        width: '100%',
        maxHeight: '80vh',
        overflow: 'auto',
        border: '1px solid var(--border-default)'
      }}>
        <div style={{
          padding: '24px',
          borderBottom: '1px solid var(--border-default)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          backgroundColor: 'var(--bg-primary)',
          zIndex: 1
        }}>
          <h3 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
            Audit Log
          </h3>
          <button
            onClick={onClose}
            style={{
              padding: '8px',
              backgroundColor: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-tertiary)'
            }}
          >
            <X className="w-6 h-6" />
          </button>
        </div>
        
        <div style={{ padding: '24px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
              Loading audit log...
            </div>
          ) : auditLog.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-tertiary)' }}>
              No audit entries found
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {auditLog.map((entry, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '16px',
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-default)',
                    borderRadius: '10px'
                  }}
                >
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'start',
                    marginBottom: '8px'
                  }}>
                    <div style={{
                      fontSize: '13px',
                      fontWeight: 700,
                      color: 'var(--brand-primary)',
                      textTransform: 'uppercase'
                    }}>
                      {entry.action}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
                      {new Date(entry.timestamp).toLocaleString()}
                    </div>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                    <strong>Admin:</strong> {entry.admin_username}
                  </div>
                  {entry.changes && (
                    <div style={{
                      fontSize: '11px',
                      fontFamily: 'monospace',
                      color: 'var(--text-tertiary)',
                      backgroundColor: 'var(--bg-tertiary)',
                      padding: '8px',
                      borderRadius: '6px',
                      marginTop: '8px',
                      maxHeight: '100px',
                      overflow: 'auto'
                    }}>
                      {JSON.stringify(JSON.parse(entry.changes), null, 2)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DeviceManagement;
