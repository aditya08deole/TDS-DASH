import React, { useState, useEffect } from 'react';
import { AlertTriangle, Wifi, WifiOff, Settings, RefreshCw, Clock } from 'lucide-react';
import { Incident } from '../../types/incident';
import { formatTimestamp, formatRelativeTime } from '../../utils/timeIntelligence';

export interface TimelineEvent {
  id: string;
  timestamp: Date | string;
  type: 'incident' | 'alert' | 'device-restart' | 'connectivity-loss' | 'config-change' | 'resolution';
  severity?: 'informational' | 'warning' | 'critical' | 'emergency';
  title: string;
  description: string;
  deviceId?: string;
  locationName?: string;
  metadata?: Record<string, any>;
}

interface EventTimelineProps {
  events: TimelineEvent[];
  incidents?: Incident[];
  timeRange?: { start: Date; end: Date };
  height?: number;
}

/**
 * Event Timeline Visualization
 * Correlates alerts, incidents, and system events on single time axis
 */

const EventTimeline: React.FC<EventTimelineProps> = ({
  events,
  incidents = [],
  timeRange,
  height = 400
}) => {
  const [filter, setFilter] = useState<'all' | TimelineEvent['type']>('all');
  const [selectedEvent, setSelectedEvent] = useState<TimelineEvent | null>(null);
  
  // Auto-generate timeline range if not provided
  const effectiveRange = timeRange || {
    start: new Date(Date.now() - 24 * 60 * 60 * 1000),
    end: new Date()
  };
  
  // Filter and sort events
  const filteredEvents = events
    .filter(e => filter === 'all' || e.type === filter)
    .sort((a, b) => {
      const dateA = typeof a.timestamp === 'string' ? new Date(a.timestamp) : a.timestamp;
      const dateB = typeof b.timestamp === 'string' ? new Date(b.timestamp) : b.timestamp;
      return dateB.getTime() - dateA.getTime();
    });
  
  const getEventIcon = (type: TimelineEvent['type']) => {
    switch (type) {
      case 'incident':
        return AlertTriangle;
      case 'alert':
        return AlertTriangle;
      case 'device-restart':
        return RefreshCw;
      case 'connectivity-loss':
        return WifiOff;
      case 'config-change':
        return Settings;
      case 'resolution':
        return RefreshCw;
      default:
        return Clock;
    }
  };
  
  const getEventColor = (event: TimelineEvent) => {
    if (event.severity) {
      switch (event.severity) {
        case 'emergency':
          return '#dc2626';
        case 'critical':
          return '#ea580c';
        case 'warning':
          return '#f59e0b';
        case 'informational':
          return '#3b82f6';
      }
    }
    
    switch (event.type) {
      case 'incident':
        return '#dc2626';
      case 'alert':
        return '#f59e0b';
      case 'device-restart':
        return '#8b5cf6';
      case 'connectivity-loss':
        return '#dc2626';
      case 'config-change':
        return '#3b82f6';
      case 'resolution':
        return '#10b981';
      default:
        return '#6b7280';
    }
  };
  
  const filterOptions: Array<{ value: 'all' | TimelineEvent['type']; label: string }> = [
    { value: 'all', label: 'All Events' },
    { value: 'incident', label: 'Incidents' },
    { value: 'alert', label: 'Alerts' },
    { value: 'device-restart', label: 'Device Restarts' },
    { value: 'connectivity-loss', label: 'Connectivity' },
    { value: 'config-change', label: 'Configuration' }
  ];
  
  return (
    <div style={{
      backgroundColor: 'var(--bg-secondary)',
      border: '1px solid var(--border-default)',
      borderRadius: '12px',
      overflow: 'hidden'
    }}>
      {/* Header */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid var(--border-default)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div>
          <h3 style={{
            fontSize: '16px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            marginBottom: '4px'
          }}>
            Event Timeline
          </h3>
          <div style={{
            fontSize: '12px',
            color: 'var(--text-secondary)',
            fontWeight: 500
          }}>
            {formatTimestamp(effectiveRange.start, 'full')} — {formatTimestamp(effectiveRange.end, 'time')}
          </div>
        </div>
        
        {/* Filter */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {filterOptions.map(opt => (
            <button
              key={opt.value}
              onClick={() => setFilter(opt.value)}
              style={{
                padding: '6px 12px',
                backgroundColor: filter === opt.value ? 'var(--primary-color)' : 'transparent',
                color: filter === opt.value ? 'white' : 'var(--text-secondary)',
                border: `1px solid ${filter === opt.value ? 'var(--primary-color)' : 'var(--border-default)'}`,
                borderRadius: '6px',
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      
      {/* Timeline */}
      <div style={{
        maxHeight: `${height}px`,
        overflowY: 'auto',
        padding: '20px'
      }}>
        <div style={{ position: 'relative' }}>
          {/* Timeline line */}
          <div style={{
            position: 'absolute',
            left: '20px',
            top: 0,
            bottom: 0,
            width: '2px',
            backgroundColor: 'var(--border-default)'
          }} />
          
          {/* Events */}
          {filteredEvents.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '40px',
              color: 'var(--text-secondary)'
            }}>
              No events to display
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {filteredEvents.map((event, idx) => {
                const Icon = getEventIcon(event.type);
                const color = getEventColor(event);
                const timestamp = typeof event.timestamp === 'string' ? new Date(event.timestamp) : event.timestamp;
                
                return (
                  <div
                    key={event.id}
                    style={{
                      position: 'relative',
                      paddingLeft: '50px',
                      cursor: 'pointer'
                    }}
                    onClick={() => setSelectedEvent(event)}
                  >
                    {/* Event dot */}
                    <div style={{
                      position: 'absolute',
                      left: '11px',
                      top: '4px',
                      width: '20px',
                      height: '20px',
                      backgroundColor: color,
                      borderRadius: '50%',
                      border: '3px solid var(--bg-secondary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      zIndex: 1
                    }}>
                      <Icon size={10} color="white" />
                    </div>
                    
                    {/* Event card */}
                    <div style={{
                      padding: '12px 16px',
                      backgroundColor: selectedEvent?.id === event.id ? 'var(--bg-tertiary)' : 'var(--bg-primary)',
                      border: `1px solid ${selectedEvent?.id === event.id ? color : 'var(--border-default)'}`,
                      borderRadius: '8px',
                      transition: 'all 0.2s'
                    }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        marginBottom: '6px'
                      }}>
                        <div style={{
                          fontSize: '13px',
                          fontWeight: 700,
                          color: 'var(--text-primary)'
                        }}>
                          {event.title}
                        </div>
                        <div style={{
                          fontSize: '11px',
                          color: 'var(--text-tertiary)',
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                          marginLeft: '12px'
                        }}>
                          {formatRelativeTime(timestamp)}
                        </div>
                      </div>
                      
                      <div style={{
                        fontSize: '12px',
                        color: 'var(--text-secondary)',
                        lineHeight: '1.5',
                        marginBottom: '8px'
                      }}>
                        {event.description}
                      </div>
                      
                      {(event.locationName || event.deviceId) && (
                        <div style={{
                          display: 'flex',
                          gap: '12px',
                          fontSize: '11px',
                          color: 'var(--text-tertiary)'
                        }}>
                          {event.locationName && <span>📍 {event.locationName}</span>}
                          {event.deviceId && <span style={{ fontFamily: 'monospace' }}>{event.deviceId}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      
      {/* Event Count Footer */}
      <div style={{
        padding: '12px 20px',
        borderTop: '1px solid var(--border-default)',
        backgroundColor: 'var(--bg-tertiary)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <span style={{
          fontSize: '12px',
          color: 'var(--text-secondary)',
          fontWeight: 600
        }}>
          Showing {filteredEvents.length} of {events.length} events
        </span>
        <span style={{
          fontSize: '11px',
          color: 'var(--text-tertiary)',
          fontWeight: 600
        }}>
          Updated {formatRelativeTime(new Date())}
        </span>
      </div>
    </div>
  );
};

export default EventTimeline;
