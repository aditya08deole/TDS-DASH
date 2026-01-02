/**
 * Incident Mode Dashboard
 * 
 * Simplified dashboard layout for incident mode.
 * Shows only critical information, hides analytics and configuration.
 */

import React from 'react';
import { Activity, Clock, Users, AlertCircle } from 'lucide-react';
import { useIncidentModeStore, useEmergencySummary } from '../../store/useIncidentModeStore';
import { IncidentModeMap, IncidentModeDeviceList } from './IncidentModeMap';
import { useIncidentStore } from '../../store/useIncidentStore';

export function IncidentModeDashboard() {
  const { mode, config } = useIncidentModeStore();
  const summary = useEmergencySummary();
  const incidents = useIncidentStore(state => state.incidents);
  
  if (!mode?.isActive) return null;
  
  // Get active critical/emergency incidents
  const activeIncidents = incidents.filter(
    i => i.status === 'active' && (i.severity === 'critical' || i.severity === 'emergency')
  );
  
  return (
    <div className="h-full bg-gray-900 overflow-auto">
      <div className="container mx-auto p-6 space-y-6">
        {/* Critical Statistics (above map) */}
        <div className="grid grid-cols-4 gap-4">
          <StatCard
            icon={<AlertCircle className="w-6 h-6" />}
            label="Active Incidents"
            value={activeIncidents.length}
            severity={activeIncidents.length > 0 ? 'critical' : 'normal'}
          />
          <StatCard
            icon={<Activity className="w-6 h-6" />}
            label="Affected Devices"
            value={mode.affectedDeviceIds.length}
            severity="warning"
          />
          <StatCard
            icon={<Clock className="w-6 h-6" />}
            label="Incident Duration"
            value={formatDuration(new Date(mode.activatedAt))}
            severity="normal"
          />
          <StatCard
            icon={<Users className="w-6 h-6" />}
            label="Population at Risk"
            value={summary?.affectedPopulation ? formatPopulation(summary.affectedPopulation) : 'Unknown'}
            severity={summary?.affectedPopulation ? 'warning' : 'normal'}
          />
        </div>
        
        {/* Main content grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[600px]">
          {/* Map - takes 2 columns on large screens */}
          <div className="lg:col-span-2 rounded-lg overflow-hidden border border-gray-700">
            <IncidentModeMap />
          </div>
          
          {/* Incident list and device list */}
          <div className="space-y-4 overflow-auto">
            {/* Active incidents */}
            <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
              <div className="text-gray-400 text-xs uppercase tracking-wide font-semibold mb-3">
                Active Critical Incidents
              </div>
              <div className="space-y-2 max-h-[250px] overflow-auto">
                {activeIncidents.map((incident) => (
                  <IncidentCard
                    key={incident.id}
                    incident={incident}
                    isFocused={incident.id === mode.focusedIncidentId}
                    onFocus={() => {
                      useIncidentModeStore.getState().setFocusedIncident(incident.id);
                    }}
                  />
                ))}
              </div>
            </div>
            
            {/* Affected devices */}
            <IncidentModeDeviceList />
          </div>
        </div>
        
        {/* Recent actions timeline (simplified) */}
        {config.hideSecondaryUI !== true && (
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <div className="text-gray-400 text-xs uppercase tracking-wide font-semibold mb-3">
              Recent Actions
            </div>
            <div className="text-gray-500 text-sm text-center py-4">
              Incident timeline would appear here
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Simplified stat card for incident mode
 */
function StatCard({ 
  icon, 
  label, 
  value, 
  severity 
}: { 
  icon: React.ReactNode; 
  label: string; 
  value: string | number; 
  severity: 'critical' | 'warning' | 'normal';
}) {
  const bgColor = {
    critical: 'bg-red-900/30 border-red-600',
    warning: 'bg-orange-900/30 border-orange-600',
    normal: 'bg-gray-700/30 border-gray-600'
  }[severity];
  
  const iconColor = {
    critical: 'text-red-400',
    warning: 'text-orange-400',
    normal: 'text-gray-400'
  }[severity];
  
  return (
    <div className={`${bgColor} border rounded-lg p-4`}>
      <div className="flex items-center gap-3">
        <div className={iconColor}>
          {icon}
        </div>
        <div className="flex-1">
          <div className="text-gray-400 text-xs uppercase tracking-wide">
            {label}
          </div>
          <div className="text-white text-2xl font-bold mt-1">
            {value}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Incident card for incident mode list
 */
function IncidentCard({ 
  incident, 
  isFocused, 
  onFocus 
}: { 
  incident: any; 
  isFocused: boolean; 
  onFocus: () => void;
}) {
  const severityColor = incident.severity === 'emergency' ? 'bg-red-600' : 'bg-orange-600';
  
  return (
    <div
      onClick={onFocus}
      className={`
        p-3 rounded border cursor-pointer transition-colors
        ${isFocused 
          ? 'bg-blue-900/30 border-blue-500' 
          : 'bg-gray-700/50 border-gray-600 hover:bg-gray-700'
        }
      `}
    >
      <div className="flex items-start gap-2 mb-2">
        <span className={`${severityColor} text-white text-xs px-2 py-0.5 rounded uppercase font-bold`}>
          {incident.severity}
        </span>
        {isFocused && (
          <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded">
            FOCUSED
          </span>
        )}
      </div>
      <div className="text-white font-medium text-sm mb-1">
        {incident.title}
      </div>
      <div className="text-gray-400 text-xs">
        {incident.location} • {formatDuration(new Date(incident.timestamp))} ago
      </div>
    </div>
  );
}

/**
 * Format duration since start
 */
function formatDuration(startTime: Date): string {
  const now = new Date();
  const elapsed = now.getTime() - startTime.getTime();
  const minutes = Math.floor(elapsed / 60000);
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  }
  return `${minutes}m`;
}

/**
 * Format population number
 */
function formatPopulation(pop: number): string {
  if (pop >= 1000000) {
    return `${(pop / 1000000).toFixed(1)}M`;
  } else if (pop >= 1000) {
    return `${Math.floor(pop / 1000)}k`;
  }
  return pop.toString();
}
