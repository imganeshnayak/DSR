import { useState } from 'react';

export default function StaffList({ staffList, work, onAddStaff }) {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const clean = name.trim();
    if (!clean) return setError('Please enter the staff name.');
    if (staffList.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
      return setError('This staff member already exists.');
    }
    setError('');
    setSaving(true);
    try {
      await onAddStaff({ name: clean, role: role.trim() });
      setName('');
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
            <h2>Staff List</h2>
            <p>All staff entries and their current pending workload.</p>
          </div>
        </div>

        <form className="form-section" onSubmit={submit}>
          <header className="form-section-head">
            <h2>New Staff Entry</h2>
            <p>Added staff immediately appear in the dashboard filters and New Work assignment.</p>
          </header>
          <div className="grid2">
            <div className="field">
              <label htmlFor="staffName">Staff Name</label>
              <input
                id="staffName" type="text" value={name} placeholder="e.g. Priya"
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
          </div>
          {error && <p className="form-error">{error}</p>}
          <div className="entry-actions" style={{ justifyContent: 'flex-start' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <span className="material-symbols-outlined" aria-hidden="true">add</span>
              {saving ? 'Adding...' : 'Add Staff'}
            </button>
          </div>
        </form>

        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Staff</th><th>Name</th><th>Role</th><th className="right">Pending Jobs</th>
              </tr>
            </thead>
            <tbody>
              {staffList.length === 0 && (
                <tr><td colSpan="4" className="empty-cell">No staff entries yet.</td></tr>
              )}
              {staffList.map((s) => (
                <tr key={s.key}>
                  <td className="nowrap mono">{s.key}</td>
                  <td><span className="client">{s.name}</span></td>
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
