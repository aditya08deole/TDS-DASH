import React from 'react';
import { Marker, Popup, Tooltip } from 'react-leaflet';
import { divIcon } from 'leaflet';
import { DeviceLocation, DeviceStatus, DeviceType } from '../../types/device';
import { Droplets, Activity, Gauge, Wind } from 'lucide-react';
import { format } from 'date-fns';

interface DeviceMarkerProps {
  device: DeviceLocation;
  onClick?: (device: DeviceLocation) => void;
}

const getStatusColor = (status: DeviceStatus): string => {
  switch (status) {
    case 'operational':
      return '#10B981'; // success green
    case 'warning':
      return '#F59E0B'; // warning amber
    case 'critical':
      return '#DC2626'; // critical red
    case 'offline':
      return '#6B7280'; // neutral gray
  }
};

const getDeviceIcon = (type: DeviceType): string => {
  switch (type) {
    case 'tank':
      return '🏗️';
    case 'borewell':
      return '🚰';
    case 'meter':
      return '⚡';
    case 'pipeline':
      return '🔧';
    case 'sensor':
      return '📡';
  }
};

const createDeviceIcon = (device: DeviceLocation) => {
  const statusColor = getStatusColor(device.status);
  const icon = getDeviceIcon(device.type);
  
  return divIcon({
    className: 'custom-device-marker',
    html: `
      <div style="position: relative; display: flex; align-items: center; justify-content: center;">
        <!-- Pulse ring for critical/warning states -->
        ${device.status === 'critical' || device.status === 'warning' ? `
          <div style="
            position: absolute;
            width: 40px;
            height: 40px;
            background: ${statusColor};
            border-radius: 50%;
            opacity: 0.3;
            animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
          "></div>
        ` : ''}
        
        <!-- Main marker -->
        <div style="
          position: relative;
          width: 32px;
          height: 32px;
          background: ${statusColor};
          border: 3px solid white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
          cursor: pointer;
          transition: transform 0.2s;
        "
        onmouseover="this.style.transform='scale(1.15)'"
        onmouseout="this.style.transform='scale(1)'"
        >
          ${icon}
        </div>
      </div>
      
      <style>
        @keyframes pulse {
          0%, 100% {
            transform: scale(1);
            opacity: 0.3;
          }
          50% {
            transform: scale(1.2);
            opacity: 0.1;
          }
        }
      </style>
    `,
    iconSize: [40, 40],
    iconAnchor: [20, 20]
  });
};

export const DeviceMarker: React.FC<DeviceMarkerProps> = ({ device, onClick }) => {
  const isCritical = device.metrics.tds > device.thresholds.tdsMax;
  const statusColor = getStatusColor(device.status);
  
  return (
    <Marker
      position={[device.position.lat, device.position.lng]}
      icon={createDeviceIcon(device)}
      eventHandlers={{
        click: () => onClick?.(device)
      }}
    >
      {/* Hover Tooltip */}
      <Tooltip
        direction="top"
        offset={[0, -20]}
        opacity={0.95}
        permanent={false}
      >
        <div style={{
          minWidth: '200px',
          padding: '8px',
          fontFamily: 'system-ui, -apple-system, sans-serif'
        }}>
          <div style={{
            fontSize: '13px',
            fontWeight: 700,
            color: '#1F2937',
            marginBottom: '6px'
          }}>
            {device.name}
          </div>
          <div style={{
            fontSize: '11px',
            color: '#6B7280',
            marginBottom: '8px'
          }}>
            {device.metadata.deviceId}
          </div>
          <div style={{
            display: 'flex',
            gap: '12px',
            fontSize: '11px'
          }}>
            <div>
              <span style={{ color: '#6B7280' }}>TDS: </span>
              <span style={{
                fontWeight: 700,
                color: isCritical ? '#DC2626' : '#10B981'
              }}>
                {device.metrics.tds} PPM
              </span>
            </div>
            <div>
              <span style={{ color: '#6B7280' }}>Temp: </span>
              <span style={{ fontWeight: 600 }}>
                {device.metrics.temperature}°C
              </span>
            </div>
          </div>
        </div>
      </Tooltip>

      {/* Click Popup - Detailed Info */}
      <Popup
        maxWidth={320}
        minWidth={280}
        closeButton={true}
      >
        <div style={{
          padding: '12px',
          fontFamily: 'system-ui, -apple-system, sans-serif'
        }}>
          {/* Header */}
          <div style={{
            marginBottom: '12px',
            borderBottom: '2px solid #E5E7EB',
            paddingBottom: '10px'
          }}>
            <div style={{
              fontSize: '16px',
              fontWeight: 800,
              color: '#111827',
              marginBottom: '4px'
            }}>
              {device.name}
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '12px'
            }}>
              <span style={{
                display: 'inline-block',
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                backgroundColor: statusColor
              }}></span>
              <span style={{
                fontWeight: 600,
                color: '#374151',
                textTransform: 'capitalize'
              }}>
                {device.status}
              </span>
              <span style={{ color: '#9CA3AF' }}>•</span>
              <span style={{ color: '#6B7280' }}>
                {device.metadata.deviceId}
              </span>
            </div>
          </div>

          {/* Metrics Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '10px',
            marginBottom: '12px'
          }}>
            <div style={{
              padding: '8px',
              backgroundColor: isCritical ? '#FEE2E2' : '#D1FAE5',
              borderRadius: '8px',
              border: `2px solid ${isCritical ? '#DC2626' : '#10B981'}`
            }}>
              <div style={{
                fontSize: '10px',
                fontWeight: 600,
                color: '#6B7280',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: '4px'
              }}>
                TDS Level
              </div>
              <div style={{
                fontSize: '20px',
                fontWeight: 900,
                color: isCritical ? '#DC2626' : '#10B981'
              }}>
                {device.metrics.tds}
                <span style={{ fontSize: '12px', fontWeight: 600 }}> PPM</span>
              </div>
            </div>

            <div style={{
              padding: '8px',
              backgroundColor: '#F3F4F6',
              borderRadius: '8px',
              border: '2px solid #D1D5DB'
            }}>
              <div style={{
                fontSize: '10px',
                fontWeight: 600,
                color: '#6B7280',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                marginBottom: '4px'
              }}>
                Temperature
              </div>
              <div style={{
                fontSize: '20px',
                fontWeight: 900,
                color: '#374151'
              }}>
                {device.metrics.temperature}
                <span style={{ fontSize: '12px', fontWeight: 600 }}>°C</span>
              </div>
            </div>
          </div>

          {/* Metadata */}
          <div style={{
            fontSize: '11px',
            color: '#6B7280',
            borderTop: '1px solid #E5E7EB',
            paddingTop: '10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px'
          }}>
            <div>
              <span style={{ fontWeight: 600 }}>Last Seen: </span>
              {format(new Date(device.metadata.lastSeen), 'MMM dd, yyyy HH:mm')}
            </div>
            <div>
              <span style={{ fontWeight: 600 }}>Installed: </span>
              {format(new Date(device.metadata.installDate), 'MMM dd, yyyy')}
            </div>
            {device.metadata.simNumber && (
              <div>
                <span style={{ fontWeight: 600 }}>SIM: </span>
                {device.metadata.simNumber}
              </div>
            )}
          </div>

          {/* Action Button */}
          <button
            onClick={() => {
              // Navigate to device detail view
              window.location.href = `/device/${device.id}`;
            }}
            style={{
              width: '100%',
              marginTop: '12px',
              padding: '10px',
              backgroundColor: '#3B82F6',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'background-color 0.2s'
            }}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#2563EB'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = '#3B82F6'}
          >
            View Detailed Dashboard →
          </button>
        </div>
      </Popup>
    </Marker>
  );
};
