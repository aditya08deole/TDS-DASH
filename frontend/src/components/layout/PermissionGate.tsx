import React from 'react';
import { usePermissions, Permission } from '../../hooks/usePermissions';

interface PermissionGateProps {
  children: React.ReactNode;
  requiredPermissions: Permission[];
  requireAll?: boolean;
  fallback?: React.ReactNode;
}

/**
 * Component-level permission gate
 * Hides children if user doesn't have required permissions
 */
export const PermissionGate: React.FC<PermissionGateProps> = ({
  children,
  requiredPermissions,
  requireAll = false,
  fallback = null
}) => {
  const { hasAnyPermission, hasAllPermissions } = usePermissions();

  const hasAccess = requireAll
    ? hasAllPermissions(requiredPermissions)
    : hasAnyPermission(requiredPermissions);

  if (!hasAccess) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
};
