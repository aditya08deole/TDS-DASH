import { create } from 'zustand';

interface DeviceSummary {
  id: string;
  name: string;
  type: string;
  status: string;
  device_id: string;
  last_seen: string | null;
  is_validated: boolean;
}

interface LocationSummary {
  location_name: string;
  location_key: string;
  device_count: number;
  status_distribution: Record<string, number>;
  center_position: { lat: number; lng: number };
  devices: DeviceSummary[];
  has_alerts: boolean;
  has_critical: boolean;
}

interface NavigationHierarchy {
  total_locations: number;
  total_devices: number;
  locations: LocationSummary[];
}

interface NavigationState {
  // Data
  hierarchy: NavigationHierarchy | null;
  loading: boolean;
  error: string | null;
  
  // Selection state
  selectedLocationKey: string | null;
  selectedDeviceId: string | null;
  expandedLocations: Set<string>;
  
  // Search state
  searchQuery: string;
  searchResults: any | null;
  
  // UI state
  isNavigatorOpen: boolean;
  
  // Actions
  setHierarchy: (hierarchy: NavigationHierarchy) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  selectLocation: (locationKey: string | null) => void;
  selectDevice: (deviceId: string | null) => void;
  toggleLocation: (locationKey: string) => void;
  expandLocation: (locationKey: string) => void;
  collapseLocation: (locationKey: string) => void;
  setSearchQuery: (query: string) => void;
  setSearchResults: (results: any) => void;
  toggleNavigator: () => void;
  setNavigatorOpen: (open: boolean) => void;
  reset: () => void;
}

export const useNavigationStore = create<NavigationState>((set) => ({
  // Initial state
  hierarchy: null,
  loading: false,
  error: null,
  selectedLocationKey: null,
  selectedDeviceId: null,
  expandedLocations: new Set<string>(),
  searchQuery: '',
  searchResults: null,
  isNavigatorOpen: true,
  
  // Actions
  setHierarchy: (hierarchy) => set({ hierarchy, error: null }),
  
  setLoading: (loading) => set({ loading }),
  
  setError: (error) => set({ error }),
  
  selectLocation: (locationKey) => set((state) => {
    // When selecting a location, auto-expand it and clear device selection
    const newExpanded = new Set(state.expandedLocations);
    if (locationKey) {
      newExpanded.add(locationKey);
    }
    return {
      selectedLocationKey: locationKey,
      selectedDeviceId: null,
      expandedLocations: newExpanded
    };
  }),
  
  selectDevice: (deviceId) => set({ 
    selectedDeviceId: deviceId,
    // Keep location selection when selecting device
  }),
  
  toggleLocation: (locationKey) => set((state) => {
    const newExpanded = new Set(state.expandedLocations);
    if (newExpanded.has(locationKey)) {
      newExpanded.delete(locationKey);
    } else {
      newExpanded.add(locationKey);
    }
    return { expandedLocations: newExpanded };
  }),
  
  expandLocation: (locationKey) => set((state) => {
    const newExpanded = new Set(state.expandedLocations);
    newExpanded.add(locationKey);
    return { expandedLocations: newExpanded };
  }),
  
  collapseLocation: (locationKey) => set((state) => {
    const newExpanded = new Set(state.expandedLocations);
    newExpanded.delete(locationKey);
    return { expandedLocations: newExpanded };
  }),
  
  setSearchQuery: (query) => set({ searchQuery: query }),
  
  setSearchResults: (results) => set({ searchResults: results }),
  
  toggleNavigator: () => set((state) => ({ 
    isNavigatorOpen: !state.isNavigatorOpen 
  })),
  
  setNavigatorOpen: (open) => set({ isNavigatorOpen: open }),
  
  reset: () => set({
    selectedLocationKey: null,
    selectedDeviceId: null,
    expandedLocations: new Set<string>(),
    searchQuery: '',
    searchResults: null,
  }),
}));
