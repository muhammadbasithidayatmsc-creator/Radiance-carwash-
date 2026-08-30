import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { LoginPage } from './pages/auth/LoginPage';
import { AppLayout } from './layouts/AppLayout';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { KasirDashboard } from './pages/kasir/KasirDashboard';
import { NewOrderPage } from './pages/kasir/NewOrderPage';
import { HelperDashboard } from './pages/helper/HelperDashboard';
import { CustomerPortal } from './pages/customer/CustomerPortal';
import { OperasionalPage } from './pages/operasional/OperasionalPage';
import { KeuanganPage } from './pages/keuangan/KeuanganPage';
import { CustomersPage } from './pages/customers/CustomersPage';
import { ServicesPage } from './pages/services/ServicesPage';
import { UsersPage } from './pages/users/UsersPage';
import { RewardsPage } from './pages/rewards/RewardsPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { UserRole } from './types';

const MainRouter: React.FC = () => {
  const { user, role, isLoading } = useAuth();
  const [currentPath, setCurrentPath] = useState<string>('');

  // Determine initial path based on role
  useEffect(() => {
    if (role && !currentPath) {
      if (role === 'customer') setCurrentPath('/customer');
      else if (role === 'helper') setCurrentPath('/helper');
      else if (role === 'kasir') setCurrentPath('/kasir');
      else if (role === 'admin_operasional') setCurrentPath('/operasional');
      else if (role === 'admin_keuangan') setCurrentPath('/keuangan');
      else setCurrentPath('/admin');
    }
  }, [role, currentPath]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] flex items-center justify-center text-white">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="font-bold text-sm tracking-wider uppercase text-orange-400">
            Memuat RADIANCE Carwash...
          </p>
        </div>
      </div>
    );
  }

  if (!user || !role) {
    return (
      <LoginPage
        onLoginSuccess={() => {
          // Handled by role change effect
        }}
      />
    );
  }

  const navigate = (path: string) => {
    setCurrentPath(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Render view based on route path
  const renderContent = () => {
    const cleanPath = currentPath.split('?')[0];

    switch (cleanPath) {
      case '/admin':
        return <AdminDashboard onNavigate={navigate} />;
      case '/kasir':
        return <KasirDashboard onNavigate={navigate} />;
      case '/kasir/new':
        return (
          <NewOrderPage
            onNavigate={navigate}
            onOrderCreated={() => {
              // Stay or switch to queue
            }}
          />
        );
      case '/helper':
        return <HelperDashboard onNavigate={navigate} />;
      case '/customer':
        return <CustomerPortal />;
      case '/operasional':
        return <OperasionalPage />;
      case '/keuangan':
        return <KeuanganPage />;
      case '/customers':
        return <CustomersPage />;
      case '/services':
        return <ServicesPage />;
      case '/users':
        return <UsersPage />;
      case '/rewards':
        return <RewardsPage />;
      case '/profile':
        return <ProfilePage />;
      default:
        // Default fallbacks based on role
        if (role === 'customer') return <CustomerPortal />;
        if (role === 'helper') return <HelperDashboard onNavigate={navigate} />;
        if (role === 'kasir') return <KasirDashboard onNavigate={navigate} />;
        if (role === 'admin_operasional') return <OperasionalPage />;
        if (role === 'admin_keuangan') return <KeuanganPage />;
        return <AdminDashboard onNavigate={navigate} />;
    }
  };

  return (
    <AppLayout currentPath={currentPath} onNavigate={navigate}>
      {renderContent()}
    </AppLayout>
  );
};

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <MainRouter />
      </AuthProvider>
    </ToastProvider>
  );
}
