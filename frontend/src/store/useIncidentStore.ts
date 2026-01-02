import { create } from 'zustand';
import { Incident, IncidentSummary, SystemState, IncidentSeverity, IncidentNote } from '../types/incident';
import { evaluateEscalation, escalateIncident, updateLifecycle } from '../utils/alertGrouping';

interface IncidentStore {
  // State
  systemState: SystemState;
  incidents: Incident[];
  focusedIncidentId: string | null;
  emergencyMode: boolean;
  
  // Actions
  setIncidents: (incidents: Incident[]) => void;
  addIncident: (incident: Incident) => void;
  updateIncident: (id: string, updates: Partial<Incident>) => void;
  acknowledgeIncident: (id: string, acknowledgedBy: string, notes?: string) => void;
  addIncidentNote: (id: string, note: IncidentNote) => void;
  resolveIncident: (id: string, resolvedBy: string) => void;
  focusIncident: (id: string | null) => void;
  clearAllIncidents: () => void;
  evaluateEscalations: () => void;
  
  // Computed
  getMostSevereIncident: () => Incident | null;
  getIncidentsByLocation: (locationKey: string) => Incident[];
  getIncidentsByDevice: (deviceId: string) => Incident[];
}

const calculateSummary = (incidents: Incident[]): IncidentSummary => {
  const criticalCount = incidents.filter(i => i.severity === 'critical').length;
  const emergencyCount = incidents.filter(i => i.severity === 'emergency').length;
  const warningCount = incidents.filter(i => i.severity === 'warning').length;
  
  const uniqueLocations = new Set(incidents.map(i => i.locationKey));
  const uniqueDevices = new Set(incidents.map(i => i.deviceId));
  
  const sortedBySeverity = [...incidents].sort((a, b) => {
    const severityOrder: Record<IncidentSeverity, number> = { 
      emergency: 4, 
      critical: 3, 
      warning: 2, 
      informational: 1 
    };
    return severityOrder[b.severity] - severityOrder[a.severity] || b.priority - a.priority;
  });
  
  const sortedByAge = [...incidents].sort((a, b) => 
    new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  );
  
  return {
    totalIncidents: incidents.length,
    criticalCount,
    emergencyCount,
    degradedCount: warningCount,
    affectedLocations: uniqueLocations.size,
    affectedDevices: uniqueDevices.size,
    mostSevere: sortedBySeverity[0] || null,
    oldestUnresolved: sortedByAge[0] || null
  };
};

const determineSystemSeverity = (incidents: Incident[]): IncidentSeverity => {
  if (incidents.some(i => i.severity === 'emergency')) return 'emergency';
  if (incidents.some(i => i.severity === 'critical')) return 'critical';
  if (incidents.some(i => i.severity === 'warning')) return 'warning';
  return 'informational';
};
};

const determineSystemMode = (incidents: Incident[]): 'normal' | 'incident' | 'emergency' => {
  if (incidents.length === 0) return 'normal';
  const severity = determineSystemSeverity(incidents);
  if (severity === 'emergency') return 'emergency';
  return 'incident';
};

export const useIncidentStore = create<IncidentStore>((set, get) => ({
  systemState: {
    mode: 'normal',
    severity: 'normal',
    activeIncidents: [],
    summary: {
      totalIncidents: 0,
      criticalCount: 0,
      emergencyCount: 0,
      degradedCount: 0,
      affectedLocations: 0,
      affectedDevices: 0,
      mostSevere: null,
      oldestUnresolved: null
    },
    lastUpdate: new Date().toISOString()
  },
  incidents: [],
  focusedIncidentId: null,
  emergencyMode: false,
  
  setIncidents: (incidents: Incident[]) => {
    const summary = calculateSummary(incidents);
    const severity = determineSystemSeverity(incidents);
    const mode = determineSystemMode(incidents);
    
    set({
      incidents,
      emergencyMode: mode === 'emergency',
      systemState: {
        mode,
        severity,
        activeIncidents: incidents,
        summary,
        lastUpdate: new Date().toISOString()
      }
    });
  },
  
  addIncident: (incident: Incident) => {
    const current = get().incidents;
    const updated = [...current, incident];
    get().setIncidents(updated);
  },
  
  updateIncident: (id: string, updates: Partial<Incident>) => {
    const current = get().incidents;
    const updated = current.map(inc => 
      inc.id === id ? { ...inc, ...updates } : inc
    );
    get().setIncidents(updated);
  },
  
  acknowledgeIncident: (id: string, acknowledgedBy: string, notes?: string) => {
    const current = get().incidents;
    const incident = current.find(inc => inc.id === id);
    if (!incident) return;
    
    const newLifecycle = updateLifecycle({ ...incident, acknowledged: true });
    
    get().updateIncident(id, {
      acknowledged: true,
      acknowledgedBy,
      acknowledgedAt: new Date().toISOString(),
      acknowledgedNotes: notes,
      lifecycle: newLifecycle
    });
  },
  
  addIncidentNote: (id: string, note: IncidentNote) => {
    // In full implementation, would append to incident.notes array
    const incident = get().incidents.find(i => i.id === id);
    if (incident) {
      get().updateIncident(id, {
        lastUpdate: new Date().toISOString()
      });
    }
  },
  
  resolveIncident: (id: string, resolvedBy: string) => {
    get().updateIncident(id, {
      lifecycle: 'resolved',
      resolvedAt: new Date().toISOString(),
      lastUpdate: new Date().toISOString()
    });
  },
  
  focusIncident: (id: string | null) => {
    set({ focusedIncidentId: id });
  },
  
  clearAllIncidents: () => {
    get().setIncidents([]);
    set({ focusedIncidentId: null });
  },
  
  evaluateEscalations: () => {
    const current = get().incidents;
    const updated = current.map(incident => {
      if (incident.lifecycle === 'resolved') return incident;
      
      const escalation = evaluateEscalation(incident);
      if (escalation.shouldEscalate) {
        return escalateIncident(incident, escalation);
      }
      
      // Update lifecycle even if not escalating
      return {
        ...incident,
        lifecycle: updateLifecycle(incident)
      };
    });
    
    get().setIncidents(updated);
  },
  
  getMostSevereIncident: () => {
    return get().systemState.summary.mostSevere;
  },
  
  getIncidentsByLocation: (locationKey: string) => {
    return get().incidents.filter(i => i.locationKey === locationKey);
  },
  
  getIncidentsByDevice: (deviceId: string) => {
    return get().incidents.filter(i => i.deviceId === deviceId);
  }
}));
