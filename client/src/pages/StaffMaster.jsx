import { useState } from 'react';

export default function StaffMaster({ user, staffList, work, onAddStaff }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.role !== 'staff';

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const clean = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!clean) return setError('Please enter the staff name.');
    if (!cleanEmail) return setError('Please enter the staff email.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (staffList.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
      return setError('This staff member already exists.');
    }
    setError('');
    setSaving(true);
    try {
      await onAddStaff({ name: clean, email: cleanEmail, password, role: role.trim() });
      setName('');
      setEmail('');
      setPassword('');
      setRole('');
    } catch (err) {
      setError(err?.message || 'Failed to add staff.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="page">
      <section className="block">
        <div className="section-head">
          <div>
            <h2>Staff Master</h2>
            <p>All staff entries and their current pending workload.</p>
          </div>
        </div>

        {isAdmin && (
          <form className="form-section" onSubmit={submit}>
            <header className="form-section-head">
              <h2>New Staff Entry</h2>
              <p>Create a staff account with login credentials. Added staff immediately appear in filters and New Work assignment.</p>
            </header>
            <div className="grid2">
              <div className="field">
                <label htmlFor="staffName">Staff Name</label>
                <input
                  id="staffName" type="text" value={name} placeholder="e.g. John Doe"
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="staffRole">Role / Designation (optional)</label>
                <input
                  id="staffRole" type="text" value={role} placeholder="e.g. Accountant"
                  onChange={(e) => setRole(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="staffEmail">Login Email</label>
                <input
                  id="staffEmail" type="email" value={email} placeholder="e.g. john.doe@example.com"
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="staffPassword">Login Password (min 6 chars)</label>
                <input
                  id="staffPassword" type="password" value={password} placeholder="Set staff password"
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>
            {error && <p className="form-error">{error}</p>}
            <div className="entry-actions" style={{ justifyContent: 'flex-start' }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <span className="material-symbols-outlined" aria-hidden="true">add</span>
                {saving ? 'Adding...' : 'Add Staff'}
              </button>
            </div>
          </form>
        )}

        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Staff</th><th>Name</th><th>Email</th><th>Role</th><th className="right">Pending Jobs</th>
              </tr>
            </thead>
            <tbody>
              {staffList.length === 0 && (
                <tr><td colSpan="5" className="empty-cell">No staff entries yet.</td></tr>
              )}
              {staffList.map((s) => (
                <tr key={s.key}>
                  <td className="nowrap mono">{s.key}</td>
                  <td><span className="client">{s.name}</span></td>
                  <td>{s.email || '—'}</td>
                  <td>{s.role || '—'}</td>
                  <td className="right nowrap tabular">
                    {work.filter((w) => w.staffKey === s.key).length} jobs
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
