# Low-Bandwidth, Degraded-Network, and Offline-Resilient Mode

## Implementation Guide

### Overview

This framework ensures the IoT monitoring dashboard remains **usable, honest, and operational** under poor or intermittent network conditions. The system automatically detects degraded connectivity and adapts its behavior without user intervention, providing transparent communication about data freshness and system capabilities.

---

## Architecture Components

### 1. **Network Health Detection** (`networkHealth.ts`)

**Purpose**: Continuously monitor network conditions and classify connection state

**States**:
- `online` — Healthy connection (latency < 2s, < 3 failures, health score ≥ 50)
- `degraded` — Slow or intermittent (latency ≥ 2s OR packet loss > 10%)
- `offline` — No live connectivity (≥ 3 consecutive failures OR 5+ min since success)

**Health Score Calculation** (0-100):
```
Base: 100
- Latency penalty: Up to -40 for high latency
- Packet loss: -2 per percent
- Consecutive failures: -15 per failure
- Low bandwidth: -20 if < 100 kbps
- Time penalty: -2 per minute since last success (max -30)
```

**Automatic Monitoring**:
- Health check every 30 seconds to `/api/health`
- Listens to browser `online`/`offline` events
- Tracks last 10 latency measurements for rolling average
- Records state transitions with timestamps and reasons

**Usage**:
```typescript
import { startNetworkHealthMonitoring, useNetworkHealth } from './utils/networkHealth';

// Start monitoring (call once at app initialization)
startNetworkHealthMonitoring();

// In components
const { currentState, metrics, healthScore } = useNetworkHealth();
```

---

### 2. **Adaptive Data Strategy** (`adaptiveDataStrategy.ts`)

**Purpose**: Dynamically adjust data fetching behavior based on network conditions

**Data Categories** (priority order):
1. **Critical** — `incidents`, `alerts`, `systemHealth` (always prioritized)
2. **High** — `devices`, `locations` (enabled in degraded)
3. **Medium** — `metrics`, `detailedMap` (disabled in degraded)
4. **Low** — `charts`, `history` (disabled in degraded)
5. **Deferred** — `reports` (on-demand only)

**Refresh Rates** (seconds):
| Category | Online | Degraded | Offline |
|----------|--------|----------|---------|
| incidents | 10 | 30 | 0 |
| alerts | 15 | 45 | 0 |
| systemHealth | 20 | 60 | 0 |
| devices | 30 | 120 | 0 |
| locations | 60 | 180 | 0 |
| metrics | 30 | 120 | 0 |
| detailedMap | 60 | 0 | 0 |
| charts | 60 | 0 | 0 |
| history | 120 | 0 | 0 |

**Automatic Adaptations** (in degraded mode):
- Reduced refresh rates (3-4x slower)
- Disabled non-critical components (charts, history, detailed maps)
- Simplified map view (problem locations only)
- Deferred heavy components until connectivity improves

**Usage**:
```typescript
import { useAdaptiveRefresh, useComponentEnabled } from './utils/adaptiveDataStrategy';

// Check if component should be enabled
const isMapEnabled = useComponentEnabled('detailedMap');

// Get adaptive refresh interval
const { refreshInterval, shouldFetch } = useAdaptiveRefresh('incidents');
```

---

### 3. **Intelligent Caching Layer** (`intelligentCache.ts`)

**Purpose**: Last-known-good data fallback with clear age and confidence indicators

**Features**:
- **Timestamp tracking** — Every cached item records fetch time
- **Confidence decay** — Linear decay over 24 hours (100% → 0%)
- **Category-specific max age** — Different staleness thresholds per data type
- **Automatic cleanup** — Removes expired items every 5 minutes
- **Max cache size** — 500 items (oldest removed first)

**Max Age Thresholds** (seconds):
```
incidents: 300 (5 minutes)
alerts: 300 (5 minutes)
systemHealth: 600 (10 minutes)
devices: 1800 (30 minutes)
locations: 3600 (1 hour)
metrics: 1800 (30 minutes)
history: 86400 (24 hours)
reports: 604800 (7 days)
config: 3600 (1 hour)
```

**Confidence Calculation**:
```
ageHours = (now - timestamp) / (1000 * 60 * 60)
confidence = max(0, 100 - (ageHours / 24) * 100)
```

**Usage**:
```typescript
import { useCachedData } from './utils/intelligentCache';

const { data, isLoading, fromCache, cacheItem, refetch } = useCachedData(
  'incidents-list',
  fetchIncidents, // Async fetch function
  {
    source: 'API',
    category: 'incidents',
    refetchInterval: 10, // seconds
    enabled: true
  }
);

// Show data age
if (fromCache && cacheItem) {
  console.log(`Cached data from ${formatDataAge(cacheItem.timestamp)}`);
  console.log(`Confidence: ${cacheItem.confidence}%`);
}
```

---

### 4. **Degraded Mode Constraints** (`degradedModeConstraints.ts`)

**Purpose**: Disable actions requiring guaranteed connectivity

**Action Categories**:

**✅ Always Allowed** (read-only):
- View incidents, alerts, system health, devices
- View shift handover

**⚠️ Requires Confirmation** (degraded mode):
- Add operator note (local only, syncs later)
- Generate report (may be slow)
- Export data (may be incomplete)
- Create shift handover (saved locally)

**❌ Blocked in Degraded**:
- Acknowledge incident (no delivery guarantee)
- Resolve incident (no server confirmation)
- Escalate incident (notifications may fail)
- Dismiss/snooze alerts (must sync with server)
- Update settings (requires synchronization)
- Add recipients (immediate server update needed)
- Modify thresholds (affects real-time alerting)
- Reboot device (command delivery not guaranteed)
- Update device config (needs reliable connection)

**❌ Blocked in Offline**:
- All write operations
- Only cached read-only access allowed

**Usage**:
```typescript
import { useActionConstraint } from './utils/degradedModeConstraints';

const { isAllowed, requiresConfirmation, disabledReason, action } = 
  useActionConstraint('acknowledge_incident');

<button
  disabled={!isAllowed}
  title={disabledReason}
  onClick={() => {
    if (requiresConfirmation) {
      // Show confirmation dialog with warning
      confirmAction(action.degradedWarningMessage);
    }
    handleAcknowledge();
  }}
>
  Acknowledge
</button>
```

---

### 5. **Connectivity Indicators** (`ConnectivityIndicators.tsx`)

**Purpose**: Clear, calm communication of network status

**Variants**:

**1. Compact** (navbar/header):
```tsx
<ConnectivityIndicator variant="compact" />
```
- Small badge with icon, state label, latency
- Colors: green (online), amber (degraded), gray (offline)

**2. Banner** (top of page):
```tsx
<ConnectivityIndicator variant="banner" showAdaptations={true} />
```
- Full-width notification (only shown if not online)
- Shows current state, description, health score
- Lists active adaptations (e.g., "Reduced refresh rates")

**3. Detailed** (modal/sidebar):
```tsx
<ConnectivityIndicator variant="detailed" showAdaptations={true} />
```
- Full metrics panel with latency, failures, last success
- Recent state transitions
- Active adaptations list

**Design Language**:
- **Never alarming** — Calm, professional tone
- **Informative** — Clear about what's affected
- **Honest** — Never hides degraded state
- **Actionable** — Suggests alternatives when available

---

### 6. **Data Freshness Indicators** (`DataFreshnessIndicators.tsx`)

**Purpose**: Transparent data age on every piece of information

**Components**:

**FreshnessBadge** (inline):
```tsx
<FreshnessBadge 
  metadata={{
    timestamp: data.fetchedAt,
    source: 'API',
    category: 'incidents',
    confidence: 85,
    freshnessLevel: 'cached',
    isFromCache: true,
    networkStateAtFetch: 'degraded'
  }}
  variant="compact"
  showConfidence={true}
/>
```
- Levels: `live`, `recent`, `cached`, `stale`, `unknown`
- Color-coded: green → blue → amber → red → gray
- Shows age text ("Just now", "5m ago", "2h ago")

**DataSectionHeader** (section titles):
```tsx
<DataSectionHeader
  title="Active Incidents"
  metadata={freshnessMetadata}
  itemCount={incidents.length}
  isRefreshing={isLoading}
  onRefresh={refetch}
/>
```
- Shows data freshness for entire section
- Refresh button (disabled if offline)
- Warning if displaying cached data

**ConfidenceIndicator** (critical data):
```tsx
<ConfidenceIndicator 
  confidence={cacheItem.confidence}
  showLabel={true}
  size="medium"
/>
```
- Progress bar showing confidence (0-100%)
- Color-coded: green ≥80%, blue ≥60%, amber ≥40%, red <40%

**StaleDataWarning** (prominent warning):
```tsx
<StaleDataWarning
  dataType="Incident"
  lastUpdate={incident.lastUpdateTime}
  onRefresh={refetch}
  canRefresh={networkState !== 'offline'}
/>
```
- Red banner for critically stale data
- Clear messaging about age
- Refresh button or "cannot refresh" notice

---

### 7. **Network-Aware API Client** (`networkAwareAPI.ts`)

**Purpose**: Automatic retry, timeout adjustment, and fallback handling

**Features**:

**Adaptive Timeouts**:
- Online: 10 seconds (base)
- Degraded: 30 seconds (3x base)
- Offline: 2 seconds (fail fast)

**Retry Logic**:
- Online: 1 retry, 1s delay
- Degraded: 2 retries, 2s delay
- Offline: 0 retries (immediate failure)
- Exponential backoff option available

**Request Prioritization** (in degraded mode):
- `critical` — Always execute immediately
- `high`, `medium`, `low` — Queue if > 2 active requests
- Queue sorted by priority order

**Cache Integration**:
- `cacheFirst` — Return cache immediately, fetch in background
- `useCacheFallback` — Return cache if fetch fails
- Automatic cache update on successful fetch

**Usage**:
```typescript
import apiClient from './utils/networkAwareAPI';

// Simple GET with cache fallback
const incidents = await apiClient.get('/api/incidents', {
  cacheKey: 'incidents-list',
  cacheCategory: 'incidents',
  useCacheFallback: true,
  priority: 'critical'
});

// Cache-first strategy (show cache, fetch in background)
const devices = await apiClient.get('/api/devices', {
  cacheKey: 'devices-list',
  cacheCategory: 'devices',
  cacheFirst: true,
  priority: 'high'
});

// POST with retry (only allowed in online mode)
await apiClient.post('/api/incidents/acknowledge', 
  { incidentId: '123' },
  {
    maxRetries: 2,
    exponentialBackoff: true,
    priority: 'critical'
  }
);
```

---

### 8. **Low-Bandwidth Mode Panel** (`LowBandwidthModePanel.tsx`)

**Purpose**: Unified dashboard integration component

**Variants**:

**1. Banner** (auto-appears when degraded/offline):
```tsx
<LowBandwidthModePanel variant="banner" />
```

**2. Sidebar** (persistent monitoring):
```tsx
<LowBandwidthModePanel 
  variant="sidebar" 
  showDetailedMetrics={true}
  showConstraints={true}
/>
```

**3. Modal** (on-demand details):
```tsx
<LowBandwidthModePanel 
  variant="modal"
  showDetailedMetrics={true}
  showConstraints={true}
/>
```

**Features**:
- Auto-starts network health monitoring
- Auto-starts cache cleanup
- Shows connectivity status
- Lists active adaptations
- Shows disabled actions with reasons
- Displays recovery status when connection restored

---

## Integration Checklist

### Phase 1: Core Infrastructure
- [ ] Import and configure network health monitoring
- [ ] Start monitoring in root component (`App.tsx`)
- [ ] Configure cache cleanup
- [ ] Replace `fetch` with `apiClient` for all API calls

### Phase 2: UI Integration
- [ ] Add `<NetworkStatusNavbarItem />` to navbar
- [ ] Add `<LowBandwidthModePanel variant="banner" />` to app layout
- [ ] Add `<RecoveryStatus />` component to show reconnection

### Phase 3: Data Freshness
- [ ] Wrap data sections with `<DataSectionHeader />`
- [ ] Add `<FreshnessBadge />` to individual data items
- [ ] Add `<StaleDataWarning />` for critical stale data
- [ ] Add `<ConfidenceIndicator />` to high-value displays

### Phase 4: Action Constraints
- [ ] Wrap critical actions with `useActionConstraint()` hook
- [ ] Disable buttons based on `isAllowed`
- [ ] Show tooltips with `disabledReason`
- [ ] Add confirmation dialogs for `requiresConfirmation` actions

### Phase 5: Testing
- [ ] Test offline mode (disable network)
- [ ] Test degraded mode (throttle network to 3G/slow 4G)
- [ ] Verify cache fallback works
- [ ] Verify constraints disable correct actions
- [ ] Verify recovery notification appears
- [ ] Verify data freshness indicators update

---

## Configuration

### Network Health Thresholds
```typescript
import { useNetworkHealthStore } from './utils/networkHealth';

useNetworkHealthStore.getState().updateConfig({
  degradedLatencyThreshold: 2000,      // ms
  offlineConsecutiveFailures: 3,
  degradedPacketLossThreshold: 10,     // percent
  lowBandwidthThreshold: 100,          // kbps
  healthCheckIntervalMs: 30000,        // 30 seconds
  healthCheckEndpoint: '/api/health'
});
```

### Adaptive Strategy
```typescript
import { useAdaptiveDataStore } from './utils/adaptiveDataStrategy';

useAdaptiveDataStore.getState().updateConfig({
  autoReduceRefreshRates: true,
  autoDisableNonCritical: true,
  autoDeferHeavyComponents: true,
  disableMapInDegraded: true,
  disableChartsInDegraded: true,
  disableHistoryInDegraded: true
});
```

### Cache Configuration
```typescript
import { useCacheStore } from './utils/intelligentCache';

useCacheStore.getState().config = {
  maxAgeSeconds: {
    incidents: 300,    // 5 minutes
    alerts: 300,
    // ... customize per category
  },
  maxCacheItems: 500,
  confidenceDecayHours: 24,
  autoCleanup: true,
  cleanupIntervalMs: 300000 // 5 minutes
};
```

---

## User Experience Principles

### 1. **Never Silent Failure**
Every degraded state is communicated. Operators always know what they're looking at.

### 2. **Honest Data Presentation**
Cached data is labeled with age and confidence. No misleading "fresh" displays.

### 3. **Calm Communication**
Degraded mode is presented professionally, not as an emergency. Language is clear and actionable.

### 4. **Graceful Degradation**
System remains useful even offline. Critical incident/alert data accessible via cache.

### 5. **Automatic Recovery**
When connection restored, system resynchronizes automatically and notifies operator.

### 6. **Trust Through Transparency**
Health scores, latency metrics, and constraints are visible. Operators understand system state.

---

## Monitoring & Observability

### Metrics to Track
- Network state transitions (frequency, reasons)
- Average time in degraded/offline mode
- Cache hit rate per category
- Failed requests (after all retries)
- Actions blocked by constraints (frequency per action)
- User interactions with refresh buttons

### Logging
```typescript
// Network state changes are logged automatically
console.log('[Network Health] online → degraded: Latency threshold crossed');

// Cache operations are logged
console.log('[Cache] Using cache fallback for /api/incidents (fetch failed)');

// API client logs retries
console.log('[API Client] Retry 2/2 for /api/devices after 4000ms');
```

---

## Future Enhancements

1. **Predictive Pre-caching** — Download critical data when connection is good
2. **Offline Queue** — Store operator notes/actions locally, sync when online
3. **Network Schedule** — Learn typical degraded periods, pre-cache accordingly
4. **Bandwidth Estimation** — Measure actual throughput, adjust thresholds
5. **Progressive Enhancement** — Load minimal UI first, enhance as bandwidth allows
6. **Service Worker** — Full offline app shell with cached assets

---

## Summary

This Low-Bandwidth Mode framework makes the system **resilient rather than fragile**. Operators in rural deployments with unreliable connectivity can trust that:

- ✅ They always know what's live vs cached
- ✅ They're warned about stale data before making decisions
- ✅ Critical incident/alert info remains accessible
- ✅ Dangerous actions are prevented when connectivity uncertain
- ✅ System recovers automatically when connection restored

The framework reinforces trust through **transparency, honesty, and calm professionalism** — essential for mission-critical monitoring in challenging network environments.
