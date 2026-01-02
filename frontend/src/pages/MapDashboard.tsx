import React from 'react';
import { MapView } from '../components/map/MapView';

export const MapDashboard: React.FC = () => {
  return (
    <div style={{
      width: '100%',
      height: '100%',
      overflow: 'hidden'
    }}>
      <MapView />
    </div>
  );
};
