import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ResidentsPage from './pages/ResidentsPage';
import ResidentDetailPage from './pages/ResidentDetailPage';
import CareRecordsPage from './pages/CareRecordsPage';
import AlertsPage from './pages/AlertsPage';
import HandoverPage from './pages/HandoverPage';
import StaffPage from './pages/StaffPage';
import MessagesPage from './pages/MessagesPage';
import MonitoringPage from './pages/MonitoringPage';
import CompliancePage from './pages/CompliancePage';
import MARPage from './pages/MARPage';
import AuditLogPage from './pages/AuditLogPage';
import QuickLogPage from './pages/QuickLogPage';
import ResidentAnalyticsPage from './pages/ResidentAnalyticsPage';
import VitalsPage from './pages/VitalsPage';
import HousekeepingPage from './pages/HousekeepingPage';
import KitchenPage from './pages/KitchenPage';
import './index.css';

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-page"><div className="spinner" /></div>;
  return user ? children : <Navigate to="/login" replace />;
};

const AppRoutes = () => {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
        <Route index element={<DashboardPage />} />
        <Route path="residents" element={<ResidentsPage />} />
        <Route path="residents/:id" element={<ResidentDetailPage />} />
        <Route path="care-records" element={<CareRecordsPage />} />
        <Route path="alerts" element={<AlertsPage />} />
        <Route path="handover" element={<HandoverPage />} />
        <Route path="staff" element={<StaffPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="compliance" element={<CompliancePage />} />
        <Route path="mar" element={<MARPage />} />
        <Route path="audit" element={<AuditLogPage />} />
        <Route path="quick-log" element={<QuickLogPage />} />
        <Route path="residents/:id/analytics" element={<ResidentAnalyticsPage />} />
        <Route path="vitals" element={<VitalsPage />} />
        <Route path="housekeeping" element={<HousekeepingPage />} />
        <Route path="kitchen" element={<KitchenPage />} />
        <Route path="monitoring" element={<MonitoringPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}