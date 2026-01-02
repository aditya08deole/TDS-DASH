import { useMemo } from 'react';
import { useAuthStore } from '../store/useAuthStore';

export type Permission = 
  | 'view_dashboard'
  | 'view_alerts'
  | 'view_history'
  | 'configure_settings'
  | 'manage_recipients'
  | 'manage_devices'
  | 'manage_users'
  | 'modify_thresholds'
  | 'export_data';

interface RolePermissions {
  [key: string]: Permission[];
}

const ROLE_PERMISSIONS: RolePermissions = {
  admin: [
    'view_dashboard',
    'view_alerts',
    'view_history',
    'configure_settings',
    'manage_recipients',
    'manage_devices',
    'manage_users',
    'modify_thresholds',
    'export_data'
  ],
  viewer: [
    'view_dashboard',
    'view_alerts',
    'view_history'
  ]
};

export const usePermissions = () => {
  const { user } = useAuthStore();

  const permissions = useMemo(() => {
    if (!user) return [];
    return ROLE_PERMISSIONS[user.role] || [];
  }, [user]);

  const hasPermission = (permission: Permission): boolean => {
    return permissions.includes(permission);
  };

  const hasAnyPermission = (requiredPermissions: Permission[]): boolean => {
    return requiredPermissions.some(permission => permissions.includes(permission));
  };

  const hasAllPermissions = (requiredPermissions: Permission[]): boolean => {
    return requiredPermissions.every(permission => permissions.includes(permission));
  };

  const isAdmin = user?.role === 'admin';
  const isViewer = user?.role === 'viewer';

  return {
    permissions,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isAdmin,
    isViewer,
    role: user?.role || null,
    user
  };
};
