import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  MapPin, TrendingUp, Activity, AlertTriangle, CheckCircle,
  XCircle, Wifi, WifiOff, ChevronRight, ArrowLeft, Loader2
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

export const LocationDashboard: React.FC = () => {
  const { locationKey } = useParams<{ locationKey: string }>();
  const navigate = useNavigate();
  const { selectLocation, selectDevice } = useNavigationStore();
  
  const [location, setLocation] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    if (locationKey) {
      loadLocationDetails(locationKey);
      selectLocation(locationKey);
    }
  }, [locationKey]);
  
  const loadLocationDetails = async (key: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await authenticatedGet(`/navigation/locations/${key}`);
      setLocation(response);
    } catch (err: any) {
      setError(err.message || 'Failed to load location details');
    } finally {
      setLoading(false);
    }
  };
  
  const handleDeviceClick = (deviceId: string) => {
    selectDevice(deviceId);
    navigate(`/device/${deviceId}`);
  };
  
  const handleBackToMap = () => {
    navigate('/map');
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
        <span>Loading location...</span>
      </div>
    );
  }
  
  if (error || !location) {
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
          Location Not Found
        </h2>
        <p style={{ 
          color: 'var(--text-secondary)',
          marginBottom: '24px'
        }}>
          {error || 'The requested location could not be loaded'}
        </p>
        <button
          onClick={handleBackToMap}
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
          Return to Map
        </button>
      </div>
    );
  }
  
  const totalDevices = location.device_count;
  const statusDistribution = location.status_distribution;
  
  return (
    <div style={{
      padding: '24px',
      maxWidth: '1400px',
      margin: '0 auto'
    }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <button
          onClick={handleBackToMap}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'none',
            border: 'none',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            fontSize: '14px',
            marginBottom: '12px',
            padding: '4px 0'
          }}
        >
          <ArrowLeft size={16} />
          <span>Back to Map</span>
        </button>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <MapPin size={32} color="var(--primary-color)" />
          <div>
            <h1 style={{
              fontSize: '28px',
              fontWeight: 700,
              color: 'var(--text-primary)',
              margin: 0
            }}>
              {location.location_name}
            </h1>
            <p style={{
              fontSize: '14px',
              color: 'var(--text-secondary)',
              margin: '4px 0 0 0'
            }}>
              {location.center_position.lat.toFixed(6)}, {location.center_position.lng.toFixed(6)}
            </p>
          </div>
        </div>
      </div>
      
      {/* Statistics Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
        marginBottom: '24px'
      }}>
        {/* Total Devices */}
        <div style={{
          padding: '20px',
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-default)',
          borderRadius: '8px'
        }}>
          <div style={{
            fontSize: '14px',
            color: 'var(--text-secondary)',
            marginBottom: '8px',
            fontWeight: 500
          }}>
            Total Devices
          </div>
          <div style={{
            fontSize: '32px',
            fontWeight: 700,
            color: 'var(--text-primary)'
          }}>
            {totalDevices}
          </div>
        </div>
        
        {/* Status Distribution */}
        {Object.entries(statusDistribution).map(([status, count]) => {
          const config = STATUS_CONFIG[status];
          if (!config || count === 0) return null;
          
          return (
            <div
              key={status}
              style={{
                padding: '20px',
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--border-default)',
                borderRadius: '8px'
              }}
            >
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '8px'
              }}>
                <div
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: config.color
                  }}
                />
                <div style={{
                  fontSize: '14px',
                  color: 'var(--text-secondary)',
                  fontWeight: 500
                }}>
                  {config.label}
                </div>
              </div>
              <div style={{
                fontSize: '32px',
                fontWeight: 700,
                color: 'var(--text-primary)'
              }}>
                {count as number}
              </div>
            </div>
          );
        })}
      </div>
      
      {/* Devices List */}
      <div style={{
        backgroundColor: 'var(--bg-secondary)',
        border: '1px solid var(--border-default)',
        borderRadius: '8px',
        padding: '20px'
      }}>
        <h2 style={{
          fontSize: '18px',
          fontWeight: 600,
          color: 'var(--text-primary)',
          marginBottom: '16px'
        }}>
          Devices at This Location
        </h2>
        
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
          gap: '16px'
        }}>
          {location.devices.map((device: any) => {
            const statusConfig = STATUS_CONFIG[device.status];
            
            return (
              <div
                key={device.id}
                onClick={() => handleDeviceClick(device.id)}
                style={{
                  padding: '16px',
                  backgroundColor: 'var(--bg-tertiary)',
                  border: '1px solid var(--border-default)',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--primary-color)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-default)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                {/* Header */}
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  marginBottom: '12px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '24px' }}>
                      {DEVICE_TYPE_ICONS[device.type] || '📡'}
                    </span>
                    <div>
                      <div style={{
                        fontSize: '16px',
                        fontWeight: 600,
                        color: 'var(--text-primary)'
                      }}>
                        {device.name}
                      </div>
                      <div style={{
                        fontSize: '12px',
                        color: 'var(--text-tertiary)',
                        fontFamily: 'monospace',
                        marginTop: '2px'
                      }}>
                        {device.device_id}
                      </div>
                    </div>
                  </div>
                  
                  <ChevronRight size={18} color="var(--text-tertiary)" />
                </div>
                
                {/* Status Badge */}
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  backgroundColor: 'var(--bg-primary)',
                  borderRadius: '6px',
                  fontSize: '13px',
                  fontWeight: 500,
                  marginBottom: '12px'
                }}>
                  <div
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      backgroundColor: statusConfig?.color || 'var(--text-tertiary)'
                    }}
                  />
                  <span style={{ color: 'var(--text-primary)' }}>
                    {statusConfig?.label || device.status}
                  </span>
                </div>
                
                {/* Metadata */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '13px'
                  }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Position:</span>
                    <span style={{ 
                      color: 'var(--text-primary)',
                      fontFamily: 'monospace',
                      fontSize: '12px'
                    }}>
                      {device.position.lat.toFixed(5)}, {device.position.lng.toFixed(5)}
                    </span>
                  </div>
                  
                  {device.is_validated ? (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '13px',
                      color: 'var(--status-success)'
                    }}>
                      <CheckCircle size={14} />
                      <span>Validated</span>
                    </div>
                  ) : (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '13px',
                      color: 'var(--text-tertiary)'
                    }}>
                      <XCircle size={14} />
                      <span>Not Validated</span>
                    </div>
                  )}
                  
                  {device.last_seen && (
                    <div style={{
                      fontSize: '12px',
                      color: 'var(--text-tertiary)'
                    }}>
                      Last seen: {new Date(device.last_seen).toLocaleString()}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
