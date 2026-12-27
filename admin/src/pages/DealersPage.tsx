import { useCallback, useEffect, useState } from 'react';
import type { UserProfile } from '@shared/types';
import { fetchAllUsers, reviewDealerApplication } from '../services/adminService';

export function DealersPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      setUsers(await fetchAllUsers());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleReview = async (targetUid: string, decision: 'approved' | 'rejected') => {
    setError(null);
    setBusyUid(targetUid);
    try {
      await reviewDealerApplication({ targetUid, decision });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to review dealer application.');
    } finally {
      setBusyUid(null);
    }
  };

  const pendingDealers = users.filter(
    (u) => u.dealerDetails?.approvalStatus === 'pending'
  );

  return (
    <div className="page-stack">
      <div className="page-head">
        <h2>Customers & Dealer Approvals</h2>
        <p className="subtitle">Approve wholesale dealers and inspect registered accounts</p>
      </div>

      {error && <div className="error-box">{error}</div>}

      <div className="panel-card">
        <h3>Pending Dealer Applications ({pendingDealers.length})</h3>
        {loading ? (
          <p className="subtitle">Loading applications...</p>
        ) : pendingDealers.length === 0 ? (
          <p className="subtitle">No pending dealer applications.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Business Name</th>
                <th>GST / License</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingDealers.map((u) => (
                <tr key={u.uid}>
                  <td>
                    <strong>{u.displayName}</strong>
                    <div className="subtitle">{u.email}</div>
                  </td>
                  <td>{u.dealerDetails?.businessName}</td>
                  <td>
                    {u.dealerDetails?.gstNumber || '—'} / {u.dealerDetails?.licenseNumber || '—'}
                  </td>
                  <td style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      className="primary-btn"
                      disabled={busyUid === u.uid}
                      onClick={() => void handleReview(u.uid, 'approved')}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="secondary-btn"
                      disabled={busyUid === u.uid}
                      onClick={() => void handleReview(u.uid, 'rejected')}
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="panel-card">
        <h3>All Users ({users.length})</h3>
        {loading ? (
          <p className="subtitle">Loading users...</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Dealer Status</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.uid}>
                  <td><strong>{u.displayName || '—'}</strong></td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>
                    <span
                      className={
                        u.dealerDetails?.approvalStatus === 'approved'
                          ? 'pill-green'
                          : 'pill-gray'
                      }
                    >
                      {u.dealerDetails?.approvalStatus ?? 'none'}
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
