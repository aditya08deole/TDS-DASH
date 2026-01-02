# Severity-Driven Motion System - Integration Guide

## Overview
Animation as cognitive signal for mission-critical IoT dashboard. Motion is rare, intentional, strictly tied to system meaning.

## Core Principle
**Visual calm under normal conditions. Motion only when operator action/awareness required.**

---

## Quick Start

### 1. Install Dependencies
```bash
cd frontend
npm install animejs @types/animejs
```

### 2. Import Motion Components
```typescript
import { MotionIncidentCard } from './components/motion/MotionIncidentCard';
import { useIncidentMotion } from './services/motion/useMotion';
import './styles/motionSystem.css';
```

### 3. Replace Static Incident Cards
```typescript
// Before:
<div className="incident-card">...</div>

// After:
<MotionIncidentCard 
  incident={incident}
  isNew={isNewIncident}
  onAcknowledge={handleAcknowledge}
  onResolve={handleResolve}
/>
```

---

## Motion Behaviors

### Severity Pulse (Critical/Emergency Only)
- **When**: Unresolved critical/emergency incidents
- **Effect**: Slow breathing pulse (2.5s cycle)
- **Implementation**: Subtle opacity + soft glow
- **Stops**: Immediately on acknowledge/resolve
- **Limit**: Max 3 simultaneous pulses (hierarchical)

### Escalation Animation
- **When**: Incident severity increases (e.g., Major → Critical)
- **Effect**: Quick emphasis motion + smooth color transition
- **Duration**: 280ms
- **Behavior**: Runs once, never loops

### De-escalation Animation
- **When**: Incident severity decreases
- **Effect**: Gentle color transition
- **Duration**: 336ms (slower than escalation)

### Resolution Animation
- **When**: Incident resolved
- **Effect**: Fade-out + slight upward slide
- **Duration**: 400ms + 200ms delay

### Acknowledgment Animation
- **When**: Operator acknowledges incident
- **Effect**: Quick color flash confirmation
- **Duration**: 180ms
- **Result**: Pulse stops, opacity reduces to 0.7

### New Incident Entrance
- **When**: New incident detected
- **Effect**: Gentle fade-in from slightly above
- **Duration**: 320ms

---

## Using Motion Hooks

### Full Incident Motion Management
```typescript
import { useIncidentMotion } from './services/motion/useMotion';

const MyIncidentCard = ({ incident }) => {
  const motionRef = useIncidentMotion(
    incident.id,
    incident.severity, // 'minor' | 'major' | 'critical' | 'emergency'
    incident.status,   // 'active' | 'acknowledged' | 'resolved'
    isNew             // true for entrance animation
  );
  
  return <div ref={motionRef}>...</div>;
};
```

### Individual Motion Types
```typescript
// Severity pulse only
const pulseRef = useSeverityPulse(incidentId, severity, status);

// Severity transitions only
const transitionRef = useSeverityTransition(severity);

// Resolution animation only
const resolutionRef = useResolutionAnimation(isResolved, onComplete);

// Acknowledgment trigger
const { elementRef, triggerAcknowledgment } = useAcknowledgmentAnimation();
```

---

## Motion Configuration

### Default Configuration
```typescript
import { DEFAULT_MOTION_CONFIG } from './services/motion/severityMotion';

const config = {
  enableMotion: true,
  respectReducedMotion: true,
  maxSimultaneousPulses: 3,
  pulseConfig: {
    duration: 2500,      // 2.5s breathing cycle
    minOpacity: 0.85,
    maxOpacity: 1.0,
    glowIntensity: 8
  },
  escalationConfig: {
    duration: 280,       // Fast but not jarring
    microScale: 1.02,    // 2% scale bump
    elevationChange: 12
  },
  resolutionConfig: {
    duration: 400,
    fadeDelay: 200
  }
};
```

### Custom Configuration
```typescript
import { MotionConfig } from './services/motion/severityMotion';

const customConfig: MotionConfig = {
  ...DEFAULT_MOTION_CONFIG,
  maxSimultaneousPulses: 5, // Allow more pulses
  pulseConfig: {
    ...DEFAULT_MOTION_CONFIG.pulseConfig,
    duration: 3000 // Slower pulse
  }
};
```

---

## Hierarchical Pulse Management

The `PulseManager` ensures cognitive clarity by limiting simultaneous pulses:

```typescript
import { globalPulseManager } from './services/motion/severityMotion';

// Automatically managed by useIncidentMotion hook
// Manual control if needed:
globalPulseManager.registerIncident(id, element, severity, status);
globalPulseManager.stopPulse(id);
globalPulseManager.stopAll();
```

**Rules:**
- Only critical/emergency incidents can pulse
- Max 3 simultaneous pulses (configurable)
- Emergency incidents prioritized over critical
- Older incidents prioritized if same severity
- Lesser incidents remain visible but non-pulsing

---

## Accessibility

### Reduced Motion Support
Automatically respects `prefers-reduced-motion` user preference:
- Pulses disabled
- Transitions reduced to color/opacity changes only
- Layout shifts preserved for communication

### Manual Control
```typescript
import { useReducedMotion } from './services/motion/useMotion';

const prefersReduced = useReducedMotion();
if (prefersReduced) {
  // Provide alternative static indicators
}
```

---

## Motion Components

### MotionIncidentCard
Full-featured incident card with all motion behaviors:
```typescript
<MotionIncidentCard
  incident={incident}
  isNew={false}
  onAcknowledge={(id) => handleAck(id)}
  onResolve={(id) => handleResolve(id)}
/>
```

### MotionMapMarker
Pulsing map markers for geospatial view:
```typescript
<MotionMapMarker
  incidentId={incident.id}
  severity={incident.severity}
  status={incident.status}
  position={{ lat: 40.7, lon: -74.0 }}
  onClick={() => showDetails(incident)}
/>
```

### MotionLocationHeader
Location headers pulse when containing critical incidents:
```typescript
<MotionLocationHeader
  locationId={location.id}
  locationName={location.name}
  criticalCount={3}
  emergencyCount={1}
/>
```

---

## Demo Component

Test all motion behaviors interactively:
```typescript
import { MotionDemo } from './components/motion/MotionDemo';

<MotionDemo />
```

**Features:**
- Add incidents at any severity
- Escalate/acknowledge/resolve
- Visual hierarchy demonstration
- Reduced-motion testing

---

## Integration with Existing Dashboard

### Step 1: Update Dashboard.tsx
```typescript
import { MotionIncidentCard } from './components/motion/MotionIncidentCard';
import { globalPulseManager } from './services/motion/severityMotion';
import './styles/motionSystem.css';

// On unmount, cleanup
useEffect(() => {
  return () => globalPulseManager.stopAll();
}, []);
```

### Step 2: Replace Incident Rendering
```typescript
{incidents.map(incident => (
  <MotionIncidentCard
    key={incident.id}
    incident={incident}
    isNew={incident.detectedAt > lastViewTime}
    onAcknowledge={acknowledgeIncident}
    onResolve={resolveIncident}
  />
))}
```

### Step 3: Add Map Markers (if using maps)
```typescript
{incidentsOnMap.map(incident => (
  <MotionMapMarker
    key={incident.id}
    incidentId={incident.id}
    severity={incident.severity}
    status={incident.status}
    position={incident.location.coordinates}
    onClick={() => selectIncident(incident.id)}
  />
))}
```

---

## Strict Motion Rules (Enforced)

✅ **Approved:**
- Opacity modulation (0.85 - 1.0)
- Soft glow (box-shadow blur)
- Smooth color interpolation
- Micro-scale emphasis (1.02x max)
- Gentle fade transitions
- Easing: `easeInOutQuad`, `easeOutCubic`

❌ **Forbidden:**
- Flashing/blinking
- Rapid oscillations
- Elastic/bounce easing
- Scale bouncing
- Playful animations
- Time-driven loops (except controlled pulses)

---

## State-Driven Triggers

All motion bound to meaningful state changes:

| State Change | Animation |
|--------------|-----------|
| Incident created | Gentle entrance |
| Severity increases | Escalation emphasis |
| Severity decreases | De-escalation calm |
| Acknowledged | Flash confirmation, pulse stops |
| Resolved | Fade-out removal |
| Critical unresolved | Continuous pulse |

**No time-driven animations.** Motion only occurs in response to data state changes.

---

## Performance Notes

- Uses Anime.js for GPU-accelerated animations
- `will-change` CSS hints for pulsing elements
- Automatic cleanup on unmount
- Max 3 simultaneous pulses prevents overload
- Reduced-motion disables expensive animations

---

## 2 AM Operator Test

Can a tired operator immediately determine:
1. ✅ **That something is wrong** → Pulsing element catches attention
2. ✅ **How serious it is** → Color + severity badge + pulse intensity
3. ✅ **Whether still unresolved** → Pulse = active, no pulse = acknowledged

**Motion is precision communication, not embellishment.**

---

## Files Created

```
frontend/src/
├── services/motion/
│   ├── severityMotion.ts       (680 lines) - Core engine
│   └── useMotion.ts            (220 lines) - React hooks
├── components/motion/
│   ├── MotionIncidentCard.tsx  (230 lines) - Enhanced components
│   └── MotionDemo.tsx          (150 lines) - Interactive demo
└── styles/
    └── motionSystem.css        (280 lines) - Motion styling
```

**Total: ~1,560 lines of disciplined, authoritative motion design**
