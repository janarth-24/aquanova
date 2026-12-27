import { useEffect, useState, type FormEvent } from 'react';
import type { UserProfile } from '@shared/types';
import { fetchAllUsers, sendAdminNotification } from '../services/adminService';

export function NotificationsPage() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [userId, setUserId] = useState('');
  const [type, setType] = useState<'order' | 'dealer' | 'service' | 'system'>('system');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetchAllUsers()
      .then((list) => {
        setUsers(list);
        if (list[0]) setUserId(list[0].uid);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load users.'));
  }, []);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSending(true);
    try {
      await sendAdminNotification({ userId, title, body, type });
      setTitle('');
      setBody('');
      setMessage('Notification dispatched (In-App + FCM / Email / SMS if configured).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send notification.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-head">
        <h2>Notifications Center</h2>
        <p className="subtitle">Send real-time in-app, FCM push, email, and SMS alerts</p>
      </div>

      {error && <div className="error-box">{error}</div>}
      {message && <div className="status-pill">{message}</div>}

      <form className="panel-card form-grid" onSubmit={handleSend}>
        <div className="form-row">
          <label className="field">
            <span>Recipient</span>
            <select value={userId} onChange={(e) => setUserId(e.target.value)} required>
              <option value="">Select user</option>
              {users.map((u) => (
                <option key={u.uid} value={u.uid}>
                  {u.displayName || u.email} ({u.role})
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Category</span>
            <select
              value={type}
              onChange={(e) =>
                setType(e.target.value as 'order' | 'dealer' | 'service' | 'system')
              }
            >
              <option value="system">System</option>
              <option value="order">Order</option>
              <option value="dealer">Dealer</option>
              <option value="service">Service</option>
            </select>
          </label>
        </div>

        <label className="field">
          <span>Title</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Technician Assigned for Tomorrow"
            required
          />
        </label>

        <label className="field">
          <span>Message</span>
          <input
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Your purifier service visit is scheduled between 10 AM and 12 PM."
            required
          />
        </label>

        <button type="submit" className="primary-btn" disabled={sending}>
          {sending ? 'Sending...' : 'Send Notification'}
        </button>
      </form>
    </div>
  );
}
