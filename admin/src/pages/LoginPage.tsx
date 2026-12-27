import { useState, type FormEvent } from 'react';
import { useAuth } from '../hooks/useAuth';
import { resetAdminPassword } from '../services/authService';
import { isFirebaseConfigured } from '../services/firebase';

export function LoginPage() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setError(null);
    setNotice(null);
    try {
      await resetAdminPassword(email);
      setNotice('Password reset email sent. Check your inbox.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset email.');
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <span className="brand-badge">AquaNova Water Purifiers</span>
        <h1>Admin Sign In</h1>
        <p className="subtitle">
          Role-based access restricted to verified administrators.
        </p>

        {!isFirebaseConfigured && (
          <div className="alert-box">
            Firebase is not configured yet. Copy <code>admin/.env.example</code> to{' '}
            <code>admin/.env</code> and add your Firebase keys to enable login.
          </div>
        )}

        {error && <div className="error-box">{error}</div>}
        {notice && <div className="status-pill">{notice}</div>}

        <form onSubmit={handleSubmit} className="login-form">
          <label className="field">
            <span>Admin Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@califnco.com"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </label>

          <button type="submit" className="primary-btn" disabled={submitting}>
            {submitting ? 'Verifying...' : 'Sign In to Admin Panel'}
          </button>

          <button
            type="button"
            className="secondary-btn"
            onClick={() => void handleForgotPassword()}
          >
            Forgot Password?
          </button>
        </form>
      </div>
    </div>
  );
}
