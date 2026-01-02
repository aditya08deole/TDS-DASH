import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, ChevronRight, ChevronDown, MapPin, AlertTriangle, 
  CheckCircle, XCircle, Wifi, WifiOff, Database, Loader2,
  X, Navigation as NavigationIcon
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useNavigationStore } from '../store/useNavigationStore';
import { authenticatedGet } from '../utils/api';

const DEVICE_TYPE_ICONS: Record<string, string> = {
  tank: '🏗️',
  borewell: '🚰',
  meter: '⚡',
  pipeline: '🔧',
  sensor: '📡'
};

const STATUS_COLORS: Record<string, string> = {
  operational: 'var(--status-success)',
  warning: 'var(--status-warning)',
  critical: 'var(--status-error)',
  offline: 'var(--text-tertiary)',
  disabled: 'var(--text-disabled)',
  pending: 'var(--status-info)'
};

export const GlobalNavigator: React.FC = () => {
  const navigate = useNavigate();
  const {
    hierarchy,
    loading,
    error,
    selectedLocationKey,
    selectedDeviceId,
    expandedLocations,
    searchQuery,
    isNavigatorOpen,
    setHierarchy,
    setLoading,
    setError,
    selectLocation,
    selectDevice,
    toggleLocation,
    setSearchQuery,
    toggleNavigator
  } = useNavigationStore();
  
  const [searchResults, setSearchResults] = useState<any>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  
  // Load navigation hierarchy on mount
  useEffect(() => {
    loadHierarchy();
  }, []);
  
  const loadHierarchy = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await authenticatedGet('/navigation/hierarchy');
      setHierarchy(response);
    } catch (err: any) {
      setError(err.message || 'Failed to load navigation');
    } finally {
      setLoading(false);
    }
  };
  
  // Handle search with debouncing
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    if (searchQuery.length >= 2) {
      setSearchLoading(true);
      searchTimeoutRef.current = setTimeout(async () => {
        try {
          const response = await authenticatedGet(`/navigation/search?q=${encodeURIComponent(searchQuery)}`);
          setSearchResults(response);
        } catch (err) {
          console.error('Search failed:', err);
          setSearchResults(null);
        } finally {
          setSearchLoading(false);
        }
      }, 300);
    } else {
      setSearchResults(null);
      setSearchLoading(false);
    }
    
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery]);
  
  const handleLocationClick = (locationKey: string) => {
    selectLocation(locationKey);
    navigate(`/location/${locationKey}`);
  };
  
  const handleDeviceClick = (deviceId: string) => {
    selectDevice(deviceId);
    navigate(`/device/${deviceId}`);
  };
  
  const handleSearchResultClick = (type: 'location' | 'device', item: any) => {
    setSearchQuery('');
    setSearchResults(null);
    
    if (type === 'location') {
      handleLocationClick(item.location_key);
    } else {
      handleDeviceClick(item.id);
    }
  };
  
  if (!isNavigatorOpen) {
    return (
      <button
        onClick={toggleNavigator}
        style={{
          position: 'fixed',
          left: 0,
          top: '50%',
          transform: 'translateY(-50%)',
          width: '40px',
          height: '80px',
          backgroundColor: 'var(--bg-secondary)',
          border: 'none',
          borderTopRightRadius: '8px',
          borderBottomRightRadius: '8px',
          borderRight: '1px solid var(--border-default)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          transition: 'all 0.2s ease'
        }}
        title="Open Navigator"
      >
        <NavigationIcon size={20} color="var(--text-secondary)" />
      </button>
    );
  }
  
  return (
    <div style={{
      position: 'fixed',
      left: 0,
      top: 0,
      height: '100vh',
      width: '320px',
      backgroundColor: 'var(--bg-primary)',
      borderRight: '1px solid var(--border-default)',
      display: 'flex',
      flexDirection: 'column',
      zIndex: 1000,
      boxShadow: '4px 0 12px rgba(0,0,0,0.1)'
    }}>
      {/* Header */}
      <div style={{
        padding: '16px',
        borderBottom: '1px solid var(--border-default)',
        backgroundColor: 'var(--bg-secondary)'
      }}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          marginBottom: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Database size={20} color="var(--primary-color)" />
            <h3 style={{ 
              margin: 0, 
              fontSize: '16px',
              fontWeight: 600,
              color: 'var(--text-primary)'
            }}>
              Infrastructure
            </h3>
          </div>
          <button
            onClick={toggleNavigator}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '4px',
              display: 'flex',
              alignItems: 'center',
              borderRadius: '4px'
            }}
            title="Close Navigator"
          >
            <X size={18} color="var(--text-secondary)" />
          </button>
        </div>
        
        {/* Search Bar */}
        <div style={{ position: 'relative' }}>
          <Search 
            size={16} 
            color="var(--text-tertiary)"
            style={{
              position: 'absolute',
              left: '10px',
              top: '50%',
              transform: 'translateY(-50%)'
            }}
          />
          <input
            type="text"
            placeholder="Search locations or devices..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 32px 8px 36px',
              backgroundColor: 'var(--bg-tertiary)',
              border: '1px solid var(--border-default)',
              borderRadius: '6px',
              color: 'var(--text-primary)',
              fontSize: '14px',
              outline: 'none',
              transition: 'border-color 0.2s'
            }}
            onFocus={(e) => e.target.style.borderColor = 'var(--primary-color)'}
            onBlur={(e) => e.target.style.borderColor = 'var(--border-default)'}
          />
          {searchLoading && (
            <Loader2 
              size={16} 
              color="var(--text-tertiary)"
              style={{
                position: 'absolute',
                right: '10px',
                top: '50%',
                transform: 'translateY(-50%)',
                animation: 'spin 1s linear infinite'
              }}
            />
          )}
        </div>
        
        {/* Statistics */}
        {hierarchy && (
          <div style={{
            display: 'flex',
            gap: '12px',
            marginTop: '12px',
            fontSize: '13px',
            color: 'var(--text-secondary)'
          }}>
            <span>{hierarchy.total_locations} Locations</span>
            <span>•</span>
            <span>{hierarchy.total_devices} Devices</span>
          </div>
        )}
      </div>
      
      {/* Content */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        overflowX: 'hidden'
      }}>
        {loading && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '40px',
            gap: '8px',
            color: 'var(--text-secondary)'
          }}>
            <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
            <span>Loading infrastructure...</span>
          </div>
        )}
        
        {error && (
          <div style={{
            margin: '16px',
            padding: '12px',
            backgroundColor: 'var(--bg-error)',
            border: '1px solid var(--status-error)',
            borderRadius: '6px',
            color: 'var(--text-primary)',
            fontSize: '14px'
          }}>
            {error}
          </div>
        )}
        
        {/* Search Results */}
        {searchQuery && searchResults && (
          <div style={{ padding: '8px' }}>
            {searchResults.locations.length > 0 && (
              <div style={{ marginBottom: '12px' }}>
                <div style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--text-tertiary)',
                  padding: '8px 12px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Locations
                </div>
                {searchResults.locations.map((location: any) => (
                  <button
                    key={location.location_key}
                    onClick={() => handleSearchResultClick('location', location)}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      textAlign: 'left',
                      background: 'none',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      transition: 'background-color 0.15s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-secondary)'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    <MapPin size={16} color="var(--primary-color)" />
                    <span style={{ 
                      color: 'var(--text-primary)',
                      fontSize: '14px',
                      fontWeight: 500
                    }}>
                      {location.location_name}
                    </span>
                  </button>
                ))}
              </div>
            )}
            
            {searchResults.devices.length > 0 && (
              <div>
                <div style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--text-tertiary)',
                  padding: '8px 12px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  Devices
                </div>
                {searchResults.devices.map((device: any) => (
                  <button
                    key={device.id}
                    onClick={() => handleSearchResultClick('device', device)}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      textAlign: 'left',
                      background: 'none',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      transition: 'background-color 0.15s'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-secondary)'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                  >
                    <span style={{ fontSize: '18px' }}>
                      {DEVICE_TYPE_ICONS[device.type] || '📡'}
                    </span>
                    <div style={{ flex: 1 }}>
                      <div style={{ 
                        color: 'var(--text-primary)',
                        fontSize: '14px',
                        fontWeight: 500
                      }}>
                        {device.name}
                      </div>
                      <div style={{
                        fontSize: '12px',
                        color: 'var(--text-tertiary)',
                        marginTop: '2px'
                      }}>
                        {device.location}
                      </div>
                    </div>
                    <div
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: STATUS_COLORS[device.status]
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
            
            {searchResults.locations.length === 0 && searchResults.devices.length === 0 && (
              <div style={{
                padding: '20px',
                textAlign: 'center',
                color: 'var(--text-tertiary)',
                fontSize: '14px'
              }}>
                No results found
              </div>
            )}
          </div>
        )}
        
        {/* Location Hierarchy */}
        {!searchQuery && hierarchy && hierarchy.locations.length > 0 && (
          <div style={{ padding: '8px' }}>
            {hierarchy.locations.map((location) => (
              <LocationItem
                key={location.location_key}
                location={location}
                isExpanded={expandedLocations.has(location.location_key)}
                isSelected={selectedLocationKey === location.location_key}
                selectedDeviceId={selectedDeviceId}
                onToggle={() => toggleLocation(location.location_key)}
                onLocationClick={() => handleLocationClick(location.location_key)}
                onDeviceClick={handleDeviceClick}
              />
            ))}
          </div>
        )}
        
        {!searchQuery && hierarchy && hierarchy.locations.length === 0 && (
          <div style={{
            padding: '40px 20px',
            textAlign: 'center',
            color: 'var(--text-tertiary)',
            fontSize: '14px'
          }}>
            <Database size={40} color="var(--text-tertiary)" style={{ marginBottom: '12px' }} />
            <div>No locations found</div>
            <div style={{ fontSize: '12px', marginTop: '4px' }}>
              Deploy devices to see them here
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Location Item Component
interface LocationItemProps {
  location: any;
  isExpanded: boolean;
  isSelected: boolean;
  selectedDeviceId: string | null;
  onToggle: () => void;
  onLocationClick: () => void;
  onDeviceClick: (deviceId: string) => void;
}

const LocationItem: React.FC<LocationItemProps> = ({
  location,
  isExpanded,
  isSelected,
  selectedDeviceId,
  onToggle,
  onLocationClick,
  onDeviceClick
}) => {
  return (
    <div style={{ marginBottom: '4px' }}>
      {/* Location Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '10px 12px',
          borderRadius: '6px',
          backgroundColor: isSelected ? 'var(--bg-tertiary)' : 'transparent',
          border: isSelected ? '1px solid var(--primary-color)' : '1px solid transparent',
          transition: 'all 0.15s',
          cursor: 'pointer'
        }}
        onMouseEnter={(e) => {
          if (!isSelected) {
            e.currentTarget.style.backgroundColor = 'var(--bg-secondary)';
          }
        }}
        onMouseLeave={(e) => {
          if (!isSelected) {
            e.currentTarget.style.backgroundColor = 'transparent';
          }
        }}
      >
        {/* Expand Toggle */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '2px',
            display: 'flex',
            alignItems: 'center',
            marginRight: '8px'
          }}
        >
          {isExpanded ? (
            <ChevronDown size={16} color="var(--text-secondary)" />
          ) : (
            <ChevronRight size={16} color="var(--text-secondary)" />
          )}
        </button>
        
        {/* Location Info */}
        <div 
          onClick={onLocationClick}
          style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <MapPin 
            size={16} 
            color={location.has_critical ? 'var(--status-error)' : 'var(--primary-color)'} 
          />
          <div style={{ flex: 1 }}>
            <div style={{
              fontSize: '14px',
              fontWeight: 500,
              color: 'var(--text-primary)'
            }}>
              {location.location_name}
            </div>
            <div style={{
              fontSize: '12px',
              color: 'var(--text-tertiary)',
              marginTop: '2px'
            }}>
              {location.device_count} {location.device_count === 1 ? 'device' : 'devices'}
            </div>
          </div>
          
          {/* Alert Badge */}
          {location.has_critical && (
            <AlertTriangle size={14} color="var(--status-error)" />
          )}
          {location.has_alerts && !location.has_critical && (
            <AlertTriangle size={14} color="var(--status-warning)" />
          )}
        </div>
      </div>
      
      {/* Device List */}
      {isExpanded && (
        <div style={{ paddingLeft: '28px', marginTop: '4px' }}>
          {location.devices.map((device: any) => (
            <button
              key={device.id}
              onClick={() => onDeviceClick(device.id)}
              style={{
                width: '100%',
                padding: '8px 12px',
                textAlign: 'left',
                background: 'none',
                border: selectedDeviceId === device.id ? '1px solid var(--primary-color)' : '1px solid transparent',
                borderRadius: '6px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '2px',
                backgroundColor: selectedDeviceId === device.id ? 'var(--bg-tertiary)' : 'transparent',
                transition: 'all 0.15s'
              }}
              onMouseEnter={(e) => {
                if (selectedDeviceId !== device.id) {
                  e.currentTarget.style.backgroundColor = 'var(--bg-secondary)';
                }
              }}
              onMouseLeave={(e) => {
                if (selectedDeviceId !== device.id) {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }
              }}
            >
              <span style={{ fontSize: '16px' }}>
                {DEVICE_TYPE_ICONS[device.type] || '📡'}
              </span>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: '13px',
                  fontWeight: 500,
                  color: 'var(--text-primary)'
                }}>
                  {device.name}
                </div>
                <div style={{
                  fontSize: '11px',
                  color: 'var(--text-tertiary)',
                  fontFamily: 'monospace',
                  marginTop: '2px'
                }}>
                  {device.device_id}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                {device.is_validated ? (
                  <CheckCircle size={12} color="var(--status-success)" />
                ) : (
                  <XCircle size={12} color="var(--text-tertiary)" />
                )}
                <div
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: STATUS_COLORS[device.status]
                  }}
                  title={device.status}
                />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
