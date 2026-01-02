/**
 * Orientation and Wayfinding System
 * 
 * Prevents "lost in the interface" scenarios through:
 * - Persistent breadcrumb navigation
 * - Context indicators showing current view
 * - Physical system relationship visualization
 * - Clear entry/exit paths
 * 
 * Principle: Operators must always know: WHERE am I? WHAT am I viewing? HOW does this relate to the physical system?
 */

import React from 'react';
import { create } from 'zustand';
import { ColorGrammar, TypographyGrammar, SpacingGrammar, IconGrammar } from '../utils/visualGrammar';

/**
 * Navigation Context
 * Tracks user's location in the application
 */
export interface NavigationContext {
  screen: string;           // Current screen/page
  subsection?: string;      // Optional subsection
  focusedEntity?: {        // Entity user is examining
    type: 'device' | 'location' | 'alert' | 'incident';
    id: string;
    label: string;
  };
  viewMode?: 'map' | 'list' | 'timeline' | 'analytics';
  filterContext?: {        // Active filters
    location?: string;
    severity?: string[];
    timeRange?: string;
  };
}

/**
 * Breadcrumb Path
 */
export interface Breadcrumb {
  label: string;
  screen: string;
  icon?: string;
  onClick?: () => void;
}

/**
 * Wayfinding Store
 */
interface WayfindingState {
  context: NavigationContext;
  history: NavigationContext[];
  maxHistoryLength: number;
  
  navigate: (newContext: NavigationContext) => void;
  goBack: () => void;
  canGoBack: () => boolean;
  getBreadcrumbs: () => Breadcrumb[];
  getContextSummary: () => string;
}

export const useWayfinding = create<WayfindingState>((set, get) => ({
  context: {
    screen: 'dashboard'
  },
  history: [],
  maxHistoryLength: 20,
  
  navigate: (newContext) => {
    const current = get().context;
    const history = get().history;
    
    // Add current to history
    const newHistory = [...history, current].slice(-get().maxHistoryLength);
    
    set({
      context: newContext,
      history: newHistory
    });
  },
  
  goBack: () => {
    const history = get().history;
    
    if (history.length > 0) {
      const previous = history[history.length - 1];
      const newHistory = history.slice(0, -1);
      
      set({
        context: previous,
        history: newHistory
      });
    }
  },
  
  canGoBack: () => {
    return get().history.length > 0;
  },
  
  getBreadcrumbs: () => {
    const { context } = get();
    const crumbs: Breadcrumb[] = [];
    
    // Always start with home
    crumbs.push({
      label: 'Dashboard',
      screen: 'dashboard',
      icon: IconGrammar.navigation.home
    });
    
    // Add current screen
    if (context.screen !== 'dashboard') {
      crumbs.push({
        label: getScreenLabel(context.screen),
        screen: context.screen,
        icon: getScreenIcon(context.screen)
      });
    }
    
    // Add subsection if present
    if (context.subsection) {
      crumbs.push({
        label: context.subsection,
        screen: context.screen
      });
    }
    
    // Add focused entity if present
    if (context.focusedEntity) {
      crumbs.push({
        label: context.focusedEntity.label,
        screen: context.screen,
        icon: IconGrammar.dataTypes[context.focusedEntity.type]
      });
    }
    
    return crumbs;
  },
  
  getContextSummary: () => {
    const { context } = get();
    let summary = `Viewing ${getScreenLabel(context.screen)}`;
    
    if (context.focusedEntity) {
      summary += ` - ${context.focusedEntity.label}`;
    }
    
    if (context.viewMode) {
      summary += ` (${context.viewMode} view)`;
    }
    
    return summary;
  }
}));

/**
 * Helper functions
 */
function getScreenLabel(screen: string): string {
  const labels: Record<string, string> = {
    dashboard: 'Dashboard',
    devices: 'Devices',
    locations: 'Locations',
    alerts: 'Alerts',
    incidents: 'Incidents',
    map: 'Map View',
    history: 'History',
    settings: 'Settings',
    recipients: 'Recipients'
  };
  
  return labels[screen] || screen;
}

function getScreenIcon(screen: string): string {
  const icons: Record<string, string> = {
    dashboard: IconGrammar.navigation.home,
    devices: IconGrammar.dataTypes.device,
    locations: IconGrammar.dataTypes.location,
    alerts: IconGrammar.dataTypes.alert,
    incidents: IconGrammar.dataTypes.incident,
    map: IconGrammar.navigation.map,
    history: IconGrammar.dataTypes.time,
    settings: IconGrammar.navigation.settings,
    recipients: IconGrammar.dataTypes.user
  };
  
  return icons[screen] || 'circle';
}

/**
 * Breadcrumb Navigation Component
 */
export interface BreadcrumbNavigationProps {
  onNavigate?: (screen: string) => void;
}

export function BreadcrumbNavigation({ onNavigate }: BreadcrumbNavigationProps) {
  const { getBreadcrumbs } = useWayfinding();
  const crumbs = getBreadcrumbs();
  
  return (
    <nav 
      aria-label="Breadcrumb"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: SpacingGrammar.normal.gap,
        padding: SpacingGrammar.normal.padding,
        background: ColorGrammar.neutral.surface,
        borderBottom: `1px solid ${ColorGrammar.neutral.border}`,
        fontSize: TypographyGrammar.hierarchy.body.size,
        color: ColorGrammar.neutral.textSecondary
      }}
    >
      {crumbs.map((crumb, index) => (
        <React.Fragment key={index}>
          {index > 0 && (
            <span style={{ color: ColorGrammar.neutral.disabled }}>›</span>
          )}
          
          <button
            onClick={() => {
              if (crumb.onClick) {
                crumb.onClick();
              } else if (onNavigate) {
                onNavigate(crumb.screen);
              }
            }}
            disabled={index === crumbs.length - 1}
            style={{
              background: 'transparent',
              border: 'none',
              color: index === crumbs.length - 1 ? ColorGrammar.neutral.text : ColorGrammar.neutral.textSecondary,
              cursor: index === crumbs.length - 1 ? 'default' : 'pointer',
              fontSize: TypographyGrammar.hierarchy.body.size,
              fontWeight: index === crumbs.length - 1 ? TypographyGrammar.hierarchy.secondary.weight : TypographyGrammar.hierarchy.body.weight,
              padding: '4px 8px',
              borderRadius: '4px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'background 150ms ease'
            }}
            onMouseEnter={(e) => {
              if (index !== crumbs.length - 1) {
                e.currentTarget.style.background = ColorGrammar.neutral.border;
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
            }}
          >
            {crumb.icon && <span>{crumb.icon}</span>}
            {crumb.label}
          </button>
        </React.Fragment>
      ))}
    </nav>
  );
}

/**
 * Context Banner
 * Persistent indicator of current context
 */
export function ContextBanner() {
  const { context, getContextSummary } = useWayfinding();
  
  // Don't show on dashboard
  if (context.screen === 'dashboard' && !context.focusedEntity) {
    return null;
  }
  
  return (
    <div style={{
      background: ColorGrammar.neutral.surface,
      border: `1px solid ${ColorGrammar.neutral.border}`,
      borderRadius: '6px',
      padding: SpacingGrammar.normal.padding,
      marginBottom: SpacingGrammar.normal.margin,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between'
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: SpacingGrammar.normal.gap
      }}>
        <span style={{ fontSize: '1.25rem' }}>📍</span>
        <div>
          <div style={{
            fontSize: TypographyGrammar.hierarchy.body.size,
            color: ColorGrammar.neutral.text,
            fontWeight: TypographyGrammar.hierarchy.secondary.weight
          }}>
            {getContextSummary()}
          </div>
          
          {context.filterContext && (
            <div style={{
              fontSize: TypographyGrammar.hierarchy.caption.size,
              color: ColorGrammar.neutral.textSecondary,
              marginTop: '2px'
            }}>
              {context.filterContext.location && `Location: ${context.filterContext.location}`}
              {context.filterContext.severity && ` • Severity: ${context.filterContext.severity.join(', ')}`}
              {context.filterContext.timeRange && ` • Time: ${context.filterContext.timeRange}`}
            </div>
          )}
        </div>
      </div>
      
      {/* View mode indicator */}
      {context.viewMode && (
        <div style={{
          padding: '4px 12px',
          background: ColorGrammar.neutral.border,
          borderRadius: '4px',
          fontSize: TypographyGrammar.hierarchy.caption.size,
          color: ColorGrammar.neutral.text,
          textTransform: 'uppercase',
          letterSpacing: '0.05em'
        }}>
          {context.viewMode}
        </div>
      )}
    </div>
  );
}

/**
 * Physical Location Indicator
 * Shows relationship between UI view and physical system
 */
export interface PhysicalLocationProps {
  location: {
    hierarchy: string[];  // e.g., ['Region 1', 'City A', 'Plant North', 'Building 2']
    coordinates?: { lat: number; lng: number };
    address?: string;
  };
  compact?: boolean;
}

export function PhysicalLocationIndicator({ location, compact = false }: PhysicalLocationProps) {
  return (
    <div style={{
      background: ColorGrammar.neutral.surface,
      border: `1px solid ${ColorGrammar.neutral.border}`,
      borderRadius: '6px',
      padding: compact ? SpacingGrammar.normal.gap : SpacingGrammar.normal.padding
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: SpacingGrammar.normal.gap,
        marginBottom: compact ? '0' : SpacingGrammar.normal.gap
      }}>
        <span style={{ fontSize: compact ? '1rem' : '1.25rem' }}>🗺️</span>
        <div style={{
          fontSize: compact ? TypographyGrammar.hierarchy.caption.size : TypographyGrammar.hierarchy.body.size,
          color: ColorGrammar.neutral.textSecondary
        }}>
          Physical Location
        </div>
      </div>
      
      {!compact && (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          paddingLeft: '1.5rem'
        }}>
          {location.hierarchy.map((level, index) => (
            <div 
              key={index}
              style={{
                fontSize: TypographyGrammar.hierarchy.body.size,
                color: index === location.hierarchy.length - 1 
                  ? ColorGrammar.neutral.text 
                  : ColorGrammar.neutral.textSecondary,
                fontWeight: index === location.hierarchy.length - 1 
                  ? TypographyGrammar.hierarchy.secondary.weight 
                  : TypographyGrammar.hierarchy.body.weight,
                paddingLeft: `${index * 12}px`
              }}
            >
              {index < location.hierarchy.length - 1 ? '↳ ' : '● '}{level}
            </div>
          ))}
          
          {location.address && (
            <div style={{
              fontSize: TypographyGrammar.hierarchy.caption.size,
              color: ColorGrammar.neutral.textSecondary,
              marginTop: '4px',
              paddingLeft: `${location.hierarchy.length * 12}px`
            }}>
              {location.address}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Back Navigation Button
 */
export function BackButton() {
  const { goBack, canGoBack } = useWayfinding();
  
  if (!canGoBack()) {
    return null;
  }
  
  return (
    <button
      onClick={goBack}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: SpacingGrammar.normal.gap,
        background: 'transparent',
        border: `1px solid ${ColorGrammar.neutral.border}`,
        borderRadius: '6px',
        padding: '8px 16px',
        color: ColorGrammar.neutral.text,
        fontSize: TypographyGrammar.hierarchy.body.size,
        cursor: 'pointer',
        transition: 'background 150ms ease'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = ColorGrammar.neutral.surface;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'transparent';
      }}
    >
      <span>←</span>
      Back
    </button>
  );
}

/**
 * Mini-Map Component
 * Small map showing current location context
 */
export interface MiniMapProps {
  currentLocation: {
    id: string;
    label: string;
    coordinates: { lat: number; lng: number };
  };
  nearbyLocations?: Array<{
    id: string;
    label: string;
    coordinates: { lat: number; lng: number };
  }>;
  onNavigateToFullMap?: () => void;
}

export function MiniMap({ currentLocation, nearbyLocations = [], onNavigateToFullMap }: MiniMapProps) {
  return (
    <div style={{
      background: ColorGrammar.neutral.surface,
      border: `1px solid ${ColorGrammar.neutral.border}`,
      borderRadius: '6px',
      padding: SpacingGrammar.normal.padding,
      position: 'relative'
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SpacingGrammar.normal.gap
      }}>
        <div style={{
          fontSize: TypographyGrammar.hierarchy.secondary.size,
          fontWeight: TypographyGrammar.hierarchy.secondary.weight,
          color: ColorGrammar.neutral.text
        }}>
          Location Context
        </div>
        
        {onNavigateToFullMap && (
          <button
            onClick={onNavigateToFullMap}
            style={{
              background: 'transparent',
              border: 'none',
              color: ColorGrammar.neutral.textSecondary,
              fontSize: TypographyGrammar.hierarchy.caption.size,
              cursor: 'pointer',
              textDecoration: 'underline'
            }}
          >
            View full map →
          </button>
        )}
      </div>
      
      {/* Simplified map visualization */}
      <div style={{
        width: '100%',
        height: '120px',
        background: ColorGrammar.neutral.background,
        borderRadius: '4px',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Current location marker */}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '12px',
          height: '12px',
          borderRadius: '50%',
          background: ColorGrammar.severity.critical,
          border: '2px solid #ffffff',
          boxShadow: '0 0 8px rgba(239, 68, 68, 0.5)',
          zIndex: 2
        }} />
        
        {/* Nearby locations */}
        {nearbyLocations.map((loc, index) => (
          <div 
            key={loc.id}
            style={{
              position: 'absolute',
              top: `${30 + (index * 15)}%`,
              left: `${30 + (index * 20)}%`,
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: ColorGrammar.neutral.textSecondary,
              border: '1px solid #ffffff',
              zIndex: 1
            }}
          />
        ))}
      </div>
      
      <div style={{
        marginTop: SpacingGrammar.normal.gap,
        fontSize: TypographyGrammar.hierarchy.caption.size,
        color: ColorGrammar.neutral.textSecondary,
        textAlign: 'center'
      }}>
        {currentLocation.label}
      </div>
    </div>
  );
}

/**
 * Navigation History Panel
 * Shows recent navigation path
 */
export function NavigationHistory() {
  const { history } = useWayfinding();
  
  if (history.length === 0) {
    return null;
  }
  
  // Show last 5 items
  const recentHistory = history.slice(-5).reverse();
  
  return (
    <div style={{
      background: ColorGrammar.neutral.surface,
      border: `1px solid ${ColorGrammar.neutral.border}`,
      borderRadius: '6px',
      padding: SpacingGrammar.normal.padding
    }}>
      <div style={{
        fontSize: TypographyGrammar.hierarchy.caption.size,
        color: ColorGrammar.neutral.textSecondary,
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        marginBottom: SpacingGrammar.normal.gap
      }}>
        Recent History
      </div>
      
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '4px'
      }}>
        {recentHistory.map((ctx, index) => (
          <div 
            key={index}
            style={{
              fontSize: TypographyGrammar.hierarchy.caption.size,
              color: ColorGrammar.neutral.textSecondary,
              paddingLeft: '12px',
              borderLeft: `2px solid ${ColorGrammar.neutral.border}`
            }}
          >
            {getScreenLabel(ctx.screen)}
            {ctx.focusedEntity && ` › ${ctx.focusedEntity.label}`}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Orientation Helper
 * Shows keyboard shortcuts and navigation hints
 */
export function OrientationHelper() {
  const [isVisible, setIsVisible] = React.useState(false);
  
  return (
    <>
      <button
        onClick={() => setIsVisible(!isVisible)}
        style={{
          position: 'fixed',
          bottom: '16px',
          left: '16px',
          width: '40px',
          height: '40px',
          borderRadius: '50%',
          background: ColorGrammar.neutral.surface,
          border: `1px solid ${ColorGrammar.neutral.border}`,
          color: ColorGrammar.neutral.text,
          cursor: 'pointer',
          fontSize: '1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}
        title="Navigation help"
      >
        ?
      </button>
      
      {isVisible && (
        <div style={{
          position: 'fixed',
          bottom: '70px',
          left: '16px',
          background: ColorGrammar.neutral.surface,
          border: `1px solid ${ColorGrammar.neutral.border}`,
          borderRadius: '8px',
          padding: SpacingGrammar.normal.padding,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
          zIndex: 1000,
          width: '300px'
        }}>
          <div style={{
            fontSize: TypographyGrammar.hierarchy.secondary.size,
            fontWeight: TypographyGrammar.hierarchy.secondary.weight,
            color: ColorGrammar.neutral.text,
            marginBottom: SpacingGrammar.normal.gap
          }}>
            Navigation Help
          </div>
          
          <div style={{
            fontSize: TypographyGrammar.hierarchy.caption.size,
            color: ColorGrammar.neutral.textSecondary,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}>
            <div><kbd style={{ background: ColorGrammar.neutral.border, padding: '2px 6px', borderRadius: '3px' }}>Alt + ←</kbd> Go back</div>
            <div><kbd style={{ background: ColorGrammar.neutral.border, padding: '2px 6px', borderRadius: '3px' }}>h</kbd> Home / Dashboard</div>
            <div><kbd style={{ background: ColorGrammar.neutral.border, padding: '2px 6px', borderRadius: '3px' }}>m</kbd> Map view</div>
            <div><kbd style={{ background: ColorGrammar.neutral.border, padding: '2px 6px', borderRadius: '3px' }}>d</kbd> Devices</div>
            <div><kbd style={{ background: ColorGrammar.neutral.border, padding: '2px 6px', borderRadius: '3px' }}>a</kbd> Alerts</div>
            <div><kbd style={{ background: ColorGrammar.neutral.border, padding: '2px 6px', borderRadius: '3px' }}>Escape</kbd> Close/Exit</div>
          </div>
        </div>
      )}
    </>
  );
}
