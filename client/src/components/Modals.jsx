import { useState } from 'react';
import { PAYMENT_MODES } from '../constants/options.js';
import { inr } from '../utils/format.js';

function Shell({ title, sub, size, onClose, children }) {
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal ${size}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <div>
            <h3>{title}</h3>
            {sub && <p>{sub}</p>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close dialog">
            <span className="material-symbols-outlined" aria-hidden="true">close</span>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function CompleteModal({ work, onClose, onConfirm }) {
  const checklist = Array.isArray(work.checklist) ? work.checklist : [];
  const pendingSteps = checklist.filter((s) => (typeof s === 'string' ? true : !s.done)).length;
  const isOverdue = work.dueLabel?.includes('Overdue');
  const [delayReason, setDelayReason] = useState(work.delayReason || '');

  return (
    <Shell
      title="Mark Work Complete"
      sub={`${work.ref} • ${work.client} — ${work.job}`}
      size="sm"
      onClose={onClose}
    >
      {checklist.length > 0 && (
        <div className="field">
          <span style={{ fontWeight: 700, fontSize: 13 }}>
            Checklist ({checklist.length - pendingSteps}/{checklist.length} done)
          </span>
          <div className="work-checklist">
            {checklist.map((step, i) => {
              const label = typeof step === 'string' ? step : step.label;
              const done = typeof step === 'string' ? false : Boolean(step.done);
              return (
                <span key={i} className={`work-step${done ? ' done' : ''}`}>
                  <span className="material-symbols-outlined" style={{ fontSize: 16 }} aria-hidden="true">
                    {done ? 'check_box' : 'check_box_outline_blank'}
                  </span>
                  <span>{label}</span>
                </span>
              );
            })}
          </div>
          {pendingSteps > 0 && (
            <p className="form-error" style={{ fontSize: 12 }}>
              {pendingSteps} checklist step{pendingSteps === 1 ? '' : 's'} still pending.
            </p>
          )}
        </div>
      )}
      {isOverdue && (
        <div className="field">
          <label className="lg" htmlFor="completeDelayReason">Reason for Delay (Optional)</label>
          <input
            id="completeDelayReason"
            type="text"
            value={delayReason}
            placeholder="e.g. Client submitted bank statements late"
            onChange={(e) => setDelayReason(e.target.value)}
          />
        </div>
      )}
      <div className="fee-box">
        <span style={{ fontWeight: 700 }}>Fee Pending for This Work</span>
        <span className="amount tabular">{inr(work.fee)}</span>
        <span>Work status and fee status are tracked separately. You can record payment now or later.</span>
      </div>
      <div className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onConfirm(work, isOverdue ? delayReason : undefined)}
        >
          Confirm Complete
        </button>
      </div>
    </Shell>
  );
}

export function DelayReasonModal({ work, onClose, onSave }) {
  const [reason, setReason] = useState(work.delayReason || '');

  const save = (e) => {
    e.preventDefault();
    onSave(work, reason);
    onClose();
  };

  return (
    <Shell
      title="Delay Reason (Optional)"
      sub={`${work.ref} • ${work.client} — ${work.job}`}
      size="sm"
      onClose={onClose}
    >
      <form onSubmit={save} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="field">
          <label className="lg" htmlFor="delayReasonInput">Description for Delay</label>
          <input
            id="delayReasonInput"
            type="text"
            value={reason}
            placeholder="e.g. Waiting for client GST portal OTP / documents"
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary">Save Note</button>
        </div>
      </form>
    </Shell>
  );
}

export function ReceiptModal({ fee, onClose, onSave }) {
  const balance = fee.billed - fee.received;
  const hasBilledSplit = (Number(fee.billedTax) || 0) > 0 || (Number(fee.billedFees) || 0) > 0;
  const defaultTax = hasBilledSplit ? Math.max(0, (Number(fee.billedTax) || 0) - (Number(fee.taxationAmount) || 0)) : balance;
  const defaultFees = hasBilledSplit ? Math.max(0, (Number(fee.billedFees) || 0) - (Number(fee.feesAmount) || 0)) : 0;
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [taxationAmount, setTaxationAmount] = useState(defaultTax);
  const [feesAmount, setFeesAmount] = useState(defaultFees);
  const [mode, setMode] = useState(PAYMENT_MODES[0].value);
  const [utr, setUtr] = useState('');
  const [error, setError] = useState('');

  const taxAmt = Number(taxationAmount) || 0;
  const feeAmt = Number(feesAmount) || 0;
  const totalAmt = taxAmt + feeAmt;
  const remaining = Math.max(0, balance - totalAmt);

  const save = () => {
    if (!totalAmt || totalAmt <= 0) return setError('Please enter a taxation or fees amount.');
    if (taxAmt < 0 || feeAmt < 0) return setError('Amounts cannot be negative.');
    if (totalAmt > balance) return setError(`Total amount exceeds balance of ${inr(balance)}.`);
    onSave(fee._id || fee.ref, totalAmt, mode, date, utr, { taxationAmount: taxAmt, feesAmount: feeAmt });
    onClose();
  };

  return (
    <Shell title="Record Fee Receipt" sub={`${fee.ref} • ${fee.client}`} size="sm" onClose={onClose}>
      <div className="field">
        <label className="lg" htmlFor="receiptDate">Receipt Date</label>
        <input id="receiptDate" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="field">
        <label className="lg" htmlFor="receiptTaxationAmount">Tax / GST Amount (₹)</label>
        <input
          id="receiptTaxationAmount" type="number" min="0" value={taxationAmount}
          onChange={(e) => setTaxationAmount(e.target.value)} className="tabular"
        />
      </div>
      <div className="field">
        <label className="lg" htmlFor="receiptFeesAmount">Fees Amount (₹)</label>
        <input
          id="receiptFeesAmount" type="number" min="0" value={feesAmount}
          onChange={(e) => setFeesAmount(e.target.value)} className="tabular"
        />
        <p className="preview tabular">Total received: {inr(totalAmt)} • Remaining balance: {inr(remaining)}</p>
      </div>
      <div className="field">
        <label className="lg" htmlFor="receiptMode">Payment Mode</label>
        <select id="receiptMode" value={mode} onChange={(e) => setMode(e.target.value)}>
          {PAYMENT_MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
      </div>
      <div className="field">
        <label className="lg" htmlFor="receiptRef">UTR / Reference No.</label>
        <input
          id="receiptRef" type="text" placeholder="e.g. UTR435190823" value={utr}
          onChange={(e) => setUtr(e.target.value)}
        />
      </div>
      {error && <p className="form-error">{error}</p>}
      <div className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={save}>Save Receipt</button>
      </div>
    </Shell>
  );
}

export function Toast({ text }) {
  if (!text) return null;
  return <div className="toast" role="status">{text}</div>;
}
