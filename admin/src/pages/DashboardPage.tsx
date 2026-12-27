import { useEffect, useState } from 'react';
import type { Category, Order, Product, UserProfile } from '@shared/types';
import {
  fetchAllCategories,
  fetchAllUsers,
  formatINR,
  subscribeAllOrders,
  subscribeAllProducts,
} from '../services/adminService';

export function DashboardPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void Promise.all([fetchAllCategories(), fetchAllUsers()])
      .then(([cats, usrs]) => {
        if (mounted) {
          setCategories(cats);
          setUsers(usrs);
        }
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Failed to load dashboard metadata.');
      });

    const unsubProducts = subscribeAllProducts(
      (list) => {
        setProducts(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    const unsubOrders = subscribeAllOrders(
      (list) => {
        setOrders(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return () => {
      mounted = false;
      unsubProducts();
      unsubOrders();
    };
  }, []);

  const totalRevenue = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const paidRevenue = orders
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const pendingOrders = orders.filter(
    (o) => o.orderStatus !== 'delivered' && o.orderStatus !== 'cancelled'
  ).length;
  const dealerOrders = orders.filter((o) => o.userRole === 'dealer').length;
  const customerOrders = orders.filter((o) => o.userRole === 'customer').length;
  const totalCustomers = users.filter((u) => u.role === 'customer').length;
  const totalDealers = users.filter((u) => u.role === 'dealer').length;
  const lowStockProducts = products.filter((p) => p.isActive && p.stock <= 5);

  return (
    <div className="page-stack">
      <div className="page-head">
        <h2>Dashboard & Analytics</h2>
        <p className="subtitle">Real-time metrics synced with Cloud Firestore</p>
      </div>

      {error && <div className="error-box">{error}</div>}

      {loading ? (
        <div className="panel-card">Loading live metrics...</div>
      ) : (
        <>
          <div className="summary-strip">
            <div className="summary-item">
              <span className="summary-label">Total Products</span>
              <strong className="metric-num">{products.length}</strong>
            </div>
            <div className="summary-item">
              <span className="summary-label">Categories</span>
              <strong className="metric-num">{categories.length}</strong>
            </div>
            <div className="summary-item">
              <span className="summary-label">Total Orders</span>
              <strong className="metric-num">{orders.length}</strong>
            </div>
            <div className="summary-item">
              <span className="summary-label">Pending Fulfillment</span>
              <strong className="metric-num">{pendingOrders}</strong>
            </div>
            <div className="summary-item">
              <span className="summary-label">Gross Order Volume</span>
              <strong className="metric-num">{formatINR(totalRevenue)}</strong>
            </div>
            <div className="summary-item">
              <span className="summary-label">Paid Revenue</span>
              <strong className="metric-num">{formatINR(paidRevenue)}</strong>
            </div>
            <div className="summary-item">
              <span className="summary-label">Total Customers</span>
              <strong className="metric-num">{totalCustomers}</strong>
            </div>
            <div className="summary-item">
              <span className="summary-label">Approved Dealers</span>
              <strong className="metric-num">{totalDealers}</strong>
            </div>
          </div>

          <div className="summary-strip">
            <div className="panel-card">
              <h3>Channel Analytics</h3>
              <p className="subtitle">Customer (Retail) Orders: <strong>{customerOrders}</strong></p>
              <p className="subtitle">Dealer (Wholesale) Orders: <strong>{dealerOrders}</strong></p>
            </div>

            <div className="panel-card">
              <h3>Low Stock Alerts ({lowStockProducts.length})</h3>
              {lowStockProducts.length === 0 ? (
                <p className="subtitle">All active purifiers have healthy stock.</p>
              ) : (
                lowStockProducts.map((p) => (
                  <p key={p.id} className="subtitle">
                    • {p.name}: <strong>{p.stock} left</strong>
                  </p>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
