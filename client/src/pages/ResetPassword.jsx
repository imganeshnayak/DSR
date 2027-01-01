import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { resetPasswordApi } from '../services/api.js';

export default function ResetPassword({ onResetSuccess }) {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!token) return setError('Missing reset token. Please request a new reset link.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirm) return setError('Passwords do not match.');

    setError('');
    setLoading(true);
    try {
      const data = await resetPasswordApi(token, password);
      onResetSuccess?.(data.message || 'Password reset successful. You can now sign in.');
      navigate('/login');
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-head">
          <div className="logo" aria-hidden="true">
            <span className="material-symbols-outlined">key</span>
          </div>
          <div>
            <h1>Reset Password</h1>
          </div>
        </div>

        <div className="field">
          <label className="lg" htmlFor="resetPassword">New Password</label>
          <input
            id="resetPassword"
            type="password"
            autoComplete="new-password"
            value={password}
            placeholder="Minimum 6 characters"
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div className="field">
          <label className="lg" htmlFor="resetConfirm">Confirm New Password</label>
          <input
            id="resetConfirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            placeholder="Re-enter new password"
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="btn btn-primary" style={{ minHeight: 44 }} disabled={loading}>
          {loading ? 'Resetting...' : 'Reset Password'}
        </button>

        <p className="auth-foot">
          Back to <Link to="/login">Sign In</Link>
        </p>
      </form>
    </main>
  );
}
