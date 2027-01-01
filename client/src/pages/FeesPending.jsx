import { useMemo, useState } from 'react';
import { ReceiptModal } from '../components/Modals.jsx';
import { inr } from '../utils/format.js';

export default function FeesPending({ user, fees, work = [], onRecordReceipt, onUpdateFee }) {
  const isAdmin = user?.role !== 'staff';
  const [receiptTarget, setReceiptTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ job: '', billedTax: 0, billedFees: 0, received: 0 });
  const [editError, setEditError] = useState('');
  const [saving, setSaving] = useState(false);

  const openEdit = (f) => {
    setEditTarget(f);
    const hasSplit = (Number(f.billedTax) || 0) > 0 || (Number(f.billedFees) || 0) > 0;
    setEditForm({
      job: f.job || '',
      billedTax: hasSplit ? (Number(f.billedTax) || 0) : 0,
      billedFees: hasSplit ? (Number(f.billedFees) || 0) : (Number(f.billed) || 0),
      received: f.received,
    });
    setEditError('');
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setEditError('');
    try {
      await onUpdateFee(editTarget, {
        job: editForm.job.trim(),
        billedTax: Number(editForm.billedTax) || 0,
        billedFees: Number(editForm.billedFees) || 0,
        received: Number(editForm.received) || 0,
      });
      setEditTarget(null);
    } catch (err) {
      setEditError(err?.message || 'Failed to update fee.');
    } finally {
      setSaving(false);
    }
  };

  const jobByRef = useMemo(
    () => Object.fromEntries(work.map((w) => [w.ref, w.job])),
    [work],
  );

  const groupedFees = useMemo(() => {
    const map = new Map();
    fees.forEach((f) => {
      if (!map.has(f.client)) map.set(f.client, []);
      map.get(f.client).push(f);
    });
    return [...map.entries()].map(([clientName, items]) => ({
      clientName,
      items,
      totalBalance: items.reduce((s, f) => s + (f.billed - f.received), 0),
    }));
  }, [fees]);

  return (
    <main className="page">
      <section className="block" aria-labelledby="fees-heading">
        <div className="section-head">
          <div>
            <h2 id="fees-heading">Fees Pending &amp; Receipt Entry</h2>
            <p>Part-payments and advances are allowed. Balance updates automatically when you record a receipt.</p>
          </div>
        </div>
        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Client</th><th>Ref No</th><th>Job</th>
                <th className="right">Billed</th><th className="right">Received</th><th className="right">Balance</th>
                <th className="right">Action</th>
              </tr>
            </thead>
            <tbody>
              {groupedFees.length === 0 && (
                <tr><td colSpan="7" className="empty-cell">All fees cleared.</td></tr>
              )}
              {groupedFees.map(({ clientName, items, totalBalance }) =>
                items.map((f, idx) => (
                  <tr key={f._id || `${f.ref}-${idx}`}>
                    {idx === 0 && (
                      <td rowSpan={items.length} className={items.length > 1 ? 'client-span-cell' : undefined}>
                        <span className="client">{clientName}</span>
                        {items.length > 1 && (
                          <span className="sub tabular">{items.length} bills • Total {inr(totalBalance)}</span>
                        )}
                      </td>
                    )}
                    <td className="nowrap mono">{f.ref}</td>
                    <td><span className="job">{f.job || jobByRef[f.ref] || '—'}</span></td>
                    <td className="right nowrap tabular">
                      {inr(f.billed)}
                      {((Number(f.billedTax) || 0) > 0 || (Number(f.billedFees) || 0) > 0) && (
                        <span className="sub">Tax {inr(f.billedTax || 0)} • Fees {inr(f.billedFees || 0)}</span>
                      )}
                    </td>
                    <td className={`right nowrap tabular ${f.received > 0 ? 'money-green' : 'money-zero'}`}>
                      {inr(f.received)}
                      {((Number(f.taxationAmount) || 0) > 0 || (Number(f.feesAmount) || 0) > 0) && (
                        <span className="sub">Tax {inr(f.taxationAmount || 0)} • Fees {inr(f.feesAmount || 0)}</span>
                      )}
                    </td>
                    <td className="right nowrap tabular money-balance">{inr(f.billed - f.received)}</td>
                    <td className="right nowrap">
                      <div style={{ display: 'inline-flex', gap: 8 }}>
                        {isAdmin && (
                          <button type="button" className="btn btn-ghost" title="Edit fee record" data-tooltip="Edit fee" onClick={() => openEdit(f)}>
                            Edit
                          </button>
                        )}
                        <button type="button" className="btn btn-secondary" title="Record payment receipt" data-tooltip="Record receipt" onClick={() => setReceiptTarget(f)}>
                          Record Receipt
                        </button>
                      </div>
                    </td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      </section>

      {receiptTarget && (
        <ReceiptModal
          fee={receiptTarget}
          onClose={() => setReceiptTarget(null)}
          onSave={onRecordReceipt}
        />
      )}

      {editTarget && (
        <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) setEditTarget(null); }}>
          <form className="modal sm" role="dialog" aria-modal="true" aria-label="Edit Fee" onSubmit={saveEdit}>
            <div className="modal-head">
              <div>
                <h3>Edit Fee</h3>
                <p>{editTarget.ref} • {editTarget.client}</p>
              </div>
              <button type="button" className="icon-btn" onClick={() => setEditTarget(null)} aria-label="Close">
                <span className="material-symbols-outlined" aria-hidden="true">close</span>
              </button>
            </div>
            <div className="field">
              <label className="lg" htmlFor="editFeeJob">Job</label>
              <input id="editFeeJob" type="text" value={editForm.job} onChange={(e) => setEditForm((f) => ({ ...f, job: e.target.value }))} />
            </div>
            <div className="field">
              <label className="lg" htmlFor="editFeeBilledTax">Tax / GST Billed (₹)</label>
              <input id="editFeeBilledTax" type="number" min="0" className="tabular" value={editForm.billedTax} onChange={(e) => setEditForm((f) => ({ ...f, billedTax: e.target.value }))} />
            </div>
            <div className="field">
              <label className="lg" htmlFor="editFeeBilledFees">Fees Billed (₹)</label>
              <input id="editFeeBilledFees" type="number" min="0" className="tabular" value={editForm.billedFees} onChange={(e) => setEditForm((f) => ({ ...f, billedFees: e.target.value }))} />
              <p className="preview tabular">Total billed: {inr((Number(editForm.billedTax) || 0) + (Number(editForm.billedFees) || 0))}</p>
            </div>
            <div className="field">
              <label className="lg" htmlFor="editFeeReceived">Received (₹)</label>
              <input id="editFeeReceived" type="number" min="0" className="tabular" value={editForm.received} onChange={(e) => setEditForm((f) => ({ ...f, received: e.target.value }))} />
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
