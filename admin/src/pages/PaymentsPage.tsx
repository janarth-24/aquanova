import { useEffect, useState } from 'react';
import type { Order } from '@shared/types';
import { formatINR, subscribeAllOrders } from '../services/adminService';

export function PaymentsPage() {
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

  const paidTotal = orders
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  return (
    <div className="page-stack">
      <div className="page-head">
        <h2>Payment Records (Razorpay Test Mode)</h2>
        <p className="subtitle">Verified paid volume: {formatINR(paidTotal)}</p>
      </div>

      {error && <div className="error-box">{error}</div>}

      <div className="panel-card">
        {loading ? (
          <p className="subtitle">Loading payment records...</p>
        ) : orders.length === 0 ? (
          <p className="subtitle">No payment records yet.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Razorpay Order ID</th>
                <th>Razorpay Payment ID</th>
                <th>Amount</th>
                <th>Payment Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td><code>#{order.id.slice(0, 8)}</code></td>
                  <td><code>{order.razorpayOrderId || '—'}</code></td>
                  <td><code>{order.razorpayPaymentId || '—'}</code></td>
                  <td><strong>{formatINR(order.totalAmount)}</strong></td>
                  <td>
                    <span
                      className={
                        order.paymentStatus === 'paid' ? 'pill-green' : 'pill-gray'
                      }
                    >
                      {order.paymentStatus.toUpperCase()}
                    </span>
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
