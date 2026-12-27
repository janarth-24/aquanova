import { useEffect, useState } from 'react';
import type { Order, OrderStatus } from '@shared/types';
import {
  formatINR,
  subscribeAllOrders,
  updateOrderStatus,
} from '../services/adminService';

const STATUS_OPTIONS: OrderStatus[] = [
  'placed',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeAllOrders(
      (list) => {
        setOrders(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return unsubscribe;
  }, []);

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    setError(null);
    try {
      await updateOrderStatus(orderId, status);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update order status.');
    }
  };

  return (
    <div className="page-stack">
      <div className="page-head">
        <h2>Order Management</h2>
        <p className="subtitle">Live order stream — status updates sync instantly to mobile</p>
      </div>

      {error && <div className="error-box">{error}</div>}

      <div className="panel-card">
        {loading ? (
          <p className="subtitle">Loading orders...</p>
        ) : orders.length === 0 ? (
          <p className="subtitle">No orders placed yet.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Role</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td><code>#{order.id.slice(0, 8)}</code></td>
                  <td>{order.userRole}</td>
                  <td>{order.items.map((i) => `${i.productName} ×${i.quantity}`).join(', ')}</td>
                  <td><strong>{formatINR(order.totalAmount)}</strong></td>
                  <td>{order.paymentStatus}</td>
                  <td>
                    <select
                      value={order.orderStatus}
                      onChange={(e) =>
                        void handleStatusChange(order.id, e.target.value as OrderStatus)
                      }
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
