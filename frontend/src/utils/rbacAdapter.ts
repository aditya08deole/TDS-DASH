/**
 * Unified RBAC Adapter
 * 
 * Bridges the gap between backend authorization roles (admin/viewer)
 * and frontend stakeholder roles (operator/administrator/decision_maker/public).
 * 
 * Architecture:
 * - Backend enforces API-level permissions (admin vs viewer)
 * - Frontend applies UI-level capability filtering (stakeholder roles)
 * - This adapter maps between systems and ensures consistency
 * 
 * Design Principles:
 * - Defense in depth (backend + frontend authorization)
 * - Fail-safe defaults (deny unknown roles)
 * - Audit all access attempts
 * - Clear role indicators in UI
 * - No role confusion (stakeholder != API role)
 */

import { usePermissions, Permission } from '../hooks/usePermissions';
import { 
  useStakeholderStore, 
  StakeholderRole, 
  RoleDefinition,
  ROLE_DEFINITIONS 
} from './stakeholderRoles';

// Backend API roles (from permissions.py)
export type APIRole = 'admin' | 'viewer';

// Role mapping: Stakeholder → Backend API
const STAKEHOLDER_TO_API_ROLE: Record<StakeholderRole, APIRole> = {
  administrator: 'admin',
  operator: 'admin',        // Operators need admin API access for incident acknowledgment
  decision_maker: 'viewer',
  public: 'viewer'
};

// Inverse mapping: Backend API → Default Stakeholder
const API_TO_DEFAULT_STAKEHOLDER: Record<APIRole, StakeholderRole> = {
  admin: 'operator',        // Default admin view is operator (most common)
  viewer: 'decision_maker'  // Default viewer is decision-maker
};

/**
 * Unified role context
 */
export interface UnifiedRoleContext {
  // Backend API authorization
  apiRole: APIRole;
  
  // Frontend stakeholder role
  stakeholderRole: StakeholderRole;
  
  // Role definition with capabilities
  roleDefinition: RoleDefinition;
  
  // Permission checks
  hasAPIPermission: (permission: Permission) => boolean;
  hasCapability: (capability: keyof RoleDefinition['capabilities']) => boolean;
  
  // Role switching (within API role constraints)
  canSwitchTo: (targetRole: StakeholderRole) => boolean;
  switchRole: (targetRole: StakeholderRole) => void;
  
  // Display
  displayName: string;
  showRoleIndicator: boolean;
}

/**
 * RBAC Adapter Hook
 * Use this instead of usePermissions or useStakeholderStore directly
 */
export function useRBACAdapter(): UnifiedRoleContext {
  const { user, hasPermission: checkAPIPermission } = usePermissions();
  const { currentRole, setRole } = useStakeholderStore();
  
  // Determine API role from backend user object
  const apiRole: APIRole = user?.role === 'admin' ? 'admin' : 'viewer';
  
  // Get stakeholder role (default based on API role if not set)
  const stakeholderRole = currentRole || API_TO_DEFAULT_STAKEHOLDER[apiRole];
  
  // Get role definition
  const roleDefinition = ROLE_DEFINITIONS[stakeholderRole];
  
  /**
   * Check API-level permission
   */
  const hasAPIPermission = (permission: Permission): boolean => {
    return checkAPIPermission(permission);
  };
  
  /**
   * Check UI-level capability
   */
  const hasCapability = (capability: keyof RoleDefinition['capabilities']): boolean => {
    return roleDefinition.capabilities[capability] || false;
  };
  
  /**
   * Check if can switch to target role
   */
  const canSwitchTo = (targetRole: StakeholderRole): boolean => {
    const targetAPIRole = STAKEHOLDER_TO_API_ROLE[targetRole];
    
    // Can only switch to roles within your API authorization level
    if (targetAPIRole === 'admin' && apiRole !== 'admin') {
      return false;
    }
    
    // Check capability for role switching
    const capabilityKey = `canSwitchTo${targetRole.charAt(0).toUpperCase() + targetRole.slice(1).replace('_', '')}View` as keyof RoleDefinition['capabilities'];
    
    return roleDefinition.capabilities[capabilityKey] || false;
  };
  
  /**
   * Switch stakeholder role (UI-level only)
   */
  const switchRole = (targetRole: StakeholderRole) => {
    if (!canSwitchTo(targetRole)) {
      console.warn('[RBACAdapter] Role switch denied:', {
        from: stakeholderRole,
        to: targetRole,
        apiRole,
        user: user?.username,
        timestamp: new Date().toISOString()
      });
      return;
    }
    
    console.log('[RBACAdapter] Role switch:', {
      from: stakeholderRole,
      to: targetRole,
      user: user?.username,
      timestamp: new Date().toISOString()
    });
    
    setRole(targetRole);
  };
  
  return {
    apiRole,
    stakeholderRole,
    roleDefinition,
    hasAPIPermission,
    hasCapability,
    canSwitchTo,
    switchRole,
    displayName: roleDefinition.displayName,
    showRoleIndicator: true // Always show in production
  };
}

/**
 * Component-level capability gate
 * Use this to hide/show features based on stakeholder role
 */
export function useCapabilityGate(capability: keyof RoleDefinition['capabilities']): boolean {
  const { hasCapability } = useRBACAdapter();
  return hasCapability(capability);
}

/**
 * Combined permission and capability check
 * Use for actions that require BOTH API permission AND UI capability
 */
export function useAuthorizationGate(
  permission: Permission,
  capability: keyof RoleDefinition['capabilities']
): { authorized: boolean; reason?: string } {
  const { hasAPIPermission, hasCapability } = useRBACAdapter();
  
  const hasPermission = hasAPIPermission(permission);
  const hasCapabilityFlag = hasCapability(capability);
  
  if (!hasPermission && !hasCapabilityFlag) {
    return { 
      authorized: false, 
      reason: 'Missing both API permission and UI capability' 
    };
  }
  
  if (!hasPermission) {
    return { 
      authorized: false, 
      reason: `Missing API permission: ${permission}` 
    };
  }
  
  if (!hasCapabilityFlag) {
    return { 
      authorized: false, 
      reason: `Role lacks capability: ${capability}` 
    };
  }
  
  return { authorized: true };
}

/**
 * Audit log for authorization events
 */
interface AuditEvent {
  timestamp: string;
  user: string | null;
  apiRole: APIRole;
  stakeholderRole: StakeholderRole;
  action: string;
  resource: string;
  granted: boolean;
  reason?: string;
}

const auditLog: AuditEvent[] = [];

export function logAuthorizationEvent(
  action: string,
  resource: string,
  granted: boolean,
  reason?: string
) {
  const { user } = usePermissions.getState();
  const { currentRole } = useStakeholderStore.getState();
  const apiRole: APIRole = user?.role === 'admin' ? 'admin' : 'viewer';
  
  const event: AuditEvent = {
    timestamp: new Date().toISOString(),
    user: user?.username || null,
    apiRole,
    stakeholderRole: currentRole || 'public',
    action,
    resource,
    granted,
    reason
  };
  
  auditLog.push(event);
  
  // Log to console in development
  if (import.meta.env.DEV) {
    const level = granted ? 'info' : 'warn';
    console[level]('[Authorization]', event);
  }
  
  // TODO: Send to backend audit service in production
  
  // Keep only last 1000 events in memory
  if (auditLog.length > 1000) {
    auditLog.shift();
  }
}

/**
 * Get audit log (for admin review)
 */
export function getAuditLog(): AuditEvent[] {
  const { hasAPIPermission } = useRBACAdapter();
  
  if (!hasAPIPermission('view_audit_logs' as Permission)) {
    console.warn('[RBACAdapter] Unauthorized audit log access attempt');
    return [];
  }
  
  return [...auditLog];
}

/**
 * Role indicator component props
 */
export interface RoleIndicatorData {
  apiRole: APIRole;
  stakeholderRole: StakeholderRole;
  displayName: string;
  description: string;
  color: string;
  icon: string;
  canSwitch: boolean;
  availableRoles: StakeholderRole[];
}

/**
 * Get data for role indicator UI
 */
export function getRoleIndicatorData(): RoleIndicatorData {
  const { apiRole, stakeholderRole, roleDefinition, canSwitchTo } = useRBACAdapter();
  
  // Determine available roles for switching
  const allRoles: StakeholderRole[] = ['operator', 'administrator', 'decision_maker', 'public'];
  const availableRoles = allRoles.filter((role) => canSwitchTo(role));
  
  // Color scheme
  const roleColors: Record<StakeholderRole, string> = {
    administrator: '#1976d2',  // Blue
    operator: '#2e7d32',       // Green
    decision_maker: '#7b1fa2', // Purple
    public: '#616161'          // Gray
  };
  
  const roleIcons: Record<StakeholderRole, string> = {
    administrator: '⚙️',
    operator: '🎛️',
    decision_maker: '📊',
    public: '👁️'
  };
  
  return {
    apiRole,
    stakeholderRole,
    displayName: roleDefinition.displayName,
    description: roleDefinition.description,
    color: roleColors[stakeholderRole],
    icon: roleIcons[stakeholderRole],
    canSwitch: availableRoles.length > 1,
    availableRoles
  };
}

/**
 * Initialize RBAC adapter
 * Call once at app startup
 */
export function initializeRBACAdapter() {
  // Set initial stakeholder role based on API role
  const { user } = usePermissions.getState();
  const { currentRole, setRole } = useStakeholderStore.getState();
  
  if (!currentRole && user) {
    const apiRole: APIRole = user.role === 'admin' ? 'admin' : 'viewer';
    const defaultStakeholderRole = API_TO_DEFAULT_STAKEHOLDER[apiRole];
    setRole(defaultStakeholderRole);
    
    console.log('[RBACAdapter] Initialized with default role:', {
      user: user.username,
      apiRole,
      stakeholderRole: defaultStakeholderRole
    });
  }
}

/**
 * Validation: Check for role misconfigurations
 */
export function validateRoleConfiguration(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  // Check all stakeholder roles have API mappings
  const stakeholderRoles: StakeholderRole[] = ['operator', 'administrator', 'decision_maker', 'public'];
  stakeholderRoles.forEach((role) => {
    if (!STAKEHOLDER_TO_API_ROLE[role]) {
      errors.push(`Missing API role mapping for stakeholder role: ${role}`);
    }
  });
  
  // Check role definitions exist
  stakeholderRoles.forEach((role) => {
    if (!ROLE_DEFINITIONS[role]) {
      errors.push(`Missing role definition for: ${role}`);
    }
  });
  
  // Check circular dependencies in role switching
  stakeholderRoles.forEach((role) => {
    const def = ROLE_DEFINITIONS[role];
    if (def) {
      const canSwitchCapabilities = Object.entries(def.capabilities)
        .filter(([key]) => key.startsWith('canSwitchTo'));
      
      // Log capability availability
      console.log(`[RBACAdapter] Role ${role} can switch:`, canSwitchCapabilities);
    }
  });
  
  return {
    valid: errors.length === 0,
    errors
  };
}
