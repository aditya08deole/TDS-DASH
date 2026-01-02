/**
 * Integration Initializers
 * 
 * Central initialization for all major systems.
 * Call once at application startup.
 */

import { initializeMotionCoordinator } from './motion/globalMotionCoordinator';
import { initializeRBACAdapter } from '../utils/rbacAdapter';
import { initializeModeController } from '../hooks/useModeController';
import { initializeProductionValidation } from '../utils/productionValidation';

/**
 * Initialize all platform systems
 * Call from main.tsx or App.tsx
 */
export async function initializePlatform() {
  console.log('[Platform] Starting initialization...');
  
  try {
    // 1. Run production validation first
    console.log('[Platform] Running production validation...');
    await initializeProductionValidation();
    
    // 2. Initialize RBAC adapter
    console.log('[Platform] Initializing RBAC...');
    initializeRBACAdapter();
    
    // 3. Initialize motion coordinator
    console.log('[Platform] Initializing motion system...');
    initializeMotionCoordinator();
    
    // 4. Initialize mode controller
    console.log('[Platform] Initializing mode controller...');
    initializeModeController();
    
    console.log('[Platform] ✅ Initialization complete');
    
    return { success: true };
  } catch (error) {
    console.error('[Platform] ❌ Initialization failed:', error);
    return { success: false, error };
  }
}

// Re-export individual initializers for selective use
export {
  initializeMotionCoordinator,
  initializeRBACAdapter,
  initializeModeController,
  initializeProductionValidation
};
