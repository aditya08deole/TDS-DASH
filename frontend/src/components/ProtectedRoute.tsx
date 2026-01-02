import React from 'react';
import { Navigate } from 'react-router-dom';
import { usePermissions, Permission } from '../hooks/usePermissions';
import { useAuthStore } from '../store/useAuthStore';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPermissions?: Permission[];
  requireAll?: boolean;
  redirectTo?: string;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredPermissions = [],
  requireAll = false,
  redirectTo = '/login'
}) => {
  const { user } = useAuthStore();
  const { hasAnyPermission, hasAllPermissions } = usePermissions();

  // Not authenticated
  if (!user) {
    return <Navigate to={redirectTo} replace />;
  }

  // No specific permissions required
  if (requiredPermissions.length === 0) {
    return <>{children}</>;
  }

  // Check permissions
  const hasAccess = requireAll
    ? hasAllPermissions(requiredPermissions)
    : hasAnyPermission(requiredPermissions);

  if (!hasAccess) {
    // Log unauthorized access attempt
    console.warn('[Access Denied]', {
      user: user.username,
      role: user.role,
      requiredPermissions,
      timestamp: new Date().toISOString()
    });
    
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};
