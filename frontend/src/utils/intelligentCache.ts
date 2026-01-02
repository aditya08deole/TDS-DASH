/**
 * Intelligent Caching Layer
 * 
 * Last-known-good data fallback for offline/degraded operation
 * Clear timestamps and confidence labels
 * Ensures continuity without misleading operators
 * 
 * Design Philosophy:
 * - Never silently use stale data
 * - Always label cache age and source
 * - Confidence scores based on age
 * - Operators decide whether cached data is useful
 */

import create from 'zustand';
import { persist } from 'zustand/middleware';

export interface CachedDataItem<T = any> {
  key: string;
  data: T;
  timestamp: number;
  source: string;
  category: string;
  
  // Metadata
  expiresAt?: number;
  neverExpires?: boolean;
  
  // Confidence
  confidence: number; // 0-100
  isStale: boolean;
}

export interface CacheConfig {
  // Max age before data considered stale (seconds)
  maxAgeSeconds: Record<string, number>;
  
  // Max cache size (items)
  maxCacheItems: number;
  
  // Confidence calculation
  confidenceDecayHours: number;
  
  // Auto-cleanup
  autoCleanup: boolean;
  cleanupIntervalMs: number;
}

interface CacheStore {
  cache: Record<string, CachedDataItem>;
  config: CacheConfig;
  
  // Methods
  set: <T>(key: string, data: T, metadata: {
    source: string;
    category: string;
    expiresAt?: number;
    neverExpires?: boolean;
  }) => void;
  
  get: <T>(key: string) => CachedDataItem<T> | null;
  
  getWithFallback: <T>(
    key: string,
    fetchFn: () => Promise<T>,
    metadata: { source: string; category: string }
  ) => Promise<{ data: T; fromCache: boolean; item?: CachedDataItem<T> }>;
  
  has: (key: string) => boolean;
  isValid: (key: string) => boolean;
  isStale: (key: string) => boolean;
  
  getConfidence: (key: string) => number;
  
  invalidate: (key: string) => void;
  invalidateCategory: (category: string) => void;
  clear: () => void;
  
  cleanup: () => void;
  
  getCacheStats: () => {
    totalItems: number;
    categories: Record<string, number>;
    oldestItem: number;
    newestItem: number;
    averageAge: number;
  };
}

const DEFAULT_MAX_AGE: Record<string, number> = {
  incidents: 300,        // 5 minutes
  alerts: 300,           // 5 minutes
  systemHealth: 600,     // 10 minutes
  devices: 1800,         // 30 minutes
  locations: 3600,       // 1 hour
  metrics: 1800,         // 30 minutes
  history: 86400,        // 24 hours
  reports: 604800,       // 7 days
  config: 3600           // 1 hour
};

const DEFAULT_CONFIG: CacheConfig = {
  maxAgeSeconds: DEFAULT_MAX_AGE,
  maxCacheItems: 500,
  confidenceDecayHours: 24,
  autoCleanup: true,
  cleanupIntervalMs: 300000 // 5 minutes
};

export const useCacheStore = create<CacheStore>()(
  persist(
    (set, get) => ({
      cache: {},
      config: DEFAULT_CONFIG,
      
      set: (key, data, metadata) => {
        const now = Date.now();
        
        const item: CachedDataItem = {
          key,
          data,
          timestamp: now,
          source: metadata.source,
          category: metadata.category,
          expiresAt: metadata.expiresAt,
          neverExpires: metadata.neverExpires || false,
          confidence: 100,
          isStale: false
        };
        
        set(state => ({
          cache: {
            ...state.cache,
            [key]: item
          }
        }));
        
        // Check if cache size exceeds limit
        const cacheSize = Object.keys(get().cache).length;
        if (cacheSize > get().config.maxCacheItems) {
          get().cleanup();
        }
      },
      
      get: (key) => {
        const item = get().cache[key];
        
        if (!item) {
          return null;
        }
        
        // Update confidence and stale status
        const confidence = get().getConfidence(key);
        const isStale = get().isStale(key);
        
        return {
          ...item,
          confidence,
          isStale
        };
      },
      
      getWithFallback: async (key, fetchFn, metadata) => {
        try {
          // Try to fetch fresh data
          const data = await fetchFn();
          
          // Cache the fresh data
          get().set(key, data, metadata);
          
          return { data, fromCache: false };
        } catch (error) {
          console.warn(`[Cache] Fetch failed for ${key}, using cached data`, error);
          
          // Fallback to cache
          const cachedItem = get().get(key);
          
          if (cachedItem) {
            return {
              data: cachedItem.data,
              fromCache: true,
              item: cachedItem
            };
          }
          
          // No cache available, rethrow error
          throw error;
        }
      },
      
      has: (key) => {
        return key in get().cache;
      },
      
      isValid: (key) => {
        const item = get().cache[key];
        
        if (!item) {
          return false;
        }
        
        if (item.neverExpires) {
          return true;
        }
        
        const now = Date.now();
        
        // Check explicit expiration
        if (item.expiresAt && now > item.expiresAt) {
          return false;
        }
        
        // Check category max age
        const maxAge = get().config.maxAgeSeconds[item.category] || 3600;
        const age = (now - item.timestamp) / 1000;
        
        return age < maxAge;
      },
      
      isStale: (key) => {
        const item = get().cache[key];
        
        if (!item || item.neverExpires) {
          return false;
        }
        
        const maxAge = get().config.maxAgeSeconds[item.category] || 3600;
        const age = (Date.now() - item.timestamp) / 1000;
        
        // Stale if older than 50% of max age
        return age > maxAge * 0.5;
      },
      
      getConfidence: (key) => {
        const item = get().cache[key];
        
        if (!item) {
          return 0;
        }
        
        if (item.neverExpires) {
          return 100;
        }
        
        const ageHours = (Date.now() - item.timestamp) / (1000 * 60 * 60);
        const decayHours = get().config.confidenceDecayHours;
        
        // Linear decay: 100% at 0 hours, 0% at decayHours
        const confidence = Math.max(0, 100 - (ageHours / decayHours) * 100);
        
        return Math.round(confidence);
      },
      
      invalidate: (key) => {
        set(state => {
          const newCache = { ...state.cache };
          delete newCache[key];
          return { cache: newCache };
        });
      },
      
      invalidateCategory: (category) => {
        set(state => {
          const newCache = { ...state.cache };
          
          Object.keys(newCache).forEach(key => {
            if (newCache[key].category === category) {
              delete newCache[key];
            }
          });
          
          return { cache: newCache };
        });
      },
      
      clear: () => {
        set({ cache: {} });
      },
      
      cleanup: () => {
        const now = Date.now();
        
        set(state => {
          const newCache = { ...state.cache };
          const items = Object.values(newCache);
          
          // Remove expired items
          items.forEach(item => {
            if (!get().isValid(item.key)) {
              delete newCache[item.key];
            }
          });
          
          // If still over limit, remove oldest items
          const remaining = Object.values(newCache);
          if (remaining.length > state.config.maxCacheItems) {
            const sorted = remaining.sort((a, b) => a.timestamp - b.timestamp);
            const toRemove = remaining.length - state.config.maxCacheItems;
            
            sorted.slice(0, toRemove).forEach(item => {
              delete newCache[item.key];
            });
          }
          
          return { cache: newCache };
        });
        
        console.log(`[Cache] Cleanup complete. Items: ${Object.keys(get().cache).length}`);
      },
      
      getCacheStats: () => {
        const items = Object.values(get().cache);
        
        if (items.length === 0) {
          return {
            totalItems: 0,
            categories: {},
            oldestItem: 0,
            newestItem: 0,
            averageAge: 0
          };
        }
        
        const categories: Record<string, number> = {};
        let oldestTimestamp = Date.now();
        let newestTimestamp = 0;
        let totalAge = 0;
        
        items.forEach(item => {
          // Count by category
          categories[item.category] = (categories[item.category] || 0) + 1;
          
          // Track oldest/newest
          if (item.timestamp < oldestTimestamp) {
            oldestTimestamp = item.timestamp;
          }
          if (item.timestamp > newestTimestamp) {
            newestTimestamp = item.timestamp;
          }
          
          // Sum age
          totalAge += Date.now() - item.timestamp;
        });
        
        return {
          totalItems: items.length,
          categories,
          oldestItem: oldestTimestamp,
          newestItem: newestTimestamp,
          averageAge: totalAge / items.length
        };
      }
    }),
    {
      name: 'intelligent-cache-storage',
      getStorage: () => localStorage,
      partialize: (state) => ({
        cache: state.cache,
        config: state.config
      })
    }
  )
);

// Auto-cleanup interval
let cleanupInterval: NodeJS.Timeout | null = null;

export function startCacheCleanup() {
  const store = useCacheStore.getState();
  
  if (!store.config.autoCleanup || cleanupInterval) {
    return;
  }
  
  cleanupInterval = setInterval(() => {
    store.cleanup();
  }, store.config.cleanupIntervalMs);
  
  console.log('[Cache] Auto-cleanup started');
}

export function stopCacheCleanup() {
  if (cleanupInterval) {
    clearInterval(cleanupInterval);
    cleanupInterval = null;
    console.log('[Cache] Auto-cleanup stopped');
  }
}

/**
 * Custom hook for cached data fetching
 */
export function useCachedData<T>(
  key: string,
  fetchFn: () => Promise<T>,
  options: {
    source: string;
    category: string;
    refetchInterval?: number;
    enabled?: boolean;
  }
) {
  const [data, setData] = React.useState<T | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);
  const [fromCache, setFromCache] = React.useState(false);
  const [cacheItem, setCacheItem] = React.useState<CachedDataItem<T> | null>(null);
  
  const cache = useCacheStore();
  
  const fetch = React.useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await cache.getWithFallback(key, fetchFn, {
        source: options.source,
        category: options.category
      });
      
      setData(result.data);
      setFromCache(result.fromCache);
      setCacheItem(result.item || null);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [key, fetchFn, cache, options.source, options.category]);
  
  React.useEffect(() => {
    if (options.enabled === false) {
      return;
    }
    
    // Initial fetch
    fetch();
    
    // Refetch interval
    if (options.refetchInterval) {
      const interval = setInterval(fetch, options.refetchInterval * 1000);
      return () => clearInterval(interval);
    }
  }, [fetch, options.enabled, options.refetchInterval]);
  
  return {
    data,
    isLoading,
    error,
    fromCache,
    cacheItem,
    refetch: fetch
  };
}

/**
 * Import React for hooks
 */
import React from 'react';
