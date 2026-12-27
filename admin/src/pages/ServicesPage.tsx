import { useEffect, useState } from 'react';
import type { ServiceBooking, ServiceStatus } from '@shared/types';
import {
  subscribeAllServiceBookings,
  updateServiceBooking,
} from '../services/adminService';

const SERVICE_STATUSES: ServiceStatus[] = [
  'requested',
  'assigned',
  'in_progress',
  'completed',
  'cancelled',
];

export function ServicesPage() {
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [techInputs, setTechInputs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeAllServiceBookings(
      (list) => {
        setBookings(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  const handleUpdate = async (booking: ServiceBooking, status: ServiceStatus) => {
    setError(null);
    try {
      const technicianName = techInputs[booking.id] ?? booking.technicianName ?? '';
      await updateServiceBooking(booking.id, { status, technicianName });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update booking.');
    }
  };

  return (
    <div className="page-stack">
      <div className="page-head">
        <h2>Service Bookings</h2>
        <p className="subtitle">Assign technicians and track installation, repair, and AMC visits</p>
      </div>

      {error && <div className="error-box">{error}</div>}

      <div className="panel-card">
        {loading ? (
          <p className="subtitle">Loading service bookings...</p>
        ) : bookings.length === 0 ? (
          <p className="subtitle">No service bookings yet.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Preferred Date</th>
                <th>City</th>
                <th>Technician</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.serviceType.replace('_', ' ')}</strong></td>
                  <td>{b.preferredDate}</td>
                  <td>{b.address?.city || '—'}</td>
                  <td>
                    <input
                      value={techInputs[b.id] ?? b.technicianName ?? ''}
                      onChange={(e) =>
                        setTechInputs((prev) => ({ ...prev, [b.id]: e.target.value }))
                      }
                      placeholder="Assign technician..."
                    />
                  </td>
                  <td>
                    <select
                      value={b.status}
                      onChange={(e) =>
                        void handleUpdate(b, e.target.value as ServiceStatus)
                      }
                    >
                      {SERVICE_STATUSES.map((st) => (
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
