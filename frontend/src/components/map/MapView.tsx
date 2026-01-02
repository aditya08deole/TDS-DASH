import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, ZoomControl, useMap } from 'react-leaflet';
import { useNavigate } from 'react-router-dom';
import { DeviceMarker } from './DeviceMarker';
import { DeviceLocation, DEFAULT_MAP_CONFIG, SAMPLE_DEVICES } from '../../types/device';
import { getDarkMapTiles, getLightMapTiles, getMapStyles } from './MapStyles';
import { useThemeStore } from '../../store/useThemeStore';
import { useNavigationStore } from '../../store/useNavigationStore';
import { useIncidentStore } from '../../store/useIncidentStore';
import { usePermissions } from '../../hooks/usePermissions';
import { authenticatedGet } from '../../utils/api';
import { IncidentAlarmMode } from './IncidentAlarmMode';
import { 
  Map as MapIcon, 
  Maximize2, 
  Minimize2, 
  RotateCcw, 
  Layers,
  Shield,
  Activity,
  AlertTriangle
} from 'lucide-react';
import 'leaflet/dist/leaflet.css';

// Map control component for recenter/reset
const MapControls: React.FC<{ 
  onRecenter: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}> = ({ onRecenter, isFullscreen, onToggleFullscreen }) => {
  const map = useMap();
  const { theme } = useThemeStore();
  const styles = getMapStyles(theme);

  return (
    <div style={{
      position: 'absolute',
      top: '20px',
      right: '20px',
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column',
      gap: '8px'
    }}>
      <button
        onClick={onRecenter}
        style={{
          ...styles.controlButton,
          padding: '10px',
          borderRadius: '8px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.2s'
        }}
        title="Reset View"
      >
        <RotateCcw className="w-5 h-5" />
      </button>
      
      <button
        onClick={onToggleFullscreen}
        style={{
          ...styles.controlButton,
          padding: '10px',
          borderRadius: '8px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.2s'
        }}
        title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
      >
        {isFullscreen ? (
          <Minimize2 className="w-5 h-5" />
        ) : (
          <Maximize2 className="w-5 h-5" />
        )}
      </button>
    </div>
  );
};

// Component to capture map instance
const MapInstanceCapture: React.FC<{ onMapReady: (map: any) => void }> = ({ onMapReady }) => {
  const map = useMap();
  
  useEffect(() => {
    onMapReady(map);
  }, [map, onMapReady]);
  
  return null;
};

// Status summary component
const StatusSummary: React.FC<{ devices: DeviceLocation[] }> = ({ devices }) => {
  const { theme } = useThemeStore();
  const styles = getMapStyles(theme);

  const statusCounts = devices.reduce((acc, device) => {
    acc[device.status] = (acc[device.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div style={{
      position: 'absolute',
      bottom: '20px',
      left: '20px',
      zIndex: 1000,
      ...styles.controlButton,
      padding: '12px 16px',
      borderRadius: '12px',
      display: 'flex',
      gap: '16px',
      alignItems: 'center'
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        fontSize: '13px',
        fontWeight: 700,
        color: 'var(--text-primary)'
      }}>
        <Activity className="w-4 h-4" />
        {devices.length} Devices
      </div>
      
      <div style={{ 
        height: '20px', 
        width: '1px', 
        backgroundColor: 'var(--border-default)' 
      }} />
      
      <div style={{ display: 'flex', gap: '12px', fontSize: '12px', fontWeight: 600 }}>
        {statusCounts.operational && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#10B981'
            }}></span>
            <span style={{ color: 'var(--text-secondary)' }}>
              {statusCounts.operational} OK
            </span>
          </div>
        )}
        
        {statusCounts.warning && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#F59E0B'
            }}></span>
            <span style={{ color: 'var(--text-secondary)' }}>
              {statusCounts.warning} Warning
            </span>
          </div>
        )}
        
        {statusCounts.critical && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#DC2626'
            }}></span>
            <span style={{ color: 'var(--text-secondary)' }}>
              {statusCounts.critical} Critical
            </span>
          </div>
        )}
        
        {statusCounts.offline && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#6B7280'
            }}></span>
            <span style={{ color: 'var(--text-secondary)' }}>
              {statusCounts.offline} Offline
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export const MapView: React.FC = () => {
  const navigate = useNavigate();
  const { theme } = useThemeStore();
  const { isAdmin } = usePermissions();
  const { selectedLocationKey, selectedDeviceId, selectDevice } = useNavigationStore();
  const { systemState } = useIncidentStore();
  
  const [devices, setDevices] = useState<DeviceLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mapConfig] = useState(DEFAULT_MAP_CONFIG);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<DeviceLocation | null>(null);
  const [mapInstance, setMapInstance] = useState<any>(null);

  const mapTiles = theme === 'dark' ? getDarkMapTiles() : getLightMapTiles();
  const styles = getMapStyles(theme);
  const emergencyMode = systemState.mode !== 'normal';
  
  // Sync with navigation store - center map on selected location or device
  useEffect(() => {
    if (!mapInstance || !devices.length) return;
    
    if (selectedDeviceId) {
      // Find and center on selected device
      const device = devices.find(d => d.id === selectedDeviceId);
      if (device) {
        mapInstance.flyTo([device.position.lat, device.position.lng], 15, {
          duration: 1.0
        });
        setSelectedDevice(device);
      }
    } else if (selectedLocationKey) {
      // Center on location (average of all devices at that location)
      const locationDevices = devices.filter(d => {
        // Match location by normalized name
        return d.name.toLowerCase().includes(selectedLocationKey.replace(/_/g, ' '));
      });
      
      if (locationDevices.length > 0) {
        const avgLat = locationDevices.reduce((sum, d) => sum + d.position.lat, 0) / locationDevices.length;
        const avgLng = locationDevices.reduce((sum, d) => sum + d.position.lng, 0) / locationDevices.length;
        mapInstance.flyTo([avgLat, avgLng], 13, {
          duration: 1.0
        });
      }
    }
  }, [selectedDeviceId, selectedLocationKey, devices, mapInstance]);

  // Load devices from API
  useEffect(() => {
    const loadDevices = async () => {
      try {
        setLoading(true);
        const response = await authenticatedGet('/devices');
        
        // Convert API response to DeviceLocation format
        const loadedDevices: DeviceLocation[] = response.devices
          .filter((d: any) => d.is_enabled) // Only show enabled devices
          .map((d: any) => ({
            id: d.id,
            name: d.name,
            type: d.type,
            status: d.status,
            position: d.position,
            metadata: {
              deviceId: d.metadata.device_id,
              simNumber: d.metadata.sim_number,
              installDate: d.metadata.install_date,
              lastSeen: d.last_seen
            },
            metrics: {
              tds: null, // Will be populated from ThingSpeak
              temperature: null,
              voltage: null
            },
            thresholds: {
              tdsMax: d.thresholds.tds_max
            }
          }));
        
        setDevices(loadedDevices);
        setError(null);
      } catch (err: any) {
        console.error('Failed to load devices:', err);
        // Fallback to sample devices if API fails
        setDevices(SAMPLE_DEVICES);
        setError('Using sample data - API unavailable');
      } finally {
        setLoading(false);
      }
    };
    
    loadDevices();
    
    // Refresh devices every 30 seconds
    const interval = setInterval(loadDevices, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleRecenter = () => {
    // Will be handled by MapControls component with map instance
  };

  const handleDeviceClick = (device: DeviceLocation) => {
    setSelectedDevice(device);
    selectDevice(device.id); // Update navigation store
    navigate(`/device/${device.id}`); // Navigate to device dashboard
  };

  if (loading) {
    return (
      <div style={{
        width: '100%',
        height: 'calc(100vh - 100px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...styles.container
      }}>
        <div style={{ textAlign: 'center' }}>
          <MapIcon className="w-16 h-16 mx-auto mb-4 animate-pulse" style={{ color: 'var(--brand-primary)' }} />
          <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
            Loading Infrastructure Map
          </div>
          <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            Fetching device locations...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      width: '100%',
      height: isFullscreen ? '100vh' : 'calc(100vh - 100px)',
      position: isFullscreen ? 'fixed' : 'relative',
      top: isFullscreen ? 0 : 'auto',
      left: isFullscreen ? 0 : 'auto',
      zIndex: isFullscreen ? 9999 : 'auto',
      ...styles.container
    }}>
      {/* Map Header */}
      <div style={{
        position: 'absolute',
        top: '20px',
        left: '20px',
        zIndex: 1000,
        ...styles.controlButton,
        padding: '12px 20px',
        borderRadius: '12px'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, var(--brand-primary), var(--brand-secondary))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <MapIcon className="w-5 h-5 text-white" />
            </div>
            <div>
              <div style={{
                fontSize: '16px',
                fontWeight: 800,
                color: 'var(--text-primary)',
                lineHeight: 1.2
              }}>
                {mapConfig.name}
              </div>
              <div style={{
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--text-tertiary)'
              }}>
                {mapConfig.description}
              </div>
            </div>
          </div>
          
          {isAdmin && (
            <div style={{
              marginLeft: '8px',
              paddingLeft: '12px',
              borderLeft: '1px solid var(--border-default)'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '10px',
                fontWeight: 700,
                color: 'var(--brand-primary)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px'
              }}>
                <Shield className="w-3 h-3" />
                Admin View
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div style={{
          position: 'absolute',
          top: '90px',
          left: '20px',
          zIndex: 1000,
          ...styles.controlButton,
          padding: '12px 16px',
          borderRadius: '10px',
          backgroundColor: 'var(--status-warning-bg)',
          border: '1px solid var(--status-warning-border)',
          maxWidth: '400px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '12px',
            fontWeight: 600,
            color: 'var(--status-warning-text)'
          }}>
            <AlertTriangle className="w-4 h-4" />
            {error}
          </div>
        </div>
      )}

      {/* Leaflet Map */}
      <MapContainer
        center={[mapConfig.center.lat, mapConfig.center.lng]}
        zoom={mapConfig.zoom}
        zoomControl={false}
        style={{ width: '100%', height: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          url={mapTiles.url}
          attribution={mapTiles.attribution}
          subdomains={mapTiles.subdomains}
          maxZoom={mapTiles.maxZoom}
        />
        
        <ZoomControl position="bottomright" />
        
        {/* Incident Alarm Mode - auto-focus on emergencies */}
        {emergencyMode && <IncidentAlarmMode />}
        
        <MapInstanceCapture onMapReady={setMapInstance} />
        
        <MapControls 
          onRecenter={handleRecenter}
          isFullscreen={isFullscreen}
          onToggleFullscreen={() => setIsFullscreen(!isFullscreen)}
        />
        
        {/* Device Markers */}
        {devices.map(device => (
          <DeviceMarker
            key={device.id}
            device={device}
            onClick={handleDeviceClick}
          />
        ))}
      </MapContainer>

      {/* Status Summary */}
      <StatusSummary devices={devices} />
    </div>
  );
};
