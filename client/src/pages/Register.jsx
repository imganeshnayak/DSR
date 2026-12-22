import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Register({ onRegister }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('principal');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError('Please enter your name.');
    if (!email.trim()) return setError('Please enter your email.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirm) return setError('Passwords do not match.');

    setError('');
    setLoading(true);
    try {
      await onRegister({ name: name.trim(), email: email.trim(), password, role });
    } catch (err) {
      setError(err?.response?.data?.error || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-head">
          <div className="logo" aria-hidden="true">
            <span className="material-symbols-outlined">account_balance</span>
          </div>
          <div>
            <h1>Create Account</h1>
          </div>
        </div>

        <div className="field">
          <label className="lg" htmlFor="regName">Full Name</label>
          <input
            id="regName"
            type="text"
            autoComplete="name"
            value={name}
            placeholder="e.g. John Doe"
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="field">
          <label className="lg" htmlFor="regEmail">Email</label>
          <input
            id="regEmail"
            type="email"
            autoComplete="email"
            value={email}
            placeholder="e.g. john.doe@example.com"
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="field">
          <label className="lg" htmlFor="regRole">Role</label>
          <select id="regRole" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="principal">Principal</option>
            <option value="staff">Staff</option>
          </select>
        </div>

        <div className="field">
          <label className="lg" htmlFor="regPassword">Password</label>
          <input
            id="regPassword"
            type="password"
            autoComplete="new-password"
            value={password}
            placeholder="Minimum 6 characters"
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div className="field">
          <label className="lg" htmlFor="regConfirm">Confirm Password</label>
          <input
            id="regConfirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            placeholder="Re-enter password"
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="btn btn-primary" style={{ minHeight: 44 }} disabled={loading}>
          {loading ? 'Creating account...' : 'Register'}
        </button>

        <p className="auth-foot">
          Already have an account? <Link to="/login">Sign In</Link>
        </p>
      </form>
    </main>
  );
}
