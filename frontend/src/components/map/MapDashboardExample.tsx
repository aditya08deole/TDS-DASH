/**
 * Example: Motion-Enhanced Map Dashboard
 * Demonstrates spatial attention system integration
 */

import React, { useState } from 'react';
import { MapContainer, TileLayer } from 'react-leaflet';
import { MotionMapMarker } from './MotionMapMarker';
import { MotionMapEffect } from './MotionMapEffect';
import { BaseIncident } from '../../utils/dataAggregation';
import { SeverityLevel } from '../../services/motion/severityMotion';
import 'leaflet/dist/leaflet.css';
import '../../styles/mapMotion.css';

interface MapIncident extends BaseIncident {
  position: [number, number];
}

export const MapDashboardExample: React.FC = () => {
  const [incidents, setIncidents] = useState<MapIncident[]>([
    {
      id: 'inc-1',
      severity: 'critical',
      status: 'active',
      description: 'High temperature at Pump Station A',
      detectedAt: new Date().toISOString(),
      location: { id: 'loc-1', name: 'Pump Station A', region: 'North' },
      position: [40.7128, -74.0060] // NYC coordinates
    },
    {
      id: 'inc-2',
      severity: 'major',
      status: 'active',
      description: 'Pressure fluctuation at Valve B',
      detectedAt: new Date().toISOString(),
      location: { id: 'loc-2', name: 'Valve B', region: 'South' },
      position: [40.7580, -73.9855] // Times Square
    }
  ]);

  const [selectedIncident, setSelectedIncident] = useState<string | null>(null);
  const [focusTarget, setFocusTarget] = useState<[number, number] | null>(null);

  const handleMarkerClick = (incidentId: string) => {
    setSelectedIncident(incidentId);
    const incident = incidents.find(i => i.id === incidentId);
    if (incident) {
      setFocusTarget(incident.position);
    }
  };

  const handleNewCriticalIncident = () => {
    const newIncident: MapIncident = {
      id: `inc-${Date.now()}`,
      severity: 'emergency',
      status: 'active',
      description: 'EMERGENCY: System failure detected',
      detectedAt: new Date().toISOString(),
      location: { id: 'new-loc', name: 'Emergency Location', region: 'Central' },
      position: [40.7489, -73.9680] // Grand Central
    };
    
    setIncidents(prev => [...prev, newIncident]);
    
    // Auto-focus on new critical incident
    setFocusTarget(newIncident.position);
    setSelectedIncident(newIncident.id);
  };

  return (
    <div style={{ height: '100vh', width: '100vw', display: 'flex', flexDirection: 'column' }}>
      {/* Control Panel */}
      <div style={{ 
        padding: '16px', 
        background: '#2c3e50', 
        color: '#fff',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <h1 style={{ margin: 0, fontSize: '20px' }}>
          Spatial Attention Dashboard
        </h1>
        <button
          onClick={handleNewCriticalIncident}
          style={{
            padding: '10px 20px',
            background: '#e74c3c',
            color: '#fff',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          Simulate Emergency Incident
        </button>
      </div>

      {/* Incident List Sidebar */}
      <div style={{ display: 'flex', flex: 1 }}>
        <div style={{ 
          width: '300px', 
          background: '#34495e', 
          color: '#fff',
          padding: '16px',
          overflowY: 'auto'
        }}>
          <h2 style={{ margin: '0 0 16px 0', fontSize: '16px' }}>
            Active Incidents ({incidents.filter(i => i.status === 'active').length})
          </h2>
          {incidents.map(incident => (
            <div
              key={incident.id}
              onClick={() => handleMarkerClick(incident.id)}
              style={{
                padding: '12px',
                marginBottom: '8px',
                background: selectedIncident === incident.id ? '#3498db' : '#2c3e50',
                borderRadius: '6px',
                cursor: 'pointer',
                borderLeft: `4px solid ${
                  incident.severity === 'emergency' ? '#b71c1c' :
                  incident.severity === 'critical' ? '#f44336' :
                  incident.severity === 'major' ? '#ff9800' : '#4caf50'
                }`
              }}
            >
              <div style={{ 
                fontSize: '11px', 
                fontWeight: 'bold', 
                textTransform: 'uppercase',
                marginBottom: '4px'
              }}>
                {incident.severity}
              </div>
              <div style={{ fontSize: '13px', marginBottom: '4px' }}>
                {incident.description}
              </div>
              <div style={{ fontSize: '11px', opacity: 0.7 }}>
                {incident.location?.name}
              </div>
            </div>
          ))}
        </div>

        {/* Map Container */}
        <div style={{ flex: 1, position: 'relative' }}>
          <MapContainer
            center={[40.7489, -73.9680]}
            zoom={13}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            
            {/* Motion Control Component */}
            <MotionMapEffect
              focusTarget={focusTarget}
              focusZoom={15}
              isSpotlightActive={!!selectedIncident}
            />
            
            {/* Motion-Enhanced Markers */}
            {incidents.map(incident => (
              <MotionMapMarker
                key={incident.id}
                id={incident.id}
                position={incident.position}
                severity={incident.severity as SeverityLevel}
                isSelected={selectedIncident === incident.id}
                onClick={() => handleMarkerClick(incident.id)}
              />
            ))}
          </MapContainer>

          {/* Overlay Info */}
          {selectedIncident && (
            <div style={{
              position: 'absolute',
              bottom: '20px',
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'rgba(0,0,0,0.8)',
              color: '#fff',
              padding: '12px 20px',
              borderRadius: '8px',
              zIndex: 1000,
              maxWidth: '400px',
              textAlign: 'center'
            }}>
              <strong>
                {incidents.find(i => i.id === selectedIncident)?.description}
              </strong>
              <div style={{ marginTop: '8px', fontSize: '12px', opacity: 0.8 }}>
                Click elsewhere or press ESC to deselect
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div style={{
        background: '#ecf0f1',
        padding: '12px 16px',
        borderTop: '1px solid #bdc3c7',
        display: 'flex',
        gap: '24px',
        fontSize: '13px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ 
            width: '16px', 
            height: '16px', 
            borderRadius: '50%',
            background: '#4caf50',
            border: '2px solid #fff'
          }} />
          <span>Minor</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ 
            width: '16px', 
            height: '16px', 
            borderRadius: '50%',
            background: '#ff9800',
            border: '2px solid #fff'
          }} />
          <span>Major</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ 
            width: '16px', 
            height: '16px', 
            borderRadius: '50%',
            background: '#f44336',
            border: '2px solid #fff',
            boxShadow: '0 0 0 4px rgba(244,67,54,0.3)'
          }} />
          <span>Critical (pulsing)</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ 
            width: '16px', 
            height: '16px', 
            borderRadius: '50%',
            background: '#b71c1c',
            border: '2px solid #fff',
            boxShadow: '0 0 0 4px rgba(183,28,28,0.4)'
          }} />
          <span>Emergency (pulsing)</span>
        </div>
        <div style={{ marginLeft: 'auto', fontStyle: 'italic', opacity: 0.7 }}>
          "Where" before "What" - Spatial awareness first
        </div>
      </div>
    </div>
  );
};

export default MapDashboardExample;
