/**
 * Multi-Tenant Context and Isolation
 * 
 * Provides tenant-aware data access and UI context.
 * Designed for future multi-tenant deployments while supporting single-tenant today.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Organization } from '../types/domain';

/**
 * Tenant Context
 */
export interface TenantContext {
  // Current tenant
  tenantId: string;
  organizationId: string;
  organization: Organization | null;
  
  // User's accessible tenants (for switching)
  accessibleTenants: TenantInfo[];
  
  // Feature flags per tenant
  enabledFeatures: string[];
  
  // Branding
  branding: OrganizationBranding | null;
  
  // Subscription limits
  limits: SubscriptionLimits;
}

export interface TenantInfo {
  tenantId: string;
  organizationId: string;
  organizationName: string;
  role: string;
}

export interface OrganizationBranding {
  logoUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  faviconUrl?: string;
  customCSS?: string;
}

export interface SubscriptionLimits {
  maxDevices: number;
  maxLocations: number;
  maxUsers: number;
  dataRetentionDays: number;
  maxConcurrentAlerts: number;
  
  // Current usage
  currentDevices: number;
  currentLocations: number;
  currentUsers: number;
  currentAlerts: number;
}

/**
 * Tenant Store
 */
interface TenantStore {
  context: TenantContext | null;
  
  // Actions
  setTenantContext: (context: TenantContext) => void;
  switchTenant: (tenantId: string, organizationId: string) => Promise<void>;
  updateBranding: (branding: OrganizationBranding) => void;
  updateLimits: (limits: Partial<SubscriptionLimits>) => void;
  
  // Helpers
  hasFeature: (feature: string) => boolean;
  isWithinLimit: (resource: 'devices' | 'locations' | 'users' | 'alerts') => boolean;
  getRemainingQuota: (resource: 'devices' | 'locations' | 'users' | 'alerts') => number;
}

export const useTenantStore = create<TenantStore>()(
  persist(
    (set, get) => ({
      context: null,
      
      setTenantContext: (context) => {
        set({ context });
        
        // Apply branding if present
        if (context.branding) {
          applyBranding(context.branding);
        }
      },
      
      switchTenant: async (tenantId, organizationId) => {
        // Would call API to switch tenant and reload context
        console.log(`Switching to tenant: ${tenantId}, org: ${organizationId}`);
        
        // Reload all data for new tenant
        // Clear stores that are tenant-specific
        // Refresh UI
      },
      
      updateBranding: (branding) => {
        const context = get().context;
        if (context) {
          set({
            context: {
              ...context,
              branding
            }
          });
          applyBranding(branding);
        }
      },
      
      updateLimits: (limits) => {
        const context = get().context;
        if (context) {
          set({
            context: {
              ...context,
              limits: {
                ...context.limits,
                ...limits
              }
            }
          });
        }
      },
      
      hasFeature: (feature) => {
        const context = get().context;
        return context?.enabledFeatures.includes(feature) ?? false;
      },
      
      isWithinLimit: (resource) => {
        const context = get().context;
        if (!context) return false;
        
        const { limits } = context;
        switch (resource) {
          case 'devices':
            return limits.currentDevices < limits.maxDevices;
          case 'locations':
            return limits.currentLocations < limits.maxLocations;
          case 'users':
            return limits.currentUsers < limits.maxUsers;
          case 'alerts':
            return limits.currentAlerts < limits.maxConcurrentAlerts;
          default:
            return false;
        }
      },
      
      getRemainingQuota: (resource) => {
        const context = get().context;
        if (!context) return 0;
        
        const { limits } = context;
        switch (resource) {
          case 'devices':
            return limits.maxDevices - limits.currentDevices;
          case 'locations':
            return limits.maxLocations - limits.currentLocations;
          case 'users':
            return limits.maxUsers - limits.currentUsers;
          case 'alerts':
            return limits.maxConcurrentAlerts - limits.currentAlerts;
          default:
            return 0;
        }
      }
    }),
    {
      name: 'tenant-context',
      version: 1,
      partialize: (state) => ({
        context: state.context
      })
    }
  )
);

/**
 * Apply branding to document
 */
function applyBranding(branding: OrganizationBranding) {
  // Apply CSS custom properties
  document.documentElement.style.setProperty('--color-primary', branding.primaryColor);
  document.documentElement.style.setProperty('--color-secondary', branding.secondaryColor);
  document.documentElement.style.setProperty('--color-accent', branding.accentColor);
  
  // Apply favicon
  if (branding.faviconUrl) {
    let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = branding.faviconUrl;
  }
  
  // Apply custom CSS
  if (branding.customCSS) {
    let style = document.getElementById('tenant-custom-css') as HTMLStyleElement;
    if (!style) {
      style = document.createElement('style');
      style.id = 'tenant-custom-css';
      document.head.appendChild(style);
    }
    style.textContent = branding.customCSS;
  }
}

/**
 * Tenant-aware data filter
 * 
 * Automatically filters data by current tenant context.
 * Use in API calls to ensure data isolation.
 */
export function useTenantFilter() {
  const tenantId = useTenantStore(state => state.context?.tenantId);
  const organizationId = useTenantStore(state => state.context?.organizationId);
  
  return {
    tenantId,
    organizationId,
    
    /**
     * Add tenant filters to query parameters
     */
    addTenantFilters: <T extends Record<string, any>>(params: T): T & { tenantId: string; organizationId: string } => {
      return {
        ...params,
        tenantId: tenantId!,
        organizationId: organizationId!
      };
    },
    
    /**
     * Verify entity belongs to current tenant
     */
    verifyTenantOwnership: (entity: { tenantId: string; organizationId: string }): boolean => {
      return entity.tenantId === tenantId && entity.organizationId === organizationId;
    }
  };
}

/**
 * Feature flag hook
 */
export function useFeatureFlag(feature: string): boolean {
  return useTenantStore(state => state.hasFeature(feature));
}

/**
 * Subscription limit hook
 */
export function useSubscriptionLimit(resource: 'devices' | 'locations' | 'users' | 'alerts') {
  const context = useTenantStore(state => state.context);
  const isWithinLimit = useTenantStore(state => state.isWithinLimit(resource));
  const remaining = useTenantStore(state => state.getRemainingQuota(resource));
  
  if (!context) {
    return {
      max: 0,
      current: 0,
      remaining: 0,
      isWithinLimit: false,
      percentage: 0
    };
  }
  
  const { limits } = context;
  const max = limits[`max${resource.charAt(0).toUpperCase() + resource.slice(1)}` as keyof SubscriptionLimits] as number;
  const current = limits[`current${resource.charAt(0).toUpperCase() + resource.slice(1)}` as keyof SubscriptionLimits] as number;
  
  return {
    max,
    current,
    remaining,
    isWithinLimit,
    percentage: (current / max) * 100
  };
}

/**
 * Tenant switcher component helper
 */
export function useTenantSwitcher() {
  const { context, switchTenant } = useTenantStore();
  
  return {
    currentTenant: context ? {
      tenantId: context.tenantId,
      organizationId: context.organizationId,
      name: context.organization?.name || 'Unknown'
    } : null,
    
    availableTenants: context?.accessibleTenants || [],
    
    switchTo: async (tenantId: string, organizationId: string) => {
      await switchTenant(tenantId, organizationId);
      // Reload page to refresh all data
      window.location.reload();
    }
  };
}
