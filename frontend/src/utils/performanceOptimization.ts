/**
 * Performance Optimization Utilities
 * 
 * Scalable data loading patterns for growing datasets:
 * - Pagination
 * - Lazy loading
 * - Virtualized lists
 * - Adaptive map clustering
 * - Progressive data disclosure
 * - Intelligent caching
 */

import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * Pagination Helper
 */
export interface PaginationState {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface PaginationControls {
  state: PaginationState;
  goToPage: (page: number) => void;
  nextPage: () => void;
  previousPage: () => void;
  setPageSize: (size: number) => void;
  reset: () => void;
}

export function usePagination(initialPageSize: number = 50): PaginationControls {
  const [state, setState] = useState<PaginationState>({
    page: 1,
    pageSize: initialPageSize,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false
  });
  
  const updateTotal = useCallback((total: number) => {
    setState(prev => {
      const totalPages = Math.ceil(total / prev.pageSize);
      return {
        ...prev,
        total,
        totalPages,
        hasNext: prev.page < totalPages,
        hasPrevious: prev.page > 1
      };
    });
  }, []);
  
  const goToPage = useCallback((page: number) => {
    setState(prev => ({
      ...prev,
      page: Math.max(1, Math.min(page, prev.totalPages)),
      hasNext: page < prev.totalPages,
      hasPrevious: page > 1
    }));
  }, []);
  
  const nextPage = useCallback(() => {
    setState(prev => {
      if (!prev.hasNext) return prev;
      return {
        ...prev,
        page: prev.page + 1,
        hasNext: prev.page + 1 < prev.totalPages,
        hasPrevious: true
      };
    });
  }, []);
  
  const previousPage = useCallback(() => {
    setState(prev => {
      if (!prev.hasPrevious) return prev;
      return {
        ...prev,
        page: prev.page - 1,
        hasNext: true,
        hasPrevious: prev.page - 1 > 1
      };
    });
  }, []);
  
  const setPageSize = useCallback((pageSize: number) => {
    setState(prev => {
      const totalPages = Math.ceil(prev.total / pageSize);
      const newPage = Math.min(prev.page, totalPages);
      return {
        ...prev,
        pageSize,
        page: newPage,
        totalPages,
        hasNext: newPage < totalPages,
        hasPrevious: newPage > 1
      };
    });
  }, []);
  
  const reset = useCallback(() => {
    setState({
      page: 1,
      pageSize: initialPageSize,
      total: 0,
      totalPages: 0,
      hasNext: false,
      hasPrevious: false
    });
  }, [initialPageSize]);
  
  return {
    state,
    goToPage,
    nextPage,
    previousPage,
    setPageSize,
    reset
  };
}

/**
 * Infinite Scroll / Lazy Loading
 */
export interface InfiniteScrollOptions {
  threshold?: number; // pixels from bottom to trigger
  enabled?: boolean;
}

export function useInfiniteScroll(
  onLoadMore: () => void,
  options: InfiniteScrollOptions = {}
) {
  const { threshold = 200, enabled = true } = options;
  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  
  useEffect(() => {
    if (!enabled) return;
    
    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          onLoadMore();
        }
      },
      {
        rootMargin: `${threshold}px`
      }
    );
    
    if (sentinelRef.current) {
      observerRef.current.observe(sentinelRef.current);
    }
    
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [onLoadMore, threshold, enabled]);
  
  return sentinelRef;
}

/**
 * Virtual List Hook
 * 
 * For rendering large lists efficiently (thousands of items).
 */
export interface VirtualListOptions {
  itemHeight: number;
  containerHeight: number;
  overscan?: number; // Extra items to render above/below
}

export interface VirtualListResult {
  virtualItems: Array<{
    index: number;
    offsetTop: number;
  }>;
  totalHeight: number;
  scrollToIndex: (index: number) => void;
}

export function useVirtualList(
  itemCount: number,
  options: VirtualListOptions
): VirtualListResult {
  const { itemHeight, containerHeight, overscan = 3 } = options;
  const [scrollTop, setScrollTop] = useState(0);
  const scrollElementRef = useRef<HTMLElement | null>(null);
  
  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const endIndex = Math.min(
    itemCount - 1,
    Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
  );
  
  const virtualItems = [];
  for (let i = startIndex; i <= endIndex; i++) {
    virtualItems.push({
      index: i,
      offsetTop: i * itemHeight
    });
  }
  
  const totalHeight = itemCount * itemHeight;
  
  const scrollToIndex = useCallback((index: number) => {
    if (scrollElementRef.current) {
      scrollElementRef.current.scrollTop = index * itemHeight;
    }
  }, [itemHeight]);
  
  const handleScroll = useCallback((e: Event) => {
    const target = e.target as HTMLElement;
    setScrollTop(target.scrollTop);
  }, []);
  
  useEffect(() => {
    const element = scrollElementRef.current;
    if (element) {
      element.addEventListener('scroll', handleScroll);
      return () => element.removeEventListener('scroll', handleScroll);
    }
  }, [handleScroll]);
  
  return {
    virtualItems,
    totalHeight,
    scrollToIndex
  };
}

/**
 * Adaptive Map Clustering
 * 
 * Automatically clusters markers based on zoom level and density.
 */
export interface ClusterOptions {
  maxZoom: number; // Don't cluster beyond this zoom
  radius: number; // Cluster radius in pixels
  minPoints: number; // Minimum points to form cluster
}

export interface Cluster {
  id: string;
  latitude: number;
  longitude: number;
  pointCount: number;
  points: any[];
}

export function useMapClustering<T extends { id: string; latitude: number; longitude: number }>(
  points: T[],
  zoom: number,
  options: ClusterOptions = {
    maxZoom: 16,
    radius: 60,
    minPoints: 2
  }
): Array<Cluster | T> {
  const [clusters, setClusters] = useState<Array<Cluster | T>>([]);
  
  useEffect(() => {
    // Don't cluster at high zoom levels
    if (zoom >= options.maxZoom) {
      setClusters(points);
      return;
    }
    
    // Simple clustering algorithm (would use supercluster in production)
    const clustered: Array<Cluster | T> = [];
    const processed = new Set<string>();
    
    points.forEach((point) => {
      if (processed.has(point.id)) return;
      
      // Find nearby points
      const nearby = points.filter(p => {
        if (processed.has(p.id)) return false;
        const distance = getDistance(
          point.latitude, point.longitude,
          p.latitude, p.longitude
        );
        return distance < options.radius * (20 - zoom); // Scale with zoom
      });
      
      if (nearby.length >= options.minPoints) {
        // Create cluster
        const centerLat = nearby.reduce((sum, p) => sum + p.latitude, 0) / nearby.length;
        const centerLon = nearby.reduce((sum, p) => sum + p.longitude, 0) / nearby.length;
        
        clustered.push({
          id: `cluster-${point.id}`,
          latitude: centerLat,
          longitude: centerLon,
          pointCount: nearby.length,
          points: nearby
        });
        
        nearby.forEach(p => processed.add(p.id));
      } else {
        // Keep as individual point
        clustered.push(point);
        processed.add(point.id);
      }
    });
    
    setClusters(clustered);
  }, [points, zoom, options.maxZoom, options.radius, options.minPoints]);
  
  return clusters;
}

function getDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // Earth radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;
  
  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  
  return R * c;
}

/**
 * Progressive Data Disclosure
 * 
 * Load summary first, then details on demand.
 */
export interface ProgressiveDataState<TSummary, TDetail> {
  summary: TSummary | null;
  details: Map<string, TDetail>;
  loadingDetails: Set<string>;
  
  loadSummary: () => Promise<void>;
  loadDetails: (id: string) => Promise<void>;
  hasDetails: (id: string) => boolean;
}

export function useProgressiveData<TSummary, TDetail>(
  summaryLoader: () => Promise<TSummary>,
  detailLoader: (id: string) => Promise<TDetail>
): ProgressiveDataState<TSummary, TDetail> {
  const [summary, setSummary] = useState<TSummary | null>(null);
  const [details, setDetails] = useState<Map<string, TDetail>>(new Map());
  const [loadingDetails, setLoadingDetails] = useState<Set<string>>(new Set());
  
  const loadSummary = useCallback(async () => {
    const data = await summaryLoader();
    setSummary(data);
  }, [summaryLoader]);
  
  const loadDetails = useCallback(async (id: string) => {
    if (details.has(id) || loadingDetails.has(id)) return;
    
    setLoadingDetails(prev => new Set(prev).add(id));
    
    try {
      const data = await detailLoader(id);
      setDetails(prev => new Map(prev).set(id, data));
    } finally {
      setLoadingDetails(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }, [detailLoader, details, loadingDetails]);
  
  const hasDetails = useCallback((id: string) => {
    return details.has(id);
  }, [details]);
  
  return {
    summary,
    details,
    loadingDetails,
    loadSummary,
    loadDetails,
    hasDetails
  };
}

/**
 * Intelligent Cache
 * 
 * Cache data with TTL and automatic invalidation.
 */
export interface CacheOptions {
  ttl: number; // milliseconds
  maxSize: number; // max entries
}

export class DataCache<T> {
  private cache = new Map<string, { data: T; timestamp: number }>();
  private options: CacheOptions;
  
  constructor(options: CacheOptions = { ttl: 60000, maxSize: 100 }) {
    this.options = options;
  }
  
  set(key: string, data: T): void {
    // Evict oldest if at max size
    if (this.cache.size >= this.options.maxSize) {
      const oldestKey = Array.from(this.cache.entries())
        .sort((a, b) => a[1].timestamp - b[1].timestamp)[0][0];
      this.cache.delete(oldestKey);
    }
    
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }
  
  get(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    
    // Check if expired
    if (Date.now() - entry.timestamp > this.options.ttl) {
      this.cache.delete(key);
      return null;
    }
    
    return entry.data;
  }
  
  invalidate(key: string): void {
    this.cache.delete(key);
  }
  
  invalidateAll(): void {
    this.cache.clear();
  }
  
  has(key: string): boolean {
    return this.get(key) !== null;
  }
}

/**
 * Debounced Search
 * 
 * For search inputs that query large datasets.
 */
export function useDebouncedValue<T>(value: T, delay: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);
  
  return debouncedValue;
}

/**
 * Batch Operations
 * 
 * Batch multiple operations to reduce API calls.
 */
export function useBatchOperation<T, R>(
  operation: (items: T[]) => Promise<R[]>,
  options: {
    maxBatchSize?: number;
    debounceMs?: number;
  } = {}
) {
  const { maxBatchSize = 50, debounceMs = 100 } = options;
  const batchRef = useRef<T[]>([]);
  const timeoutRef = useRef<NodeJS.Timeout>();
  const resolversRef = useRef<Array<(result: R) => void>>([]);
  
  const executeBatch = useCallback(async () => {
    if (batchRef.current.length === 0) return;
    
    const batch = batchRef.current;
    const resolvers = resolversRef.current;
    
    batchRef.current = [];
    resolversRef.current = [];
    
    try {
      const results = await operation(batch);
      results.forEach((result, index) => {
        resolvers[index](result);
      });
    } catch (error) {
      console.error('Batch operation failed:', error);
    }
  }, [operation]);
  
  const add = useCallback((item: T): Promise<R> => {
    return new Promise<R>((resolve) => {
      batchRef.current.push(item);
      resolversRef.current.push(resolve);
      
      // Clear existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      
      // Execute immediately if batch is full
      if (batchRef.current.length >= maxBatchSize) {
        executeBatch();
      } else {
        // Otherwise debounce
        timeoutRef.current = setTimeout(executeBatch, debounceMs);
      }
    });
  }, [executeBatch, maxBatchSize, debounceMs]);
  
  return { add };
}
