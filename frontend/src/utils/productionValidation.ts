/**
 * Production Validation & Startup Checks
 * 
 * Validates system configuration and readiness at application startup.
 * Catches configuration errors before they reach production users.
 * 
 * Checks:
 * - Environment variables
 * - RBAC configuration
 * - Motion system registration
 * - Token consistency
 * - API connectivity
 * - Accessibility features
 */

import { validateRoleConfiguration } from './rbacAdapter';
import { getMotionStatistics } from '../services/motion/globalMotionCoordinator';

export interface ValidationResult {
  category: string;
  status: 'pass' | 'warning' | 'fail';
  message: string;
  details?: any;
}

export interface SystemValidation {
  valid: boolean;
  results: ValidationResult[];
  errors: string[];
  warnings: string[];
}

/**
 * Validate environment configuration
 */
function validateEnvironment(): ValidationResult {
  const required = [
    'VITE_API_URL',
    'VITE_MAP_PROVIDER'
  ];
  
  const missing: string[] = [];
  const present: string[] = [];
  
  required.forEach((key) => {
    if (!import.meta.env[key]) {
      missing.push(key);
    } else {
      present.push(key);
    }
  });
  
  if (missing.length > 0) {
    return {
      category: 'Environment',
      status: 'fail',
      message: `Missing required environment variables: ${missing.join(', ')}`,
      details: { missing, present }
    };
  }
  
  return {
    category: 'Environment',
    status: 'pass',
    message: 'All required environment variables present',
    details: { variables: present }
  };
}

/**
 * Validate RBAC configuration
 */
function validateRBAC(): ValidationResult {
  try {
    const validation = validateRoleConfiguration();
    
    if (!validation.valid) {
      return {
        category: 'RBAC',
        status: 'fail',
        message: 'Role configuration errors detected',
        details: { errors: validation.errors }
      };
    }
    
    return {
      category: 'RBAC',
      status: 'pass',
      message: 'Role configuration valid',
      details: validation
    };
  } catch (error) {
    return {
      category: 'RBAC',
      status: 'fail',
      message: 'RBAC validation failed',
      details: { error: String(error) }
    };
  }
}

/**
 * Validate motion system
 */
function validateMotionSystem(): ValidationResult {
  try {
    const stats = getMotionStatistics();
    
    // Check if anime.js is loaded
    if (typeof window !== 'undefined' && !(window as any).anime) {
      return {
        category: 'Motion System',
        status: 'warning',
        message: 'Anime.js not detected (will be loaded on demand)',
        details: stats
      };
    }
    
    return {
      category: 'Motion System',
      status: 'pass',
      message: 'Motion coordinator initialized',
      details: stats
    };
  } catch (error) {
    return {
      category: 'Motion System',
      status: 'fail',
      message: 'Motion system validation failed',
      details: { error: String(error) }
    };
  }
}

/**
 * Validate design tokens
 */
function validateDesignTokens(): ValidationResult {
  try {
    // Check if CSS custom properties are defined
    const root = document.documentElement;
    const style = getComputedStyle(root);
    
    const criticalTokens = [
      '--severity-critical',
      '--severity-major',
      '--severity-minor',
      '--brand-primary',
      '--text-primary',
      '--bg-primary'
    ];
    
    const missing: string[] = [];
    
    criticalTokens.forEach((token) => {
      const value = style.getPropertyValue(token);
      if (!value || value.trim() === '') {
        missing.push(token);
      }
    });
    
    if (missing.length > 0) {
      return {
        category: 'Design Tokens',
        status: 'warning',
        message: `Some design tokens not found: ${missing.join(', ')}`,
        details: { missing }
      };
    }
    
    return {
      category: 'Design Tokens',
      status: 'pass',
      message: 'Design tokens loaded',
      details: { tokens: criticalTokens }
    };
  } catch (error) {
    return {
      category: 'Design Tokens',
      status: 'warning',
      message: 'Could not validate design tokens (SSR context?)',
      details: { error: String(error) }
    };
  }
}

/**
 * Validate accessibility features
 */
function validateAccessibility(): ValidationResult {
  try {
    const warnings: string[] = [];
    
    // Check reduced motion support
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!prefersReducedMotion) {
      warnings.push('Reduced motion media query not supported');
    }
    
    // Check color scheme support
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');
    if (!prefersDark) {
      warnings.push('Color scheme media query not supported');
    }
    
    // Check high contrast support
    const prefersHighContrast = window.matchMedia('(prefers-contrast: high)');
    if (!prefersHighContrast) {
      warnings.push('High contrast media query not supported (older browser)');
    }
    
    if (warnings.length > 0) {
      return {
        category: 'Accessibility',
        status: 'warning',
        message: 'Some accessibility features not supported by browser',
        details: { warnings }
      };
    }
    
    return {
      category: 'Accessibility',
      status: 'pass',
      message: 'Accessibility features supported',
      details: {
        reducedMotion: prefersReducedMotion.matches,
        darkMode: prefersDark.matches,
        highContrast: prefersHighContrast.matches
      }
    };
  } catch (error) {
    return {
      category: 'Accessibility',
      status: 'warning',
      message: 'Accessibility validation skipped (SSR context?)',
      details: { error: String(error) }
    };
  }
}

/**
 * Validate API connectivity
 */
async function validateAPIConnectivity(): Promise<ValidationResult> {
  try {
    const apiURL = import.meta.env.VITE_API_URL;
    
    if (!apiURL) {
      return {
        category: 'API Connectivity',
        status: 'fail',
        message: 'API URL not configured',
        details: {}
      };
    }
    
    // Try to ping health endpoint (with timeout)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    
    try {
      const response = await fetch(`${apiURL}/health`, {
        signal: controller.signal,
        method: 'GET',
        headers: {
          'Accept': 'application/json'
        }
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        return {
          category: 'API Connectivity',
          status: 'pass',
          message: 'API health check successful',
          details: { url: apiURL, status: response.status }
        };
      } else {
        return {
          category: 'API Connectivity',
          status: 'warning',
          message: `API responded with status ${response.status}`,
          details: { url: apiURL, status: response.status }
        };
      }
    } catch (fetchError) {
      clearTimeout(timeoutId);
      
      if (fetchError instanceof Error && fetchError.name === 'AbortError') {
        return {
          category: 'API Connectivity',
          status: 'warning',
          message: 'API health check timed out (slow connection?)',
          details: { url: apiURL }
        };
      }
      
      throw fetchError;
    }
  } catch (error) {
    return {
      category: 'API Connectivity',
      status: 'warning',
      message: 'Could not reach API (will retry)',
      details: { error: String(error) }
    };
  }
}

/**
 * Validate browser compatibility
 */
function validateBrowserCompatibility(): ValidationResult {
  const warnings: string[] = [];
  
  // Check for critical features
  if (!window.fetch) {
    warnings.push('Fetch API not available');
  }
  
  if (!window.localStorage) {
    warnings.push('LocalStorage not available');
  }
  
  if (!window.requestAnimationFrame) {
    warnings.push('RequestAnimationFrame not available');
  }
  
  if (!window.IntersectionObserver) {
    warnings.push('IntersectionObserver not available (performance optimization disabled)');
  }
  
  if (!window.ResizeObserver) {
    warnings.push('ResizeObserver not available (layout optimization disabled)');
  }
  
  if (warnings.length > 0) {
    return {
      category: 'Browser Compatibility',
      status: 'warning',
      message: 'Some features not supported (older browser?)',
      details: { warnings, userAgent: navigator.userAgent }
    };
  }
  
  return {
    category: 'Browser Compatibility',
    status: 'pass',
    message: 'All required features supported',
    details: { userAgent: navigator.userAgent }
  };
}

/**
 * Run all validation checks
 */
export async function runProductionValidation(): Promise<SystemValidation> {
  console.log('[ProductionValidation] Starting system validation...');
  
  const results: ValidationResult[] = [];
  
  // Synchronous checks
  results.push(validateEnvironment());
  results.push(validateRBAC());
  results.push(validateMotionSystem());
  results.push(validateDesignTokens());
  results.push(validateAccessibility());
  results.push(validateBrowserCompatibility());
  
  // Asynchronous checks
  results.push(await validateAPIConnectivity());
  
  // Aggregate results
  const errors = results.filter((r) => r.status === 'fail').map((r) => r.message);
  const warnings = results.filter((r) => r.status === 'warning').map((r) => r.message);
  const valid = errors.length === 0;
  
  // Log results
  console.group('[ProductionValidation] Results');
  results.forEach((result) => {
    const emoji = {
      pass: '✅',
      warning: '⚠️',
      fail: '❌'
    }[result.status];
    
    console.log(`${emoji} ${result.category}: ${result.message}`);
  });
  console.groupEnd();
  
  if (!valid) {
    console.error('[ProductionValidation] System validation FAILED:', errors);
  } else if (warnings.length > 0) {
    console.warn('[ProductionValidation] System validation passed with warnings:', warnings);
  } else {
    console.log('[ProductionValidation] System validation PASSED');
  }
  
  return {
    valid,
    results,
    errors,
    warnings
  };
}

/**
 * Display validation results in development
 */
export function displayValidationResults(validation: SystemValidation) {
  if (import.meta.env.DEV) {
    // Create floating validation panel
    const panel = document.createElement('div');
    panel.id = 'validation-panel';
    panel.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      max-width: 400px;
      background: white;
      border: 2px solid ${validation.valid ? '#4caf50' : '#f44336'};
      border-radius: 8px;
      padding: 16px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      z-index: 10000;
      font-family: system-ui;
      font-size: 14px;
    `;
    
    const title = document.createElement('div');
    title.style.cssText = 'font-weight: bold; margin-bottom: 12px;';
    title.textContent = validation.valid 
      ? '✅ System Validation Passed' 
      : '❌ System Validation Failed';
    panel.appendChild(title);
    
    validation.results.forEach((result) => {
      const item = document.createElement('div');
      item.style.cssText = 'margin: 8px 0; padding: 8px; background: #f5f5f5; border-radius: 4px;';
      
      const emoji = { pass: '✅', warning: '⚠️', fail: '❌' }[result.status];
      item.innerHTML = `<strong>${emoji} ${result.category}</strong><br/><small>${result.message}</small>`;
      panel.appendChild(item);
    });
    
    const close = document.createElement('button');
    close.textContent = 'Close';
    close.style.cssText = 'margin-top: 12px; padding: 8px 16px; background: #666; color: white; border: none; border-radius: 4px; cursor: pointer;';
    close.onclick = () => panel.remove();
    panel.appendChild(close);
    
    document.body.appendChild(panel);
    
    // Auto-close after 10 seconds if valid
    if (validation.valid) {
      setTimeout(() => panel.remove(), 10000);
    }
  }
}

/**
 * Initialize production validation
 * Call once at app startup
 */
export async function initializeProductionValidation(): Promise<void> {
  const validation = await runProductionValidation();
  
  // Display in development
  if (import.meta.env.DEV) {
    displayValidationResults(validation);
  }
  
  // Block app if critical errors in production
  if (!validation.valid && import.meta.env.PROD) {
    console.error('[ProductionValidation] CRITICAL: Application blocked due to validation errors');
    
    // Show error screen
    document.body.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: center; height: 100vh; background: #f44336; color: white; font-family: system-ui; text-align: center; padding: 20px;">
        <div>
          <h1 style="font-size: 48px; margin-bottom: 16px;">❌</h1>
          <h2 style="margin-bottom: 16px;">System Configuration Error</h2>
          <p style="margin-bottom: 24px;">The application failed production validation checks.</p>
          <ul style="text-align: left; max-width: 400px; margin: 0 auto;">
            ${validation.errors.map((err) => `<li style="margin: 8px 0;">${err}</li>`).join('')}
          </ul>
          <p style="margin-top: 24px;"><small>Contact system administrator</small></p>
        </div>
      </div>
    `;
    
    throw new Error('Production validation failed');
  }
}
