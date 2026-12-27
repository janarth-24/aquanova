import { useState } from 'react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { CategoriesPage } from './pages/CategoriesPage';
import { DashboardPage } from './pages/DashboardPage';
import { DealersPage } from './pages/DealersPage';
import { LoginPage } from './pages/LoginPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { OrdersPage } from './pages/OrdersPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { ProductsPage } from './pages/ProductsPage';
import { ServicesPage } from './pages/ServicesPage';
import { isFirebaseConfigured } from './services/firebase';
import './App.css';

type AdminTab =
  | 'dashboard'
  | 'products'
  | 'categories'
  | 'orders'
  | 'dealers'
  | 'payments'
  | 'services'
  | 'notifications';

const NAV_ITEMS: { key: AdminTab; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'products', label: 'Products & Pricing' },
  { key: 'categories', label: 'Categories' },
  { key: 'orders', label: 'Orders' },
  { key: 'dealers', label: 'Dealers & Customers' },
  { key: 'payments', label: 'Payment Records' },
  { key: 'services', label: 'Service Bookings' },
  { key: 'notifications', label: 'Notifications' },
];

function AdminShell() {
  const { profile, loading, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');

  if (loading) {
    return (
      <div className="login-page">
        <div className="login-card">
          <p className="subtitle">Checking authentication session...</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return <LoginPage />;
  }

  return (
    <div className="admin-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-badge">AquaNova</span>
          <h1>Admin Panel</h1>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`nav-btn ${activeTab === item.key ? 'nav-btn-active' : ''}`}
              onClick={() => setActiveTab(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="status-pill">
            Firebase: {isFirebaseConfigured ? 'Connected' : 'Waiting for .env'}
          </div>
          <p className="user-meta">{profile.displayName || profile.email}</p>
          <button type="button" className="secondary-btn full-width" onClick={() => void signOut()}>
            Sign Out
          </button>
        </div>
      </aside>

      <main className="main-content">
        {activeTab === 'dashboard' && <DashboardPage />}
        {activeTab === 'products' && <ProductsPage />}
        {activeTab === 'categories' && <CategoriesPage />}
        {activeTab === 'orders' && <OrdersPage />}
        {activeTab === 'dealers' && <DealersPage />}
        {activeTab === 'payments' && <PaymentsPage />}
        {activeTab === 'services' && <ServicesPage />}
        {activeTab === 'notifications' && <NotificationsPage />}
      </main>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <AdminShell />
    </AuthProvider>
  );
}

export default App;
