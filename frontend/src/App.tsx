import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import GlassLayout from './components/layout/GlassLayout';
import Dashboard from './components/Dashboard';
import { MapDashboard } from './pages/MapDashboard';
import DeviceManagement from './pages/DeviceManagement';
import { LocationDashboard } from './pages/LocationDashboard';
import { DeviceDashboard } from './pages/DeviceDashboard';
import History from './pages/History';
import Settings from './pages/Settings';
import Recipients from './pages/Recipients';
import IncidentPanel from './pages/IncidentPanel';
import Login from './pages/Login';
import { useRefresh } from './hooks/useRefresh';
import { useAuthStore } from './store/useAuthStore';
import { useSettingsStore } from './store/useSettingsStore';
import { useThemeStore } from './store/useThemeStore';
import { ProtectedRoute } from './components/ProtectedRoute';
import { GlobalNavigator } from './components/GlobalNavigator';
import EmergencyBanner from './components/incident/EmergencyBanner';
import GlobalTimeControl from './components/time/GlobalTimeControl';
import { useIncidentDetection } from './hooks/useIncidentDetection';
import { useSystemIntegration } from './services/integrationLayer';
import './index.css';

// Legacy protected route wrapper for basic auth check
const AuthRoute = ({ children }: { children: JSX.Element }) => {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

function App() {
  // Initialize system integration (coordinates Motion, RBAC, Mode, Incidents, Map)
  useSystemIntegration();
  
  useRefresh(1000); // Ultra-fast 1-second refresh
  useIncidentDetection(5000); // Incident detection every 5 seconds
  const { initialize, isAuthenticated } = useAuthStore();
  const { loadSettings } = useSettingsStore();
  const { initializeTheme } = useThemeStore();

  // Initialize auth, settings, and theme on app start
  useEffect(() => {
    initialize();
    loadSettings();
    initializeTheme(); // Apply saved theme immediately
  }, [initialize, loadSettings, initializeTheme]);

  return (
    <Router>
      {/* Emergency Banner - dominant incident strip at top */}
      {isAuthenticated && <EmergencyBanner />}
      
      {/* Global Time Control - first-class time awareness */}
      {isAuthenticated && <GlobalTimeControl />}
      
      {/* Global Navigator - shown on all authenticated pages */}
      {isAuthenticated && <GlobalNavigator />}
      
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Navigate to="/map" replace />} />
        <Route path="/map" element={
          <AuthRoute>
            <GlassLayout><MapDashboard /></GlassLayout>
          </AuthRoute>
        } />
        <Route path="/dashboard" element={
          <AuthRoute>
            <GlassLayout><Dashboard /></GlassLayout>
          </AuthRoute>
        } />
        <Route path="/devices" element={
          <ProtectedRoute requiredPermissions={['manage_devices']}>
            <GlassLayout><DeviceManagement /></GlassLayout>
          </ProtectedRoute>
        } />
        <Route path="/location/:locationKey" element={
          <AuthRoute>
            <GlassLayout><LocationDashboard /></GlassLayout>
          </AuthRoute>
        } />
        <Route path="/device/:deviceId" element={
          <AuthRoute>
            <GlassLayout><DeviceDashboard /></GlassLayout>
          </AuthRoute>
        } />
        <Route path="/history" element={
          <AuthRoute>
            <GlassLayout><History /></GlassLayout>
          </AuthRoute>
        } />
        <Route path="/incidents" element={
          <AuthRoute>
            <GlassLayout><IncidentPanel /></GlassLayout>
          </AuthRoute>
        } />
        <Route path="/settings" element={
          <ProtectedRoute requiredPermissions={['configure_settings']}>
            <GlassLayout><Settings /></GlassLayout>
          </ProtectedRoute>
        } />
        <Route path="/recipients" element={
          <ProtectedRoute requiredPermissions={['manage_recipients']}>
            <GlassLayout><Recipients /></GlassLayout>
          </ProtectedRoute>
        } />
      </Routes>
    </Router>
  );
}

export default App;