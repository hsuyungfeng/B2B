import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { AuthProvider, useAuth } from './context/AuthContext';
import { theme } from './theme';
import MainLayout from './components/MainLayout';
import LoginPage from './pages/common/LoginPage';
import DashboardPage from './pages/common/DashboardPage';
import NotificationsPage from './pages/common/NotificationsPage';
import SupplierOrdersPage from './pages/supplier/OrdersPage';
import SupplierProductsPage from './pages/supplier/ProductsPage';
import SupplierProfilePage from './pages/supplier/ProfilePage';
import SupplierPaymentsPage from './pages/supplier/PaymentsPage';
import SupplierSettlementPage from './pages/supplier/SettlementPage';
import LeaderProductsPage from './pages/leader/ProductsPage';
import LeaderOrdersPage from './pages/leader/OrdersPage';
import LeaderProfilePage from './pages/leader/ProfilePage';
import PickupPointsPage from './pages/leader/PickupPointsPage';
import B2bPurchasePage from './pages/leader/B2bPurchasePage';
import UsersPage from './pages/super_admin/UsersPage';
import SettingsPage from './pages/super_admin/SettingsPage';
import SettlementPage from './pages/super_admin/SettlementPage';
import ConsumerPage from './pages/consumer/ConsumerPage';

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) {
  const { user, isLoading } = useAuth();

  if (isLoading) return null;

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="consumer" element={<ConsumerPage />} />

        {/* Super Admin Routes */}
        <Route path="users" element={<ProtectedRoute allowedRoles={['super_admin']}><UsersPage /></ProtectedRoute>} />
        <Route path="settings" element={<ProtectedRoute allowedRoles={['super_admin']}><SettingsPage /></ProtectedRoute>} />
        <Route path="settlement" element={<ProtectedRoute allowedRoles={['super_admin']}><SettlementPage /></ProtectedRoute>} />

        {/* Supplier Routes */}
        <Route path="products" element={<ProtectedRoute allowedRoles={['supplier', 'super_admin']}><SupplierProductsPage /></ProtectedRoute>} />
        <Route path="orders" element={<ProtectedRoute allowedRoles={['supplier', 'super_admin']}><SupplierOrdersPage /></ProtectedRoute>} />
        <Route path="payments" element={<ProtectedRoute allowedRoles={['supplier', 'super_admin']}><SupplierPaymentsPage /></ProtectedRoute>} />
        <Route path="supplier-settlement" element={<ProtectedRoute allowedRoles={['supplier', 'super_admin']}><SupplierSettlementPage /></ProtectedRoute>} />
        <Route path="profile" element={<ProtectedRoute allowedRoles={['supplier', 'super_admin']}><SupplierProfilePage /></ProtectedRoute>} />

        {/* Leader Routes */}
        <Route path="b2b-purchase" element={<ProtectedRoute allowedRoles={['leader', 'super_admin']}><B2bPurchasePage /></ProtectedRoute>} />
        <Route path="b2c-products" element={<ProtectedRoute allowedRoles={['leader', 'super_admin']}><LeaderProductsPage /></ProtectedRoute>} />
        <Route path="leader-orders" element={<ProtectedRoute allowedRoles={['leader', 'super_admin']}><LeaderOrdersPage /></ProtectedRoute>} />
        <Route path="pickup-points" element={<ProtectedRoute allowedRoles={['leader', 'super_admin']}><PickupPointsPage /></ProtectedRoute>} />
        <Route path="leader-profile" element={<ProtectedRoute allowedRoles={['leader', 'super_admin']}><LeaderProfilePage /></ProtectedRoute>} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <ConfigProvider theme={theme} locale={zhCN}>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </ConfigProvider>
  );
}