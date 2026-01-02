# Multi-Stakeholder View Architecture

## Overview

The Multi-Stakeholder View Architecture enables a single IoT monitoring dashboard to serve **four distinct audiences** with appropriately differentiated yet consistently grounded views:

1. **Operators** - Control room staff needing immediate, detailed, actionable information
2. **Administrators** - System owners requiring configuration, governance, and audit capabilities
3. **Decision Makers** - Management/officials needing high-level summaries and trends
4. **Public** - Citizens/media requiring transparent, non-sensitive status information

## Core Principles

### 1. Single Authoritative Data Source
- All views derive from the same `BaseIncident`, `BaseDevice`, and `BaseMetric` data
- No duplicate data pipelines or conflicting narratives
- Ensures consistency across all stakeholder views

### 2. Role-Based Information Boundaries
- 4 roles with granular 19-capability permission model
- Progressive disclosure: operators see all fields, public sees sanitized summaries
- Public-safe defaults prevent accidental exposure of sensitive data

### 3. Differentiated Framing & Aggregation
- Operator/Admin: Individual incidents with full technical detail
- Decision Maker: Aggregated summaries, trends, KPIs
- Public: High-level status with conservative language

### 4. Consistent Brand & Structure
- Same visual framework adapts to information density needs
- Role-specific color schemes and typography
- Unified components reduce maintenance burden

### 5. Explicit View Transitions
- Permission-based view switching with validation
- Audit trail logs all view transitions with timestamp/user/reason
- Sensitive switches (to operator/admin) require explicit justification

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     Data Collection Layer                        │
│              (Sensors, ThingSpeak, External APIs)               │
└──────────────────────┬──────────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────────┐
│              Single Authoritative Data Source                    │
│     BaseIncident[] │ BaseDevice[] │ BaseMetric[]                │
│  (Full detail with all fields: IDs, coordinates, notes, etc.)   │
└──────────────────────┬──────────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────────┐
│              Role-Based Filtering & Aggregation                  │
│                                                                   │
│  filterIncidentsForRole() ──> Severity, Status, Public filter   │
│  transformIncidentForRole() ─> Strip sensitive fields           │
│  aggregateIncidents() ────────> Summaries & Counts              │
│  sanitizeForPublic() ─────────> Remove IDs, coordinates, notes  │
└──────┬─────────┬─────────┬──────────┬──────────────────────────┘
       │         │         │          │
       ▼         ▼         ▼          ▼
┌──────────┐ ┌─────────┐ ┌────────┐ ┌─────────┐
│ Operator │ │  Admin  │ │Decision│ │ Public  │
│   View   │ │  View   │ │ Maker  │ │  View   │
│          │ │         │ │  View  │ │         │
│ • Full   │ │• Config │ │• Aggr. │ │• Status │
│   detail │ │• Audit  │ │• KPIs  │ │• Safe   │
│ • Tech   │ │• Users  │ │• Trends│ │• Calm   │
│ • 10s ⟳  │ │• 30s ⟳  │ │• 60s ⟳ │ │• 300s ⟳ │
└──────────┘ └─────────┘ └────────┘ └─────────┘
```

## File Structure

```
frontend/src/
├── utils/
│   ├── stakeholderRoles.ts          # 650 lines - Role definitions, permissions
│   ├── dataAggregation.ts           # 550 lines - Filtering, aggregation, sanitization
│   └── languageAdaptation.ts        # 500 lines - Tone-appropriate language
│
├── components/
│   ├── stakeholder/
│   │   ├── StakeholderDashboard.tsx # 450 lines - Unified adaptive dashboard
│   │   └── StakeholderViewSelector.tsx # 350 lines - View switcher with audit
│   └── MultiStakeholderApp.tsx      # 400 lines - Integration example
│
└── styles/
    └── stakeholder.css              # 650 lines - Role-adaptive styling
```

**Total: 7 files, ~3,550 lines**

## Key Components

### 1. Stakeholder Roles (`stakeholderRoles.ts`)

Defines 4 roles with comprehensive permissions:

```typescript
interface RoleDefinition {
  capabilities: {
    viewRawSensorData: boolean;
    viewDetailedIncidents: boolean;
    viewInternalAlerts: boolean;
    viewDeviceIdentifiers: boolean;
    viewOperatorNotes: boolean;
    viewConfidenceScores: boolean;
    acknowledgeIncidents: boolean;
    // ... 19 total capability flags
  };
  dataFilters: {
    minIncidentSeverity?: 'minor' | 'major' | 'critical';
    aggregateIncidents: boolean;
    showPreciseLocations: boolean;
    aggregateByRegion: boolean;
    // ... 13 total filter rules
  };
  presentation: {
    complexityLevel: 'minimal' | 'simplified' | 'standard' | 'detailed' | 'technical';
    languageTone: 'public' | 'professional' | 'technical';
    dataRefreshSeconds: number;
    informationDensity: 'low' | 'medium' | 'high';
  };
}
```

**Role Comparison:**

| Capability | Operator | Administrator | Decision Maker | Public |
|------------|----------|---------------|----------------|--------|
| View raw sensor data | ✅ | ✅ | ❌ | ❌ |
| View device IDs | ✅ | ✅ | ❌ | ❌ |
| View operator notes | ✅ | ✅ | ❌ | ❌ |
| View confidence scores | ✅ | ✅ | ❌ | ❌ |
| View audit logs | Limited | ✅ | ❌ | ❌ |
| Acknowledge incidents | ✅ | ✅ | ❌ | ❌ |
| Modify settings | ❌ | ✅ | ❌ | ❌ |
| Manage users | ❌ | ✅ | ❌ | ❌ |
| Min incident severity | None | None | Major | Critical |
| Aggregated view | ❌ | ❌ | ✅ | ✅ |
| Precise locations | ✅ | ✅ | ❌ | ❌ |
| Refresh rate | 10s | 30s | 60s | 300s |
| Complexity level | Technical | Detailed | Simplified | Minimal |
| Information density | High | High | Medium | Low |

### 2. Data Aggregation (`dataAggregation.ts`)

Single data source with role-based transformations:

```typescript
// Base data types (full detail)
interface BaseIncident {
  id: string;
  severity: 'minor' | 'major' | 'critical';
  location: {
    id: string;
    name: string;
    coordinates: { lat: number; lon: number };
    region: string;
  };
  description: string;
  detectedAt: number;
  status: 'active' | 'acknowledged' | 'resolved';
  affectedDevices: string[];
  operatorNotes: string[];
  confidenceScore: number;
  publicAffecting: boolean;
}

// Aggregated types (for decision-maker/public)
interface AggregatedIncidentSummary {
  totalActive: number;
  bySeverity: { critical: number; major: number; minor: number };
  byRegion: Record<string, number>;
  trend: 'increasing' | 'stable' | 'decreasing';
  publicAffecting: number;
}
```

**Filtering Pipeline:**

```typescript
// 1. Filter by role permissions
const filtered = filterIncidentsForRole(incidents, role);
// - Applies severity threshold
// - Removes resolved if not allowed
// - Public: only publicAffecting incidents

// 2. Transform to remove sensitive fields
const transformed = filtered.map(inc => transformIncidentForRole(inc, role));
// - Strips device IDs if !viewDeviceIdentifiers
// - Strips operator notes if !viewOperatorNotes
// - Strips confidence scores if !viewConfidenceScores
// - Removes precise coordinates if !showPreciseLocations

// 3. Sanitize for public (if public role)
const sanitized = transformed.map(inc => 
  role === 'public' ? sanitizeForPublic(inc) : inc
);
// - Deletes id, confidenceScore, coordinates, operatorNotes

// 4. Aggregate if required
const result = roleDef.dataFilters.aggregateIncidents 
  ? aggregateIncidents(sanitized)
  : sanitized;
```

### 3. Language Adaptation (`languageAdaptation.ts`)

Tone-appropriate messaging for each audience:

```typescript
// System health status
const STATUS_LANGUAGE = {
  healthy: {
    technical: 'All systems operational',
    professional: 'System operating normally',
    public: 'Everything is working as expected'
  },
  critical: {
    technical: 'CRITICAL - immediate attention required',
    professional: 'Critical service disruption',
    public: 'We are experiencing service issues and working to restore normal operation'
  }
};

// Availability formatting
formatAvailability(95.7, 'technical')    // "95.70%"
formatAvailability(95.7, 'professional') // "95.7%"
formatAvailability(95.7, 'public')       // "over 95%"
```

### 4. Unified Dashboard (`StakeholderDashboard.tsx`)

Single component that adapts based on current role:

```typescript
export const StakeholderDashboard: React.FC<{
  incidents: BaseIncident[];
  devices: BaseDevice[];
  metrics: BaseMetric[];
}> = ({ incidents, devices, metrics }) => {
  const role = useCurrentRole();
  const roleDef = useRoleDefinition();
  
  // Auto-refresh based on role
  useEffect(() => {
    const interval = roleDef.presentation.dataRefreshSeconds * 1000;
    const timer = setInterval(() => {
      // Trigger data refresh
    }, interval);
    return () => clearInterval(timer);
  }, [roleDef.presentation.dataRefreshSeconds]);
  
  // Get filtered/aggregated data
  const filteredIncidents = useFilteredIncidents(incidents);
  const aggregatedIncidents = useAggregatedIncidents(incidents);
  
  return (
    <div className={`stakeholder-dashboard ${role}-view`}>
      {/* Adapts content based on role capabilities */}
      {roleDef.capabilities.viewDetailedIncidents && (
        <IncidentsSection 
          incidents={filteredIncidents}
          aggregated={aggregatedIncidents}
          useAggregation={roleDef.dataFilters.aggregateIncidents}
        />
      )}
    </div>
  );
};
```

### 5. View Selector (`StakeholderViewSelector.tsx`)

Permission-based role switching with audit:

```typescript
export const StakeholderViewSelector: React.FC = () => {
  const { currentRole, setRole } = useStakeholderStore();
  
  const handleRoleSelect = (targetRole: StakeholderRole) => {
    // For sensitive switches, require reason
    if (targetRole === 'operator' || targetRole === 'administrator') {
      setShowReasonInput(true);
      return;
    }
    
    setRole(targetRole, 'View switch via selector');
  };
  
  // Only shows roles user has permission to switch to
  return (
    <div className="stakeholder-view-selector">
      {canSwitchToOperator && <RoleOption role="operator" />}
      {canSwitchToAdmin && <RoleOption role="administrator" />}
      {/* ... */}
    </div>
  );
};
```

## Integration Guide

### Step 1: Initialize User Context

```typescript
import { useStakeholderStore } from './utils/stakeholderRoles';

function App() {
  const { setUser } = useStakeholderStore();
  
  useEffect(() => {
    // After authentication
    setUser({
      id: user.id,
      name: user.name,
      email: user.email,
      roles: ['administrator', 'operator'] // User's assigned roles
    });
    // Auto-selects highest privilege role
  }, [user]);
}
```

### Step 2: Fetch Data (Single Source)

```typescript
const [incidents, setIncidents] = useState<BaseIncident[]>([]);
const [devices, setDevices] = useState<BaseDevice[]>([]);
const [metrics, setMetrics] = useState<BaseMetric[]>([]);

useEffect(() => {
  // Fetch from your existing API
  Promise.all([
    fetchIncidents(),
    fetchDevices(),
    fetchMetrics()
  ]).then(([inc, dev, met]) => {
    setIncidents(inc);
    setDevices(dev);
    setMetrics(met);
  });
}, []);
```

### Step 3: Render Dashboard

```typescript
import { StakeholderDashboard } from './components/stakeholder/StakeholderDashboard';
import { StakeholderViewSelector } from './components/stakeholder/StakeholderViewSelector';

return (
  <div className="app">
    <StakeholderViewSelector />
    <StakeholderDashboard
      incidents={incidents}
      devices={devices}
      metrics={metrics}
    />
  </div>
);
```

That's it! The dashboard automatically:
- ✅ Filters data based on current role
- ✅ Aggregates for decision-maker/public views
- ✅ Sanitizes sensitive information for public
- ✅ Adapts language tone to audience
- ✅ Enforces view switching permissions
- ✅ Logs view transitions for audit
- ✅ Adjusts refresh rate per role

## View Examples

### Operator View
- **Audience**: Control room staff
- **Information Density**: HIGH (13px font, 3-column grid)
- **Content**: Individual incidents with full technical detail
- **Language**: Technical ("Device offline - no communication")
- **Refresh**: 10 seconds
- **Capabilities**: See all, acknowledge incidents, control devices

**Example Incident Card:**
```
🔴 CRITICAL                           1 hour ago
High turbidity detected in filtration unit 3. 
Automated shutdown triggered.

Affected devices: device_103, device_104, device_105
Location: Central Water Treatment Plant (28.6139, 77.2090)
Confidence: 95%

Operator Notes:
• Maintenance team dispatched
• Filter replacement required
• Expected resolution time: 2 hours

[Acknowledge Incident]
```

### Administrator View
- **Audience**: System owners, governance
- **Information Density**: HIGH (14px font, 2-column grid)
- **Content**: Full detail + audit logs + user management
- **Language**: Professional ("Service operating normally")
- **Refresh**: 30 seconds
- **Capabilities**: All operator permissions + settings + users + audit

**Additional Features:**
- Role permission matrix
- View switch audit log
- User management controls
- System configuration

### Decision Maker View
- **Audience**: Management, officials
- **Information Density**: MEDIUM (15px font, single column)
- **Content**: Aggregated summaries, trends, KPIs
- **Language**: Professional ("3 active issues, system availability 95.7%")
- **Refresh**: 60 seconds
- **Capabilities**: Read-only summaries, no device IDs or operator notes

**Example Incident Summary:**
```
📊 Current Issues

3 Active Issues
┌─────────┬───────┬──────┐
│Critical │ Major │Minor │
│    1    │   1   │  1   │
└─────────┴───────┴──────┘

📈 Trend: Stable

By Region:
• North District: 2 issues
• East District: 1 issue

System Availability: 95.7%
```

### Public View
- **Audience**: Citizens, media, external stakeholders
- **Information Density**: LOW (16px font, single column, extra spacing)
- **Content**: High-level status only, critical incidents affecting public
- **Language**: Public ("We are experiencing service issues and working to restore normal operation")
- **Refresh**: 5 minutes (300 seconds)
- **Capabilities**: View system health, critical public-affecting incidents only

**Example Public Status:**
```
🌐 Public View

Current Status
We are experiencing service issues and working 
to restore normal operation

System Status:
• Our team is actively working to resolve these issues
• Service may be affected in some areas

1 Major Impact Issue
Service disruption affecting some areas

System Indicators:
System availability: over 95%

Updated a few minutes ago
```

## Security & Privacy

### Public-Safe Defaults

The `public` role is the most restricted by default:

```typescript
public: {
  capabilities: {
    viewRawSensorData: false,        // No technical sensor data
    viewDetailedIncidents: false,     // Only high-level summaries
    viewInternalAlerts: false,        // No internal system alerts
    viewDeviceIdentifiers: false,     // No device IDs
    viewOperatorNotes: false,         // No internal communications
    viewConfidenceScores: false,      // No uncertainty metrics
    viewAuditLogs: false,             // No system audit trails
    acknowledgeIncidents: false,      // No control actions
    // ... all control capabilities false
  },
  dataFilters: {
    minIncidentSeverity: 'critical',  // Only critical severity
    aggregateIncidents: true,         // Summaries only, not individual
    showPreciseLocations: false,      // Regional aggregation only
    aggregateByRegion: true,          // No precise coordinates
    showRawMetrics: false,            // No raw sensor readings
    maxHistoryDays: 7,                // Limited history
  }
}
```

### Sanitization Pipeline

For public view, sensitive data is removed:

```typescript
function sanitizeForPublic<T extends Record<string, any>>(obj: T): T {
  const sanitized = { ...obj };
  
  delete sanitized.id;                    // Remove internal ID
  delete sanitized.confidenceScore;       // Remove uncertainty
  delete sanitized.operatorNotes;         // Remove internal notes
  delete sanitized.affectedDevices;       // Remove device IDs
  
  if (sanitized.location) {
    delete sanitized.location.id;         // Remove location ID
    delete sanitized.location.coordinates; // Remove precise coords
  }
  
  return sanitized;
}
```

### Audit Trail

All view switches are logged:

```typescript
function logViewSwitch(
  userId: string,
  fromRole: StakeholderRole,
  toRole: StakeholderRole,
  reason: string
) {
  console.log('[Audit] View Switch', {
    timestamp: new Date().toISOString(),
    userId,
    fromRole,
    toRole,
    reason
  });
  
  // In production, send to audit API
  // auditAPI.logViewSwitch({ timestamp, userId, fromRole, toRole, reason });
}
```

### Permission Enforcement

View switching is validated:

```typescript
const VIEW_SWITCH_PERMISSIONS = {
  operator: {
    canSwitchToOperator: true,
    canSwitchToAdmin: false,          // Operators can't elevate
    canSwitchToDecisionMaker: true,   // Can preview decision view
    canSwitchToPublic: true           // Can preview public view
  },
  administrator: {
    canSwitchToOperator: true,        // Admin can view as any role
    canSwitchToAdmin: true,
    canSwitchToDecisionMaker: true,
    canSwitchToPublic: true
  },
  decision_maker: {
    canSwitchToOperator: false,       // Decision makers can't elevate
    canSwitchToAdmin: false,
    canSwitchToDecisionMaker: true,
    canSwitchToPublic: true           // Can preview public view
  },
  public: {
    canSwitchToOperator: false,       // Public view locked
    canSwitchToAdmin: false,
    canSwitchToDecisionMaker: false,
    canSwitchToPublic: true
  }
};
```

## Benefits

### 1. Single Codebase
- One dashboard component serves all audiences
- No duplicate logic or UI code
- Reduced maintenance burden
- Consistent behavior across views

### 2. Data Consistency
- Single authoritative data source
- No conflicting narratives
- All views see same underlying reality
- Differences arise only from aggregation/filtering

### 3. Public Transparency
- Safe public-facing view without exposing sensitive data
- Builds trust through openness
- Reduces support burden (users check status themselves)
- Professional communication

### 4. Accountability
- Audit trail for view switches
- Permission-based access control
- Cannot accidentally expose sensitive data
- Traceable user actions

### 5. Cognitive Load Management
- Information density matches user expertise
- Technical staff get detail, public gets simplicity
- Language tone appropriate to audience
- Refresh rates match information needs

### 6. Operational Efficiency
- Operators see actionable detail immediately
- Decision makers get executive summaries
- Administrators have full system control
- Public gets status without overload

## System Totals

**Multi-Stakeholder Framework:**
- **Files Created**: 7
- **Total Lines**: ~3,550
- **Components**: 2 (Dashboard, ViewSelector)
- **Utilities**: 3 (Roles, Aggregation, Language)
- **Styling**: 1 comprehensive CSS file
- **Integration**: 1 example app

**Combined with Previous Work:**
- **Total Files**: ~86
- **Total Lines**: ~38,750
- **Complete Systems**: 9 major frameworks

The multi-stakeholder architecture completes the platform's evolution into a comprehensive system serving **operations, compliance, emergency response, scalability, cognitive load management, platform health, shift continuity, reporting, wall mode, low-bandwidth resilience, and now public transparency** - enabling simultaneous use as:
- ✅ Operational tool (operators)
- ✅ Governance instrument (administrators)
- ✅ Decision-support system (decision makers)
- ✅ Public transparency platform (citizens/media)

## Next Steps

1. **Connect to Authentication**: Replace sample user data with real auth
2. **Implement Audit API**: Send view switch logs to backend
3. **Add Analytics**: Track which roles use which features
4. **Enhance Public View**: Add status history, planned maintenance calendar
5. **Mobile Optimization**: Responsive design for public view on mobile
6. **Accessibility**: WCAG compliance for public transparency
7. **Internationalization**: Multi-language support for public view
8. **Public API**: Expose public-safe data via REST API for third-party apps
