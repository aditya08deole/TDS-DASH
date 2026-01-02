import { create } from 'zustand';

export type TimeMode = 'live' | 'recent-15m' | 'recent-1h' | 'operational-24h' | 'investigative';

export interface TimeRange {
  start: Date;
  end: Date;
}

export interface TimeContext {
  mode: TimeMode;
  customRange?: TimeRange;
  isPaused: boolean;
  lastUpdate: Date;
  serverTimeOffset: number; // milliseconds offset between server and client
  deviceTimeZone?: string;
}

interface TimeContextStore {
  context: TimeContext;
  
  // Actions
  setMode: (mode: TimeMode) => void;
  setCustomRange: (range: TimeRange) => void;
  pauseLiveMode: () => void;
  resumeLiveMode: () => void;
  syncServerTime: (serverTime: Date) => void;
  updateLastRefresh: () => void;
  
  // Computed
  getEffectiveRange: () => TimeRange;
  isLive: () => boolean;
  getDataStaleness: (timestamp: Date) => number; // minutes
}

const getDefaultRange = (mode: TimeMode): TimeRange => {
  const now = new Date();
  const end = now;
  let start: Date;
  
  switch (mode) {
    case 'live':
      start = new Date(now.getTime() - 15 * 60 * 1000); // Last 15 minutes
      break;
    case 'recent-15m':
      start = new Date(now.getTime() - 15 * 60 * 1000);
      break;
    case 'recent-1h':
      start = new Date(now.getTime() - 60 * 60 * 1000);
      break;
    case 'operational-24h':
      start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      break;
    default:
      start = new Date(now.getTime() - 60 * 60 * 1000);
  }
  
  return { start, end };
};

export const useTimeContext = create<TimeContextStore>((set, get) => ({
  context: {
    mode: 'live',
    isPaused: false,
    lastUpdate: new Date(),
    serverTimeOffset: 0
  },
  
  setMode: (mode: TimeMode) => {
    set({
      context: {
        ...get().context,
        mode,
        isPaused: false,
        customRange: mode === 'investigative' ? get().context.customRange : undefined
      }
    });
  },
  
  setCustomRange: (range: TimeRange) => {
    set({
      context: {
        ...get().context,
        mode: 'investigative',
        customRange: range,
        isPaused: true
      }
    });
  },
  
  pauseLiveMode: () => {
    set({
      context: {
        ...get().context,
        isPaused: true
      }
    });
  },
  
  resumeLiveMode: () => {
    set({
      context: {
        ...get().context,
        isPaused: false,
        lastUpdate: new Date()
      }
    });
  },
  
  syncServerTime: (serverTime: Date) => {
    const clientTime = new Date();
    const offset = serverTime.getTime() - clientTime.getTime();
    
    set({
      context: {
        ...get().context,
        serverTimeOffset: offset
      }
    });
  },
  
  updateLastRefresh: () => {
    set({
      context: {
        ...get().context,
        lastUpdate: new Date()
      }
    });
  },
  
  getEffectiveRange: () => {
    const { context } = get();
    
    if (context.mode === 'investigative' && context.customRange) {
      return context.customRange;
    }
    
    return getDefaultRange(context.mode);
  },
  
  isLive: () => {
    const { context } = get();
    return context.mode === 'live' && !context.isPaused;
  },
  
  getDataStaleness: (timestamp: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - timestamp.getTime();
    return Math.floor(diffMs / 60000); // minutes
  }
}));
