import { useMemo, useState } from 'react';
import { CLIENT_TYPES, GST_SCHEMES, ITR_FORMS } from '../constants/options.js';
import { inr } from '../utils/format.js';

export default function ClientList({ user, clientsList, work, fees, onUpdateClient }) {
  const isAdmin = user?.role !== 'staff';
  const [query, setQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editError, setEditError] = useState('');
  const [saving, setSaving] = useState(false);

  const openEdit = (c) => {
    setEditTarget(c);
    setEditForm({
      name: c.name || '',
      type: c.type || '',
      dobOrIncorp: c.dobOrIncorp || '',
      contact: c.contact || '',
      phone: c.phone || '',
      email: c.email || '',
      address: c.address || '',
      pan: c.pan || '',
      gstin: c.gstin || '',
      tan: c.tan || '',
      aadhaar: c.aadhaar || '',
      cin: c.cin || '',
      itrForm: c.itrForm || '',
      gstScheme: c.gstScheme || '',
      notes: c.notes || '',
    });
    setEditError('');
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editForm.name?.trim()) return setEditError('Client name is required.');
    setSaving(true);
    setEditError('');
    try {
      await onUpdateClient(editTarget, editForm);
      setEditTarget(null);
    } catch (err) {
      setEditError(err?.message || 'Failed to update client.');
    } finally {
      setSaving(false);
    }
  };

  const copyValue = async (key, value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((k) => (k === key ? '' : k)), 1500);
    } catch {
      // Clipboard API may be unavailable in insecure contexts
    }
  };

  const clients = useMemo(() => {
    const map = {};
    clientsList.forEach((c) => {
      map[c.name] = { ...c, jobs: 0, billed: 0, received: 0 };
    });
    work.forEach((w) => {
      map[w.client] = map[w.client] || { name: w.client, ref: w.ref || '', jobs: 0, billed: 0, received: 0 };
      if (!map[w.client].ref && w.ref) map[w.client].ref = w.ref;
      map[w.client].jobs += 1;
    });
    fees.forEach((f) => {
      map[f.client] = map[f.client] || { name: f.client, ref: f.ref || '', jobs: 0, billed: 0, received: 0 };
      if (!map[f.client].ref && f.ref) map[f.client].ref = f.ref;
      map[f.client].billed += f.billed;
      map[f.client].received += f.received;
    });
    return Object.values(map).sort((a, b) => a.name.localeCompare(b.name));
  }, [clientsList, work, fees]);

  const filteredClients = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) =>
      [c.ref, c.name, c.type, c.pan, c.gstin, c.tan, c.cin, c.contact, c.phone, c.email, c.itrForm, c.gstScheme]
        .some((v) => (v || '').toLowerCase().includes(q)),
    );
  }, [clients, query]);

  return (
    <main className="page page-wide">
      <section className="block">
        <div className="section-head">
          <div>
            <h2>Client List</h2>
            <p>All clients with current pending work and fees.</p>
          </div>
          <div className="search-box">
            <span className="material-symbols-outlined muted" aria-hidden="true">search</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ref, client, PAN, GSTIN, phone..."
              aria-label="Search clients"
            />
          </div>
        </div>
        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Ref No</th><th>Client</th><th>Type</th><th>PAN</th><th>GSTIN</th><th>Contact Person</th><th>Contact</th>
                <th>Pending Jobs</th>
                <th className="right">Billed</th><th className="right">Received</th><th className="right">Balance</th>
                {isAdmin && <th className="right">Action</th>}
              </tr>
            </thead>
            <tbody>
              {filteredClients.length === 0 && (
                <tr><td colSpan={isAdmin ? 12 : 11} className="empty-cell">{clients.length === 0 ? 'No clients yet.' : 'No matching clients.'}</td></tr>
              )}
              {filteredClients.map((c) => (
                <tr key={c.name}>
                  <td className="mono">{c.ref || '—'}</td>
                  <td><span className="client">{c.name}</span></td>
                  <td>{c.type || '—'}</td>
                  <td className="mono">{c.pan || '—'}</td>
                  <td className="mono">{c.gstin || '—'}</td>
                  <td>{c.contact || '—'}</td>
                  <td>
                    {c.phone || c.email ? (
                      <div className="contact-stack">
                        {c.phone && (
                          <button
                            type="button"
                            className="copy-chip"
                            title="Copy phone number"
                            onClick={() => copyValue(`${c.name}-phone`, c.phone)}
                          >
                            <span className="tabular">{c.phone}</span>
                            <span className="material-symbols-outlined" aria-hidden="true">
                              {copiedKey === `${c.name}-phone` ? 'check' : 'content_copy'}
                            </span>
                          </button>
                        )}
                        {c.email && (
                          <button
                            type="button"
                            className="copy-chip"
                            title="Copy email"
                            onClick={() => copyValue(`${c.name}-email`, c.email)}
                          >
                            <span>{c.email}</span>
                            <span className="material-symbols-outlined" aria-hidden="true">
                              {copiedKey === `${c.name}-email` ? 'check' : 'content_copy'}
                            </span>
                          </button>
                        )}
                      </div>
                    ) : '—'}
                  </td>
                  <td className="tabular">{c.jobs}</td>
                  <td className="right nowrap tabular">{inr(c.billed)}</td>
                  <td className="right nowrap tabular money-green">{inr(c.received)}</td>
                  <td className="right nowrap tabular money-balance">{inr(c.billed - c.received)}</td>
                  {isAdmin && (
                    <td className="right nowrap">
                        <button type="button" className="btn btn-secondary" title="Edit client details" data-tooltip="Edit client" onClick={() => openEdit(c)}>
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
          <form className="modal lg" style={{ maxWidth: 820 }} role="dialog" aria-modal="true" aria-label="Edit Client" onSubmit={saveEdit}>
            <div className="modal-head">
              <div>
                <h3>Edit Client</h3>
                <p>{editTarget.ref || editTarget.name}</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setEditTarget(null)} aria-label="Close">
                <span className="material-symbols-outlined" aria-hidden="true">close</span>
              </button>
            </div>
            <div className="form-grid">
              <div className="field span2">
                <label className="lg" htmlFor="editClientName">Client / Legal Name</label>
                <input id="editClientName" type="text" value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="field">
                <label className="lg" htmlFor="editClientType">Entity Type</label>
                <select id="editClientType" value={editForm.type} onChange={(e) => setEditForm((f) => ({ ...f, type: e.target.value }))}>
                  <option value="">Select type</option>
                  {CLIENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="lg" htmlFor="editClientDob">DOB / Date of Incorporation</label>
                <input id="editClientDob" type="date" className="tabular" value={editForm.dobOrIncorp} onChange={(e) => setEditForm((f) => ({ ...f, dobOrIncorp: e.target.value }))} />
              </div>
              <div className="field">
                <label className="lg" htmlFor="editClientContact">Contact Person / Signatory</label>
                <input id="editClientContact" type="text" value={editForm.contact} onChange={(e) => setEditForm((f) => ({ ...f, contact: e.target.value }))} />
              </div>
              <div className="field">
                <label className="lg" htmlFor="editClientPhone">Mobile Number (10 digits)</label>
                <input id="editClientPhone" type="tel" maxLength={10} className="tabular" value={editForm.phone} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))} />
              </div>
              <div className="field">
                <label className="lg" htmlFor="editClientEmail">Email Address</label>
                <input id="editClientEmail" type="email" value={editForm.email} onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="field">
                <label className="lg" htmlFor="editClientAddress">City / Address</label>
                <input id="editClientAddress" type="text" value={editForm.address} onChange={(e) => setEditForm((f) => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="field">
                <label className="lg" htmlFor="editClientPan">PAN</label>
                <input id="editClientPan" type="text" maxLength={10} className="mono" value={editForm.pan} onChange={(e) => setEditForm((f) => ({ ...f, pan: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) }))} />
              </div>
              <div className="field">
                <label className="lg" htmlFor="editClientGstin">GSTIN</label>
                <input id="editClientGstin" type="text" maxLength={15} className="mono" value={editForm.gstin} onChange={(e) => setEditForm((f) => ({ ...f, gstin: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 15) }))} />
              </div>
              <div className="field">
                <label className="lg" htmlFor="editClientTan">TAN (for TDS)</label>
                <input id="editClientTan" type="text" maxLength={10} className="mono" value={editForm.tan} onChange={(e) => setEditForm((f) => ({ ...f, tan: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) }))} />
              </div>
              <div className="field">
                <label className="lg" htmlFor="editClientAadhaar">Aadhaar (12 digits)</label>
                <input id="editClientAadhaar" type="tel" maxLength={12} className="mono tabular" value={editForm.aadhaar} onChange={(e) => setEditForm((f) => ({ ...f, aadhaar: e.target.value.replace(/\D/g, '').slice(0, 12) }))} />
              </div>
              <div className="field span2">
                <label className="lg" htmlFor="editClientCin">CIN / LLPIN</label>
                <input id="editClientCin" type="text" maxLength={21} className="mono" value={editForm.cin} onChange={(e) => setEditForm((f) => ({ ...f, cin: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 21) }))} />
              </div>
              <div className="field">
                <label className="lg" htmlFor="editClientItr">Applicable ITR Form</label>
                <select id="editClientItr" value={editForm.itrForm} onChange={(e) => setEditForm((f) => ({ ...f, itrForm: e.target.value }))}>
                  <option value="">Select ITR form</option>
                  {ITR_FORMS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="lg" htmlFor="editClientGstScheme">GST Filing Scheme</label>
                <select id="editClientGstScheme" value={editForm.gstScheme} onChange={(e) => setEditForm((f) => ({ ...f, gstScheme: e.target.value }))}>
                  <option value="">Select GST scheme</option>
                  {GST_SCHEMES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="field span2">
                <label className="lg" htmlFor="editClientNotes">Compliance / Bank / Portal Notes</label>
                <input id="editClientNotes" type="text" value={editForm.notes} onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            {editError && <p className="form-error">{editError}</p>}
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setEditTarget(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Changes'}</button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
