import { useState } from 'react';

export default function StaffMaster({ user, staffList, work, onAddStaff, onUpdateStaff }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', role: '', password: '' });
  const [editError, setEditError] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  const isAdmin = user?.role !== 'staff';

  const openEdit = (s) => {
    setEditTarget(s);
    setEditForm({ name: s.name || '', email: s.email || '', role: s.role || '', password: '' });
    setEditError('');
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editForm.name.trim()) return setEditError('Staff name is required.');
    if (editForm.password && editForm.password.length < 6) return setEditError('Password must be at least 6 characters.');
    setEditSaving(true);
    setEditError('');
    try {
      await onUpdateStaff(editTarget, {
        name: editForm.name.trim(),
        email: editForm.email.trim().toLowerCase(),
        role: editForm.role.trim(),
        ...(editForm.password ? { password: editForm.password } : {}),
      });
      setEditTarget(null);
    } catch (err) {
      setEditError(err?.message || 'Failed to update staff.');
    } finally {
      setEditSaving(false);
    }
  };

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
                {isAdmin && <th className="right">Action</th>}
              </tr>
            </thead>
            <tbody>
              {staffList.length === 0 && (
                <tr><td colSpan={isAdmin ? 6 : 5} className="empty-cell">No staff entries yet.</td></tr>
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
                  {isAdmin && (
                    <td className="right nowrap">
                      <button type="button" className="btn btn-secondary" title="Edit staff member" data-tooltip="Edit staff" onClick={() => openEdit(s)}>
                        Edit
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {editTarget && (
        <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setEditTarget(null); }}>
          <form className="modal sm" role="dialog" aria-modal="true" aria-label="Edit Staff" onSubmit={saveEdit}>
            <div className="modal-head">
              <div>
                <h3>Edit Staff</h3>
                <p>{editTarget.key}</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setEditTarget(null)} aria-label="Close">
                <span className="material-symbols-outlined" aria-hidden="true">close</span>
              </button>
            </div>
            <div className="field">
              <label className="lg" htmlFor="editStaffName">Staff Name</label>
              <input id="editStaffName" type="text" value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="field">
              <label className="lg" htmlFor="editStaffEmail">Login Email</label>
              <input id="editStaffEmail" type="email" value={editForm.email} onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="field">
              <label className="lg" htmlFor="editStaffRole">Role / Designation</label>
              <input id="editStaffRole" type="text" value={editForm.role} onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value }))} />
            </div>
            <div className="field">
              <label className="lg" htmlFor="editStaffPassword">New Password (leave blank to keep)</label>
              <input id="editStaffPassword" type="password" placeholder="Optional new password" value={editForm.password} onChange={(e) => setEditForm((f) => ({ ...f, password: e.target.value }))} />
            </div>
            {editError && <p className="form-error">{editError}</p>}
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setEditTarget(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={editSaving}>{editSaving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
