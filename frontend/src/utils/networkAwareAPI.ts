/**
 * Network-Aware API Client
 * 
 * Automatic retry logic, timeout adjustments, and fallback handling
 * based on current network state
 * 
 * Features:
 * - Adaptive timeouts (longer in degraded mode)
 * - Exponential backoff for retries
 * - Automatic cache fallback on failure
 * - Request prioritization
 */

import { useNetworkHealthStore } from './networkHealth';
import { useCacheStore } from './intelligentCache';
import { useAdaptiveDataStore } from './adaptiveDataStrategy';

export interface NetworkAwareRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  body?: any;
  headers?: Record<string, string>;
  
  // Retry configuration
  maxRetries?: number;
  retryDelay?: number;
  exponentialBackoff?: boolean;
  
  // Timeout configuration
  timeout?: number;
  adaptiveTimeout?: boolean;
  
  // Cache configuration
  cacheKey?: string;
  cacheCategory?: string;
  useCacheFallback?: boolean;
  cacheFirst?: boolean;
  
  // Priority
  priority?: 'critical' | 'high' | 'medium' | 'low';
}

interface RequestQueueItem {
  url: string;
  options: NetworkAwareRequestOptions;
  resolve: (value: any) => void;
  reject: (error: any) => void;
  retries: number;
  addedAt: number;
}

class NetworkAwareAPIClient {
  private requestQueue: RequestQueueItem[] = [];
  private activeRequests: Set<string> = new Set();
  private maxConcurrentRequests = 6;
  
  /**
   * Get adaptive timeout based on network state
   */
  private getTimeout(baseTimeout: number = 10000): number {
    const networkState = useNetworkHealthStore.getState().currentState;
    const metrics = useNetworkHealthStore.getState().metrics;
    
    if (networkState === 'online') {
      return baseTimeout;
    }
    
    if (networkState === 'degraded') {
      // 3x timeout in degraded mode
      return baseTimeout * 3;
    }
    
    if (networkState === 'offline') {
      // Very short timeout in offline (fail fast)
      return 2000;
    }
    
    return baseTimeout;
  }
  
  /**
   * Get retry configuration based on network state
   */
  private getRetryConfig(options: NetworkAwareRequestOptions) {
    const networkState = useNetworkHealthStore.getState().currentState;
    
    if (networkState === 'offline') {
      return { maxRetries: 0, retryDelay: 0 };
    }
    
    if (networkState === 'degraded') {
      return { 
        maxRetries: options.maxRetries || 2,
        retryDelay: options.retryDelay || 2000 
      };
    }
    
    return { 
      maxRetries: options.maxRetries || 1,
      retryDelay: options.retryDelay || 1000 
    };
  }
  
  /**
   * Make a network-aware request
   */
  async request<T = any>(url: string, options: NetworkAwareRequestOptions = {}): Promise<T> {
    const networkState = useNetworkHealthStore.getState().currentState;
    
    // Check if category should fetch
    if (options.cacheCategory) {
      const shouldFetch = useAdaptiveDataStore.getState().shouldFetchCategory(options.cacheCategory);
      if (!shouldFetch && options.useCacheFallback && options.cacheKey) {
        // Use cache instead of fetching
        const cached = useCacheStore.getState().get<T>(options.cacheKey);
        if (cached) {
          console.log(`[API Client] Using cache for ${url} (category disabled)`);
          return cached.data;
        }
      }
    }
    
    // Cache-first strategy
    if (options.cacheFirst && options.cacheKey) {
      const cached = useCacheStore.getState().get<T>(options.cacheKey);
      if (cached && useCacheStore.getState().isValid(options.cacheKey)) {
        console.log(`[API Client] Cache hit for ${url}`);
        
        // Fetch in background to update cache
        this.backgroundFetch(url, options).catch(() => {});
        
        return cached.data;
      }
    }
    
    // Priority queue in degraded mode
    if (networkState === 'degraded' && options.priority !== 'critical' && this.activeRequests.size >= 2) {
      return this.enqueueRequest<T>(url, options);
    }
    
    return this.executeRequest<T>(url, options);
  }
  
  /**
   * Execute the actual HTTP request
   */
  private async executeRequest<T>(url: string, options: NetworkAwareRequestOptions, retryCount: number = 0): Promise<T> {
    const startTime = Date.now();
    const timeout = options.adaptiveTimeout !== false 
      ? this.getTimeout(options.timeout)
      : options.timeout || 10000;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    
    try {
      this.activeRequests.add(url);
      
      const response = await fetch(url, {
        method: options.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      const latency = Date.now() - startTime;
      
      if (response.ok) {
        // Record success
        useNetworkHealthStore.getState().recordRequestSuccess(latency);
        
        const data = await response.json();
        
        // Cache response
        if (options.cacheKey && options.cacheCategory) {
          useCacheStore.getState().set(options.cacheKey, data, {
            source: 'API',
            category: options.cacheCategory
          });
          
          // Update last fetch time
          useAdaptiveDataStore.getState().updateLastFetch(options.cacheCategory, true);
        }
        
        return data;
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      clearTimeout(timeoutId);
      
      // Record failure
      useNetworkHealthStore.getState().recordRequestFailure();
      
      // Update last fetch time as failure
      if (options.cacheCategory) {
        useAdaptiveDataStore.getState().updateLastFetch(options.cacheCategory, false);
      }
      
      // Retry logic
      const retryConfig = this.getRetryConfig(options);
      
      if (retryCount < retryConfig.maxRetries) {
        const delay = options.exponentialBackoff 
          ? retryConfig.retryDelay * Math.pow(2, retryCount)
          : retryConfig.retryDelay;
        
        console.log(`[API Client] Retry ${retryCount + 1}/${retryConfig.maxRetries} for ${url} after ${delay}ms`);
        
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.executeRequest<T>(url, options, retryCount + 1);
      }
      
      // All retries exhausted, try cache fallback
      if (options.useCacheFallback && options.cacheKey) {
        const cached = useCacheStore.getState().get<T>(options.cacheKey);
        if (cached) {
          console.log(`[API Client] Using cache fallback for ${url}`);
          return cached.data;
        }
      }
      
      throw error;
    } finally {
      this.activeRequests.delete(url);
      this.processQueue();
    }
  }
  
  /**
   * Enqueue request for later processing
   */
  private enqueueRequest<T>(url: string, options: NetworkAwareRequestOptions): Promise<T> {
    return new Promise((resolve, reject) => {
      this.requestQueue.push({
        url,
        options,
        resolve,
        reject,
        retries: 0,
        addedAt: Date.now()
      });
      
      // Sort by priority
      this.requestQueue.sort((a, b) => {
        const priorityOrder = { critical: 1, high: 2, medium: 3, low: 4 };
        const aPriority = priorityOrder[a.options.priority || 'medium'];
        const bPriority = priorityOrder[b.options.priority || 'medium'];
        return aPriority - bPriority;
      });
      
      this.processQueue();
    });
  }
  
  /**
   * Process queued requests
   */
  private processQueue() {
    while (this.requestQueue.length > 0 && this.activeRequests.size < this.maxConcurrentRequests) {
      const item = this.requestQueue.shift();
      if (!item) break;
      
      this.executeRequest(item.url, item.options, item.retries)
        .then(item.resolve)
        .catch(item.reject);
    }
  }
  
  /**
   * Background fetch (fire and forget)
   */
  private async backgroundFetch(url: string, options: NetworkAwareRequestOptions) {
    try {
      await this.executeRequest(url, options);
    } catch (error) {
      // Ignore errors in background fetch
      console.debug(`[API Client] Background fetch failed for ${url}`, error);
    }
  }
  
  /**
   * Convenience methods
   */
  async get<T = any>(url: string, options: Omit<NetworkAwareRequestOptions, 'method'> = {}): Promise<T> {
    return this.request<T>(url, { ...options, method: 'GET' });
  }
  
  async post<T = any>(url: string, body: any, options: Omit<NetworkAwareRequestOptions, 'method' | 'body'> = {}): Promise<T> {
    return this.request<T>(url, { ...options, method: 'POST', body });
  }
  
  async put<T = any>(url: string, body: any, options: Omit<NetworkAwareRequestOptions, 'method' | 'body'> = {}): Promise<T> {
    return this.request<T>(url, { ...options, method: 'PUT', body });
  }
  
  async delete<T = any>(url: string, options: Omit<NetworkAwareRequestOptions, 'method'> = {}): Promise<T> {
    return this.request<T>(url, { ...options, method: 'DELETE' });
  }
}

export const apiClient = new NetworkAwareAPIClient();
export default apiClient;
