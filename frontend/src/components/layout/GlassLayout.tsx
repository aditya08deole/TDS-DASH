import React, { ReactNode } from 'react';
import { Activity, Settings as SettingsIcon, Database, LogOut, User, Mail, Map } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { useNavigationStore } from '../../store/useNavigationStore';
import { usePermissions } from '../../hooks/usePermissions';
import { RoleIndicator } from './RoleIndicator';
import { PermissionGate } from './PermissionGate';

interface LayoutProps {
  children: ReactNode;
}

const GlassLayout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuthStore();
  const { isNavigatorOpen } = useNavigationStore();
  const { isAdmin } = usePermissions();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="h-screen bg-gradient-to-br from-[#0B0F1A] via-[#0E1627] to-[#111827] text-[#E5E7EB] font-sans selection:bg-[#38BDF8] selection:text-[#0B0F1A] relative overflow-hidden">
      {/* Ambient light effects for depth */}
      <div className="fixed top-0 left-0 w-[600px] h-[600px] bg-gradient-radial from-[#38BDF8]/8 to-transparent rounded-full blur-[120px] -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
      <div className="fixed bottom-0 right-0 w-[600px] h-[600px] bg-gradient-radial from-[#0EA5E9]/6 to-transparent rounded-full blur-[120px] translate-x-1/2 translate-y-1/2 pointer-events-none" />
      <div className="fixed top-1/2 right-1/4 w-[400px] h-[400px] bg-gradient-radial from-[#38BDF8]/4 to-transparent rounded-full blur-[100px] pointer-events-none" />

      <div className="relative flex h-full">
        <aside className="w-72 border-r border-[#1F2937] bg-gradient-to-b from-[#0F172A]/90 via-[#0F172A]/80 to-[#0B0F1A]/70 backdrop-blur-xl hidden lg:flex flex-col py-5 px-6 z-10 shadow-2xl">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-14 h-14 bg-gradient-to-br from-[#38BDF8] to-[#0EA5E9] rounded-xl flex items-center justify-center transition-all duration-300">
              <Activity className="text-white w-8 h-8" />
            </div>
            <div>
              <div className="font-extrabold text-3xl tracking-tight text-[#E5E7EB] leading-tight">EvaraTDS</div>
              <div className="text-sm text-[#9CA3AF]">TDS Monitoring</div>
            </div>
          </div>

          <nav className="space-y-2 flex-1">
            <NavItem to="/map" icon={Map} label="Infrastructure Map" />
            <NavItem to="/dashboard" icon={Activity} label="Live Monitor" />
            
            {/* Admin-only navigation items */}
            <PermissionGate requiredPermissions={['manage_devices']}>
              <NavItem to="/devices" icon={Database} label="Device Management" isAdminOnly />
            </PermissionGate>
            
            <PermissionGate requiredPermissions={['manage_recipients']}>
              <NavItem to="/recipients" icon={Mail} label="Email Alerts" isAdminOnly />
            </PermissionGate>
            
            <PermissionGate requiredPermissions={['configure_settings']}>
              <NavItem to="/settings" icon={SettingsIcon} label="Calibration" isAdminOnly />
            </PermissionGate>
          </nav>

          {/* User Profile Section */}
          <div className="pt-4 border-t border-[#1F2937] space-y-3">
            {/* Role Indicator */}
            <RoleIndicator />
            
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#161E2E]/50">
              <div 
                className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{
                  background: isAdmin 
                    ? 'linear-gradient(135deg, var(--brand-primary), var(--brand-secondary))'
                    : 'linear-gradient(135deg, var(--status-info-text), #6366F1)'
                }}
              >
                <User className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold text-[#E5E7EB] truncate">{user?.fullName || user?.username}</div>
                <div className="text-xs text-[#9CA3AF] capitalize">{user?.role}</div>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-3 px-5 py-3 text-[#EF4444] hover:text-[#FCA5A5] hover:bg-[#161E2E] rounded-xl transition-all font-bold"
            >
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          </div>
        </aside>

        <main 
          className="flex-1 overflow-auto bg-[#0E1627]/30"
          style={{
            marginLeft: isNavigatorOpen ? '320px' : '0',
            transition: 'margin-left 0.3s ease'
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
};

const NavItem = ({ icon: Icon, label, to, isAdminOnly = false }: any) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  const { isAdmin } = usePermissions();

  return (
    <Link 
      to={to} 
      className={`w-full flex items-center gap-4 px-5 py-4 rounded-xl transition-all relative ${
        isActive
          ? 'bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/40 shadow-lg shadow-[#38BDF8]/10 font-black'
          : 'hover:bg-[#161E2E] text-[#9CA3AF] hover:text-[#E5E7EB] font-bold'
      }`}
    >
      <Icon className="w-6 h-6" />
      <span className="text-base">{label}</span>
      {isAdminOnly && isAdmin && (
        <span 
          className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded"
          style={{
            backgroundColor: 'var(--brand-primary-bg)',
            color: 'var(--brand-primary)'
          }}
        >
          ADMIN
        </span>
      )}
    </Link>
  );
};

export default GlassLayout;
