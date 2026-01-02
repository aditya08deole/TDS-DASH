/**
 * Cognitive Load Reduction Framework
 * 
 * Human-factors engineering for safety-critical operations under fatigue, stress, and time pressure.
 * Designed for prolonged operations, night shifts, and emergency conditions.
 * 
 * Core Principles:
 * - Recognition over recall
 * - Clarity over density
 * - Guidance over raw data
 * - Support judgment, don't replace it
 */

import { create } from 'zustand';

/**
 * Information Density Levels
 * Controls how much information is visible at once
 */
export type InformationDensity = 
  | 'glance'     // Immediate status only (2-3 seconds to comprehend)
  | 'summary'    // High-level overview (5-10 seconds to comprehend)
  | 'detailed'   // Full context (30+ seconds to comprehend)
  | 'analytical'; // Deep dive, intentional interaction required

/**
 * Cognitive Load State
 * Tracks operator's current cognitive capacity and adjusts interface accordingly
 */
export interface CognitiveLoadState {
  // Operator state indicators
  isIncidentActive: boolean;
  isFatigued: boolean;          // Detected via time-of-day or shift length
  isDistracted: boolean;        // Detected via interaction patterns
  isTimeConstrained: boolean;   // Detected via incident severity
  
  // Current interface configuration
  currentDensity: InformationDensity;
  maxVisibleElements: number;
  enabledComplexVisualizations: boolean;
  
  // Adaptive behaviors
  autoSimplifyThreshold: number;  // Number of simultaneous alerts before simplification
  confirmationDelayMs: number;    // Delay before accepting high-impact actions
  
  // Methods
  setIncidentActive: (active: boolean) => void;
  setFatigued: (fatigued: boolean) => void;
  setDensity: (density: InformationDensity) => void;
  shouldShowElement: (priority: ElementPriority) => boolean;
  getRecommendedDensity: () => InformationDensity;
}

export type ElementPriority = 'critical' | 'high' | 'medium' | 'low' | 'analytical';

export const useCognitiveLoad = create<CognitiveLoadState>((set, get) => ({
  // Initial state
  isIncidentActive: false,
  isFatigued: false,
  isDistracted: false,
  isTimeConstrained: false,
  
  currentDensity: 'summary',
  maxVisibleElements: 20,
  enabledComplexVisualizations: true,
  
  autoSimplifyThreshold: 5,
  confirmationDelayMs: 2000,
  
  // Actions
  setIncidentActive: (active) => {
    set({ isIncidentActive: active, isTimeConstrained: active });
    
    if (active) {
      // Incident mode: simplify immediately
      set({ 
        currentDensity: 'glance',
        maxVisibleElements: 8,
        enabledComplexVisualizations: false,
        confirmationDelayMs: 3000
      });
    } else {
      // Normal mode: restore defaults
      set({ 
        currentDensity: 'summary',
        maxVisibleElements: 20,
        enabledComplexVisualizations: true,
        confirmationDelayMs: 2000
      });
    }
  },
  
  setFatigued: (fatigued) => {
    set({ isFatigued: fatigued });
    
    if (fatigued) {
      // Reduce complexity during fatigue
      set({ 
        maxVisibleElements: 12,
        confirmationDelayMs: 3000
      });
    }
  },
  
  setDensity: (density) => {
    const limits = {
      glance: 8,
      summary: 20,
      detailed: 50,
      analytical: 100
    };
    
    set({ 
      currentDensity: density,
      maxVisibleElements: limits[density],
      enabledComplexVisualizations: density !== 'glance'
    });
  },
  
  shouldShowElement: (priority) => {
    const { currentDensity, isIncidentActive } = get();
    
    // During incidents, show only critical and high priority
    if (isIncidentActive) {
      return priority === 'critical' || priority === 'high';
    }
    
    // Normal operation: density-based filtering
    const visibilityMap = {
      glance: ['critical'],
      summary: ['critical', 'high'],
      detailed: ['critical', 'high', 'medium'],
      analytical: ['critical', 'high', 'medium', 'low', 'analytical']
    };
    
    return visibilityMap[currentDensity].includes(priority);
  },
  
  getRecommendedDensity: () => {
    const { isIncidentActive, isFatigued, isTimeConstrained } = get();
    
    if (isIncidentActive || isTimeConstrained) return 'glance';
    if (isFatigued) return 'summary';
    return 'detailed';
  }
}));

/**
 * Progressive Disclosure Hook
 * Implements information layering: glance → summary → details
 */
export function useProgressiveDisclosure<T>(
  data: T,
  options: {
    glanceView: (data: T) => React.ReactNode;
    summaryView: (data: T) => React.ReactNode;
    detailedView: (data: T) => React.ReactNode;
    analyticalView?: (data: T) => React.ReactNode;
  }
) {
  const { currentDensity } = useCognitiveLoad();
  
  const viewMap = {
    glance: options.glanceView,
    summary: options.summaryView,
    detailed: options.detailedView,
    analytical: options.analyticalView || options.detailedView
  };
  
  return {
    currentView: viewMap[currentDensity](data),
    density: currentDensity,
    canDrillDown: currentDensity !== 'analytical',
    canSimplify: currentDensity !== 'glance'
  };
}

/**
 * Fatigue Detection
 * Automatically detects operator fatigue based on time and shift patterns
 */
export function useFatigueDetection() {
  const { setFatigued } = useCognitiveLoad();
  
  React.useEffect(() => {
    const checkFatigue = () => {
      const now = new Date();
      const hour = now.getHours();
      
      // Night shift hours (10 PM - 6 AM)
      const isNightShift = hour >= 22 || hour < 6;
      
      // Peak fatigue hours (2 AM - 4 AM)
      const isPeakFatigue = hour >= 2 && hour < 4;
      
      setFatigued(isNightShift || isPeakFatigue);
    };
    
    // Check immediately and every 30 minutes
    checkFatigue();
    const interval = setInterval(checkFatigue, 30 * 60 * 1000);
    
    return () => clearInterval(interval);
  }, [setFatigued]);
}

/**
 * Attention Budget Manager
 * Limits simultaneous attention demands to prevent overload
 */
interface AttentionDemand {
  id: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  message: string;
  timestamp: number;
}

interface AttentionBudgetState {
  demands: AttentionDemand[];
  maxSimultaneous: number;
  
  addDemand: (demand: Omit<AttentionDemand, 'timestamp'>) => void;
  removeDemand: (id: string) => void;
  getTopDemands: () => AttentionDemand[];
  isOverloaded: () => boolean;
}

export const useAttentionBudget = create<AttentionBudgetState>((set, get) => ({
  demands: [],
  maxSimultaneous: 3,  // Miller's Law: 7±2, we use conservative 3 for critical systems
  
  addDemand: (demand) => {
    set(state => ({
      demands: [...state.demands, { ...demand, timestamp: Date.now() }]
    }));
  },
  
  removeDemand: (id) => {
    set(state => ({
      demands: state.demands.filter(d => d.id !== id)
    }));
  },
  
  getTopDemands: () => {
    const { demands, maxSimultaneous } = get();
    
    // Sort by priority, then by timestamp (oldest first)
    const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    
    return demands
      .sort((a, b) => {
        const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
        return priorityDiff !== 0 ? priorityDiff : a.timestamp - b.timestamp;
      })
      .slice(0, maxSimultaneous);
  },
  
  isOverloaded: () => {
    return get().demands.length > get().maxSimultaneous;
  }
}));

/**
 * Decision Point Marker
 * Explicitly marks points where operator decision is required
 */
export interface DecisionPoint {
  question: string;           // Clear question requiring answer
  context: string;            // Why this decision matters
  options: DecisionOption[];  // Available choices
  recommendation?: string;    // System recommendation (if any)
  confidenceLevel?: number;   // Confidence in recommendation (0-100)
  timeConstraint?: string;    // "Immediate" | "Within 5 minutes" | "No rush"
  consequences: {
    option: string;
    result: string;
  }[];
}

export interface DecisionOption {
  id: string;
  label: string;
  description: string;
  isReversible: boolean;
  riskLevel: 'low' | 'medium' | 'high';
  estimatedImpact: string;
}

/**
 * Chunking Utility
 * Breaks complex information into digestible chunks (7±2 rule)
 */
export function chunkInformation<T>(
  items: T[],
  maxChunkSize: number = 5  // Conservative for safety-critical
): T[][] {
  const chunks: T[][] = [];
  
  for (let i = 0; i < items.length; i += maxChunkSize) {
    chunks.push(items.slice(i, i + maxChunkSize));
  }
  
  return chunks;
}

/**
 * Recognition Memory Support
 * Provides consistent visual markers to support recognition over recall
 */
export interface RecognitionMarker {
  type: 'status' | 'action' | 'location' | 'severity';
  value: string;
  icon: string;
  color: string;
  shape: 'circle' | 'square' | 'triangle' | 'diamond';
  description: string;
}

/**
 * Fixed visual markers that NEVER change meaning across the system
 */
export const RECOGNITION_MARKERS: Record<string, RecognitionMarker> = {
  // Status markers
  'status.online': {
    type: 'status',
    value: 'online',
    icon: 'check-circle',
    color: '#22c55e',
    shape: 'circle',
    description: 'Device operating normally'
  },
  'status.offline': {
    type: 'status',
    value: 'offline',
    icon: 'x-circle',
    color: '#94a3b8',
    shape: 'circle',
    description: 'Device not communicating'
  },
  'status.degraded': {
    type: 'status',
    value: 'degraded',
    icon: 'alert-triangle',
    color: '#f59e0b',
    shape: 'triangle',
    description: 'Device functioning with issues'
  },
  
  // Severity markers
  'severity.emergency': {
    type: 'severity',
    value: 'emergency',
    icon: 'alert-octagon',
    color: '#dc2626',
    shape: 'diamond',
    description: 'Immediate action required - public safety risk'
  },
  'severity.critical': {
    type: 'severity',
    value: 'critical',
    icon: 'alert-circle',
    color: '#ef4444',
    shape: 'circle',
    description: 'Urgent attention needed - system failure'
  },
  'severity.high': {
    type: 'severity',
    value: 'high',
    icon: 'alert-triangle',
    color: '#f97316',
    shape: 'triangle',
    description: 'Important - requires response'
  },
  'severity.medium': {
    type: 'severity',
    value: 'medium',
    icon: 'info',
    color: '#f59e0b',
    shape: 'square',
    description: 'Monitor situation'
  },
  'severity.low': {
    type: 'severity',
    value: 'low',
    icon: 'info',
    color: '#3b82f6',
    shape: 'circle',
    description: 'Informational only'
  },
  
  // Action markers
  'action.acknowledge': {
    type: 'action',
    value: 'acknowledge',
    icon: 'check',
    color: '#3b82f6',
    shape: 'square',
    description: 'Confirm awareness'
  },
  'action.investigate': {
    type: 'action',
    value: 'investigate',
    icon: 'search',
    color: '#f59e0b',
    shape: 'circle',
    description: 'Review details'
  },
  'action.escalate': {
    type: 'action',
    value: 'escalate',
    icon: 'arrow-up',
    color: '#ef4444',
    shape: 'triangle',
    description: 'Contact supervisor'
  }
};

/**
 * Cognitive Fatigue Score
 * Estimates operator's current cognitive capacity
 */
export function calculateCognitiveFatigue(factors: {
  hoursSinceShiftStart: number;
  numberOfIncidents: number;
  numberOfInterruptions: number;
  isNightShift: boolean;
  consecutiveDaysWorking: number;
}): {
  score: number;  // 0-100 (higher = more fatigued)
  level: 'fresh' | 'alert' | 'tired' | 'fatigued' | 'exhausted';
  recommendations: string[];
} {
  let score = 0;
  
  // Time-based fatigue (0-40 points)
  score += Math.min(factors.hoursSinceShiftStart * 3, 40);
  
  // Night shift penalty (+20 points)
  if (factors.isNightShift) score += 20;
  
  // Incident load (0-20 points)
  score += Math.min(factors.numberOfIncidents * 5, 20);
  
  // Interruption penalty (0-10 points)
  score += Math.min(factors.numberOfInterruptions * 2, 10);
  
  // Consecutive days penalty (0-10 points)
  score += Math.min((factors.consecutiveDaysWorking - 1) * 2, 10);
  
  // Clamp to 0-100
  score = Math.min(Math.max(score, 0), 100);
  
  // Determine level
  let level: 'fresh' | 'alert' | 'tired' | 'fatigued' | 'exhausted';
  if (score < 20) level = 'fresh';
  else if (score < 40) level = 'alert';
  else if (score < 60) level = 'tired';
  else if (score < 80) level = 'fatigued';
  else level = 'exhausted';
  
  // Recommendations
  const recommendations: string[] = [];
  if (score >= 60) {
    recommendations.push('Consider simplified interface mode');
    recommendations.push('Increase confirmation delays for critical actions');
  }
  if (score >= 80) {
    recommendations.push('Request backup operator if available');
    recommendations.push('Prioritize critical tasks only');
  }
  
  return { score, level, recommendations };
}

/**
 * Working Memory Manager
 * Tracks items in operator's working memory to prevent overload
 */
interface WorkingMemoryItem {
  id: string;
  type: 'device' | 'alert' | 'location' | 'task';
  label: string;
  addedAt: number;
}

interface WorkingMemoryState {
  items: WorkingMemoryItem[];
  maxCapacity: number;  // 7±2, we use 5 for safety-critical
  
  addItem: (item: Omit<WorkingMemoryItem, 'addedAt'>) => void;
  removeItem: (id: string) => void;
  clearAll: () => void;
  isAtCapacity: () => boolean;
  getRecentItems: (count: number) => WorkingMemoryItem[];
}

export const useWorkingMemory = create<WorkingMemoryState>((set, get) => ({
  items: [],
  maxCapacity: 5,
  
  addItem: (item) => {
    const current = get().items;
    
    // Remove oldest if at capacity
    const newItems = current.length >= get().maxCapacity
      ? current.slice(1)
      : current;
    
    set({
      items: [...newItems, { ...item, addedAt: Date.now() }]
    });
  },
  
  removeItem: (id) => {
    set(state => ({
      items: state.items.filter(item => item.id !== id)
    }));
  },
  
  clearAll: () => {
    set({ items: [] });
  },
  
  isAtCapacity: () => {
    return get().items.length >= get().maxCapacity;
  },
  
  getRecentItems: (count) => {
    return get().items
      .sort((a, b) => b.addedAt - a.addedAt)
      .slice(0, count);
  }
}));
