/**
 * Navigation Motion Demo
 * Demonstrates context-preserving transitions
 */

import React, { useState } from 'react';
import { ProgressiveLoader, DASHBOARD_ENTRY_CONFIG } from './ProgressiveLoader';
import { ViewTransition, BreadcrumbNav, AnimatedDropdown } from './ViewTransition';
import { useFocusManagement } from '../../services/motion/useNavigationMotion';
import '../../styles/navigationMotion.css';

type ViewType = 'map' | 'location' | 'device';

interface Location {
  id: string;
  name: string;
  deviceCount: number;
}

interface Device {
  id: string;
  name: string;
  status: string;
}

export const NavigationMotionDemo: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewType>('map');
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const { focusedId, registerElement, setFocus, clearFocus } = useFocusManagement();

  const locations: Location[] = [
    { id: 'loc-1', name: 'Pump Station A', deviceCount: 12 },
    { id: 'loc-2', name: 'Treatment Plant B', deviceCount: 24 },
    { id: 'loc-3', name: 'Reservoir C', deviceCount: 8 }
  ];

  const devices: Device[] = [
    { id: 'dev-1', name: 'Temperature Sensor T-101', status: 'online' },
    { id: 'dev-2', name: 'Pressure Valve P-205', status: 'warning' },
    { id: 'dev-3', name: 'Flow Meter F-330', status: 'online' }
  ];

  const navigateToLocation = (location: Location) => {
    setSelectedLocation(location);
    setSelectedDevice(null);
    setCurrentView('location');
  };

  const navigateToDevice = (device: Device) => {
    setSelectedDevice(device);
    setCurrentView('device');
  };

  const navigateToMap = () => {
    setCurrentView('map');
    setSelectedLocation(null);
    setSelectedDevice(null);
  };

  const getBreadcrumbs = () => {
    const crumbs = [{ label: 'Global Map', path: '/map' }];
    if (selectedLocation) {
      crumbs.push({ label: selectedLocation.name, path: `/location/${selectedLocation.id}` });
    }
    if (selectedDevice) {
      crumbs.push({ label: selectedDevice.name, path: `/device/${selectedDevice.id}` });
    }
    return crumbs;
  };

  const handleBreadcrumbNav = (path: string) => {
    if (path === '/map') {
      navigateToMap();
    } else if (path.includes('/location/')) {
      setCurrentView('location');
      setSelectedDevice(null);
    } else if (path.includes('/device/')) {
      setCurrentView('device');
    }
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto' }}>
      <h1>Navigation & Transition Motion System</h1>
      <p style={{ marginBottom: '24px', color: '#666' }}>
        Context-preserving transitions: "Where did I come from, and where am I now?"
      </p>

      {/* Breadcrumb Navigation */}
      <BreadcrumbNav
        items={getBreadcrumbs()}
        onNavigate={handleBreadcrumbNav}
      />

      {/* View Selector */}
      <div style={{ marginBottom: '24px' }}>
        <AnimatedDropdown
          isOpen={dropdownOpen}
          trigger={
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              style={{
                padding: '10px 16px',
                background: '#2196f3',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontWeight: 600
              }}
            >
              {dropdownOpen ? '▲' : '▼'} Quick Navigation
            </button>
          }
        >
          <div style={{ padding: '8px 0' }}>
            {locations.map((loc) => (
              <div
                key={loc.id}
                onClick={() => {
                  navigateToLocation(loc);
                  setDropdownOpen(false);
                }}
                style={{
                  padding: '10px 16px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
                className="nav-item"
              >
                {loc.name}
              </div>
            ))}
          </div>
        </AnimatedDropdown>
      </div>

      {/* Global Map View */}
      <ViewTransition isActive={currentView === 'map'} direction="down">
        <ProgressiveLoader config={DASHBOARD_ENTRY_CONFIG}>
          <div style={{ background: '#fff', padding: '24px', borderRadius: '8px', border: '1px solid #e0e0e0' }}>
            <h2 className="primary-identifier">Global Infrastructure Map</h2>
            <div className="status-summary" style={{ marginTop: '16px', fontSize: '14px', color: '#666' }}>
              {locations.length} locations • {locations.reduce((acc, l) => acc + l.deviceCount, 0)} devices
            </div>
            <div className="spatial-context" style={{ marginTop: '24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '16px' }}>
              {locations.map((location) => (
                <div
                  key={location.id}
                  ref={(el) => registerElement(location.id, el)}
                  onClick={() => {
                    navigateToLocation(location);
                    import('../../services/motion/navigationMotion').then(({ animateSelectionFeedback }) => {
                      const el = document.querySelector(`[data-location-id="${location.id}"]`) as HTMLElement;
                      if (el) animateSelectionFeedback(el);
                    });
                  }}
                  data-location-id={location.id}
                  className="focusable-element"
                  style={{
                    padding: '16px',
                    background: '#f5f5f5',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    border: '2px solid transparent'
                  }}
                >
                  <strong>{location.name}</strong>
                  <div style={{ marginTop: '8px', fontSize: '13px', color: '#666' }}>
                    {location.deviceCount} devices
                  </div>
                </div>
              ))}
            </div>
          </div>
        </ProgressiveLoader>
      </ViewTransition>

      {/* Location View */}
      <ViewTransition isActive={currentView === 'location'} direction="left">
        {selectedLocation && (
          <ProgressiveLoader config={DASHBOARD_ENTRY_CONFIG}>
            <div style={{ background: '#fff', padding: '24px', borderRadius: '8px', border: '1px solid #e0e0e0' }}>
              <h2 className="primary-identifier">{selectedLocation.name}</h2>
              <div className="status-summary" style={{ marginTop: '16px', fontSize: '14px', color: '#666' }}>
                {selectedLocation.deviceCount} devices • 2 incidents active
              </div>
              <div className="spatial-context" style={{ marginTop: '24px', height: '200px', background: '#e0e0e0', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#666' }}>
                [Location Map Placeholder]
              </div>
              <div className="detailed-analytics" style={{ marginTop: '24px' }}>
                <h3 style={{ marginBottom: '12px' }}>Devices at this Location</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {devices.map((device) => (
                    <div
                      key={device.id}
                      onClick={() => navigateToDevice(device)}
                      style={{
                        padding: '12px',
                        background: '#f5f5f5',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                      className="nav-item"
                    >
                      <span>{device.name}</span>
                      <span style={{
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: 600,
                        background: device.status === 'online' ? '#e8f5e9' : '#fff3e0',
                        color: device.status === 'online' ? '#388e3c' : '#f57c00'
                      }}>
                        {device.status.toUpperCase()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </ProgressiveLoader>
        )}
      </ViewTransition>

      {/* Device View */}
      <ViewTransition isActive={currentView === 'device'} direction="left">
        {selectedDevice && (
          <ProgressiveLoader config={DASHBOARD_ENTRY_CONFIG}>
            <div style={{ background: '#fff', padding: '24px', borderRadius: '8px', border: '1px solid #e0e0e0' }}>
              <h2 className="primary-identifier">{selectedDevice.name}</h2>
              <div className="status-summary" style={{ marginTop: '16px', fontSize: '14px' }}>
                <span style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 600,
                  background: selectedDevice.status === 'online' ? '#e8f5e9' : '#fff3e0',
                  color: selectedDevice.status === 'online' ? '#388e3c' : '#f57c00'
                }}>
                  {selectedDevice.status.toUpperCase()}
                </span>
              </div>
              <div className="spatial-context" style={{ marginTop: '24px', padding: '16px', background: '#f5f5f5', borderRadius: '6px' }}>
                <strong>Current Reading:</strong> 72.5°F
              </div>
              <div className="detailed-analytics" style={{ marginTop: '24px', height: '200px', background: '#e0e0e0', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#666' }}>
                [Device Analytics Chart Placeholder]
              </div>
            </div>
          </ProgressiveLoader>
        )}
      </ViewTransition>

      {/* Guide */}
      <div style={{ marginTop: '32px', padding: '20px', background: '#f5f5f5', borderRadius: '8px', fontSize: '13px' }}>
        <strong style={{ display: 'block', marginBottom: '12px' }}>Navigation Behaviors:</strong>
        <ul style={{ margin: 0, paddingLeft: '20px' }}>
          <li><strong>Progressive Entry:</strong> Content appears in hierarchy (title → status → map → details)</li>
          <li><strong>Selection Feedback:</strong> Brief scale + highlight confirms clicks</li>
          <li><strong>Breadcrumbs:</strong> Click any level to navigate back</li>
          <li><strong>Dropdown:</strong> Smooth expand/collapse animations</li>
          <li><strong>View Transitions:</strong> Entry from direction, exit reverses</li>
          <li><strong>No Theatrics:</strong> Fast, predictable, professional</li>
        </ul>
      </div>
    </div>
  );
};

export default NavigationMotionDemo;
