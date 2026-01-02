/**
 * Device Data Models for Geospatial Infrastructure
 */

export type DeviceType = 'tank' | 'borewell' | 'meter' | 'pipeline' | 'sensor';

export type DeviceStatus = 'operational' | 'warning' | 'critical' | 'offline';

export interface DeviceLocation {
  id: string;
  name: string;
  type: DeviceType;
  status: DeviceStatus;
  position: {
    lat: number;
    lng: number;
  };
  metadata: {
    deviceId: string;
    simNumber?: string;
    installDate: string;
    lastSeen: string;
  };
  metrics: {
    tds: number;
    temperature: number;
    voltage: number;
  };
  thresholds: {
    tdsMax: number;
  };
}

export interface MapConfig {
  center: {
    lat: number;
    lng: number;
  };
  zoom: number;
  bounds?: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  name: string;
  description: string;
}

// Default map configuration (IIIT Hyderabad campus)
export const DEFAULT_MAP_CONFIG: MapConfig = {
  center: {
    lat: 17.4451,
    lng: 78.3489
  },
  zoom: 16,
  bounds: {
    north: 17.4500,
    south: 17.4400,
    east: 78.3550,
    west: 78.3420
  },
  name: 'IIIT Hyderabad Campus',
  description: 'Water Quality Monitoring Network'
};

// Sample device data (will be replaced with API data)
export const SAMPLE_DEVICES: DeviceLocation[] = [
  {
    id: 'device-001',
    name: 'Campus Water Tank - North',
    type: 'tank',
    status: 'operational',
    position: { lat: 17.4465, lng: 78.3475 },
    metadata: {
      deviceId: 'ESP32-NODE-01',
      simNumber: '9876543210',
      installDate: '2024-01-15',
      lastSeen: new Date().toISOString()
    },
    metrics: {
      tds: 125,
      temperature: 28.5,
      voltage: 3.28
    },
    thresholds: {
      tdsMax: 150
    }
  },
  {
    id: 'device-002',
    name: 'Borewell Station - East',
    type: 'borewell',
    status: 'warning',
    position: { lat: 17.4448, lng: 78.3510 },
    metadata: {
      deviceId: 'ESP32-NODE-02',
      simNumber: '9876543211',
      installDate: '2024-02-20',
      lastSeen: new Date().toISOString()
    },
    metrics: {
      tds: 168,
      temperature: 29.2,
      voltage: 3.15
    },
    thresholds: {
      tdsMax: 150
    }
  },
  {
    id: 'device-003',
    name: 'Distribution Point - South',
    type: 'meter',
    status: 'critical',
    position: { lat: 17.4425, lng: 78.3465 },
    metadata: {
      deviceId: 'ESP32-NODE-03',
      simNumber: '9876543212',
      installDate: '2024-03-10',
      lastSeen: new Date().toISOString()
    },
    metrics: {
      tds: 225,
      temperature: 31.8,
      voltage: 2.95
    },
    thresholds: {
      tdsMax: 150
    }
  },
  {
    id: 'device-004',
    name: 'Research Block - Water Monitor',
    type: 'sensor',
    status: 'operational',
    position: { lat: 17.4470, lng: 78.3500 },
    metadata: {
      deviceId: 'ESP32-NODE-04',
      simNumber: '9876543213',
      installDate: '2024-04-05',
      lastSeen: new Date().toISOString()
    },
    metrics: {
      tds: 98,
      temperature: 27.3,
      voltage: 3.35
    },
    thresholds: {
      tdsMax: 150
    }
  }
];
