import { useState } from 'react';
import { Link } from 'react-router-dom';
import { forgotPasswordApi } from '../services/api.js';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [resetUrl, setResetUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return setError('Please enter your registered email.');
    setError('');
    setMessage('');
    setResetUrl('');
    setLoading(true);
    try {
      const data = await forgotPasswordApi(email.trim());
      setMessage(data.message || 'If an account exists for this email, a reset link has been generated.');
      if (data.resetUrl) setResetUrl(data.resetUrl);
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not process reset request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-head">
          <div className="logo" aria-hidden="true">
            <span className="material-symbols-outlined">lock_reset</span>
          </div>
          <div>
            <h1>Forgot Password</h1>
          </div>
        </div>

        <p className="muted">Enter your email address to generate a password reset link (valid for 30 minutes).</p>

        <div className="field">
          <label className="lg" htmlFor="forgotEmail">Email</label>
          <input
            id="forgotEmail"
            type="email"
            autoComplete="email"
            value={email}
            placeholder="e.g. john.doe@example.com"
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        {error && <p className="form-error">{error}</p>}
        {message && (
          <div className="field" style={{ gap: 6 }}>
            <p style={{ color: 'var(--success)', fontWeight: 700 }}>{message}</p>
            {resetUrl && (
              <p className="preview" style={{ wordBreak: 'break-all' }}>
                Reset link: <Link to={new URL(resetUrl).pathname + new URL(resetUrl).search}>{resetUrl}</Link>
              </p>
            )}
          </div>
        )}

        <button type="submit" className="btn btn-primary" style={{ minHeight: 44 }} disabled={loading}>
          {loading ? 'Sending...' : 'Send Reset Link'}
        </button>

        <p className="auth-foot">
          Remembered your password? <Link to="/login">Sign In</Link>
        </p>
      </form>
    </main>
  );
}
