import React from 'react';
import { Shield, Eye } from 'lucide-react';
import { usePermissions } from '../../hooks/usePermissions';

export const RoleIndicator: React.FC = () => {
  const { isAdmin, user } = usePermissions();

  if (!user) return null;

  return (
    <div 
      className="flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all duration-200"
      style={{
        backgroundColor: isAdmin ? 'var(--brand-primary-bg)' : 'var(--status-info-bg)',
        borderColor: isAdmin ? 'var(--brand-primary)' : 'var(--status-info-border)',
        color: isAdmin ? 'var(--brand-primary)' : 'var(--status-info-text)'
      }}
    >
      {isAdmin ? (
        <Shield className="w-4 h-4" />
      ) : (
        <Eye className="w-4 h-4" />
      )}
      <div className="flex flex-col">
        <span className="text-xs font-bold uppercase tracking-wide">
          {isAdmin ? 'Admin' : 'Viewer'}
        </span>
        <span 
          className="text-[10px] font-medium"
          style={{ color: 'var(--text-tertiary)' }}
        >
          {user.fullName}
        </span>
      </div>
    </div>
  );
};
