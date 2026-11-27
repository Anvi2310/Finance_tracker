import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore }  from './store/authStore.js';
import { useAdminStore } from './store/adminStore.js';
import AppLayout         from './components/layout/AppLayout.jsx';

// User pages
import LoginPage          from './pages/LoginPage/LoginPage.jsx';
import DashboardPage      from './pages/DashboardPage/DashboardPage.jsx';
import TransactionsPage   from './pages/TransactionsPage/TransactionsPage.jsx';
import PortfolioPage      from './pages/PortfolioPage/PortfolioPage.jsx';
import InsightsPage       from './pages/InsightsPage/InsightsPage.jsx';
import ReportsPage        from './pages/ReportsPage/ReportsPage.jsx';
import GoalsPage          from './pages/GoalsPage/GoalsPage.jsx';
import NotificationsPage  from './pages/NotificationsPage/NotificationsPage.jsx';
import ProfilePage        from './pages/ProfilePage/ProfilePage.jsx';
import AccountsPage       from './pages/AccountsPage/AccountsPage.jsx';
import RecurringPage      from './pages/RecurringPage/RecurringPage.jsx';
import BackupRestorePage  from './pages/BackupRestorePage/BackupRestorePage.jsx';
import CategoriesPage     from './pages/CategoriesPage/CategoriesPage.jsx';
import AssistantPage      from './pages/AssistantPage/AssistantPage.jsx';

// Admin pages
import AdminLoginPage    from './pages/AdminPage/AdminLoginPage.jsx';
import AdminDashboard    from './pages/AdminPage/AdminDashboard.jsx';

function PrivateRoute({ children }) {
  const { token, initialized } = useAuthStore();
  if (!initialized) return <div className="loading-screen"><div className="spinner spinner-lg"/></div>;
  return token ? children : <Navigate to="/login" replace />;
}

function AdminRoute({ children }) {
  const { token } = useAdminStore();
  return token ? children : <Navigate to="/admin/login" replace />;
}

export default function App() {
  const fetchMe    = useAuthStore(s => s.fetchMe);
  const adminInit  = useAdminStore(s => s.init);
  useEffect(() => { fetchMe(); adminInit(); }, []);

  return (
    <BrowserRouter>
      <Routes>
        {/* ── User routes ── */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<PrivateRoute><AppLayout /></PrivateRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard"     element={<DashboardPage />} />
          <Route path="transactions"  element={<TransactionsPage />} />
          <Route path="categories"    element={<CategoriesPage />} />
          <Route path="accounts"      element={<AccountsPage />} />
          <Route path="recurring"     element={<RecurringPage />} />
          <Route path="backup"        element={<BackupRestorePage />} />
          <Route path="portfolio"     element={<PortfolioPage />} />
          <Route path="insights"      element={<InsightsPage />} />
          <Route path="assistant"     element={<AssistantPage />} />
          <Route path="reports"       element={<ReportsPage />} />
          <Route path="goals"         element={<GoalsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="profile"       element={<ProfilePage />} />
        </Route>

        {/* ── Admin routes ── */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
        <Route path="/admin/*" element={<AdminRoute><AdminDashboard /></AdminRoute>} />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
