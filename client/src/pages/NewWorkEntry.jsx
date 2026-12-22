import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { NEW_WORK_JOB_TYPES } from '../constants/options.js';

const STATUSES = ['Pending', 'In Progress', 'Waiting for Client'];
const FREQUENCIES = ['Monthly', 'Quarterly', 'Yearly'];
const DAY_OPTIONS = [
  ...Array.from({ length: 28 }, (_, i) => {
    const d = i + 1;
    const mod100 = d % 100;
    const suffix = mod100 >= 11 && mod100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[d % 10] || 'th');
    return { value: String(d), label: `${d}${suffix} of the month` };
  }),
  { value: 'last', label: 'Last day of month' },
];
const DEFAULT_CHECKLIST_BY_JOB = {
  'GST Filing': ['GSTR-1 Filing', 'GSTR-3B Filing'],
  'Income Tax Return': ['Computation of Income', 'ITR Filing & Verification'],
  'TDS Return': ['Form 24Q / 26Q Preparation', 'TRACES Return Filing'],
  'Income Tax Audit': ['Books & Bank Verification', 'Form 3CD & 3CA/3CB Filing'],
  'ROC Annual Filing': ['AOC-4 Filing', 'MGT-7 / Form 8 & 11 Filing'],
  'Other Advisory': [],
};

export default function NewWorkEntry({ staffList, clientsList, onSave }) {
  const [client, setClient] = useState(clientsList[0]?.name || '');
  const [clientQuery, setClientQuery] = useState(clientsList[0]?.name || '');
  const [clientOpen, setClientOpen] = useState(false);
  const clientBoxRef = useRef(null);
  const [jobType, setJobType] = useState(NEW_WORK_JOB_TYPES[0]);
  const [status, setStatus] = useState('Pending');
  const [description, setDescription] = useState('');
  const [staffLabel, setStaffLabel] = useState(staffList[0]?.label || '');
  const [dueDate, setDueDate] = useState('');
  const [fee, setFee] = useState('');
  const [repeatEnabled, setRepeatEnabled] = useState(true);
  const [frequency, setFrequency] = useState(FREQUENCIES[0]);
  const [createDay, setCreateDay] = useState('1');
  const [dueDay, setDueDay] = useState('20');
  const [endDate, setEndDate] = useState('');
  const [checklist, setChecklist] = useState(DEFAULT_CHECKLIST_BY_JOB[NEW_WORK_JOB_TYPES[0]] || []);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!staffLabel && staffList[0]?.label) setStaffLabel(staffList[0].label);
  }, [staffList, staffLabel]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (clientBoxRef.current && !clientBoxRef.current.contains(e.target)) {
        setClientOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const filteredClients = useMemo(() => {
    const q = clientQuery.trim().toLowerCase();
    if (!q) return clientsList;
    return clientsList.filter((c) =>
      [c.name, c.type, c.phone].some((v) => (v || '').toLowerCase().includes(q)),
    );
  }, [clientsList, clientQuery]);

  const selectedClient = clientsList.find((c) => c.name.toLowerCase() === (client || clientQuery).trim().toLowerCase());

  const selectClient = (name) => {
    setClient(name);
    setClientQuery(name);
    setClientOpen(false);
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const matched = clientsList.find((c) => c.name.toLowerCase() === (client || clientQuery).trim().toLowerCase());
    if (!matched) return setError('Please select a valid client from Client List.');
    if (!dueDate) return setError('Please pick a due date.');
    setSaving(true);
    try {
      await onSave({
        client: matched.name, jobType, status, description, staffLabel, dueDate,
        fee: Number(fee) || 0,
        repeat: repeatEnabled ? { frequency, createDay, dueDay, endDate } : null,
        checklist: checklist.map((s) => s.trim()).filter(Boolean),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="entry-topbar">
        <div className="entry-topbar-inner">
          <div className="entry-head-left">
            <Link to="/" className="btn btn-low">
              <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
              Back to Dashboard
            </Link>
            <div>
              <h1>New Work Entry</h1>
              <p>BVC &amp; Co., Chartered Accountants • Udupi</p>
            </div>
          </div>
          <div className="auto-ref">
            <span style={{ fontSize: 12, fontWeight: 700 }}>Client Ref No:</span>
            <span className="mono" style={{ fontWeight: 700 }}>{selectedClient?.ref || 'Select a client'}</span>
          </div>
        </div>
      </div>
      <main className="entry-page">
        <form className="entry-form" onSubmit={submit}>
          <section className="form-section">
            <header className="form-section-head">
              <div>
                <h2>1. Client &amp; Job Details</h2>
                <p>Pick the client from Client List and choose the type of work.</p>
              </div>
            </header>
            <div className="grid2">
              <div className="field span2" ref={clientBoxRef}>
                <label htmlFor="workClient">Client (from Client List)</label>
                <div className="combobox">
                  <input
                    id="workClient"
                    type="text"
                    role="combobox"
                    aria-expanded={clientOpen}
                    aria-autocomplete="list"
                    value={clientQuery}
                    placeholder="Type to search client by name, type, or phone..."
                    onFocus={() => setClientOpen(true)}
                    onChange={(e) => {
                      setClientQuery(e.target.value);
                      setClient('');
                      setClientOpen(true);
                    }}
                  />
                  {clientOpen && (
                    <ul className="combobox-menu" role="listbox">
                      {filteredClients.length === 0 && (
                        <li className="combobox-empty">
                          {clientsList.length === 0 ? 'No clients in Client List yet.' : 'No matching clients.'}
                        </li>
                      )}
                      {filteredClients.map((c) => (
                        <li key={c.name}>
                          <button
                            type="button"
                            className={`combobox-item${client === c.name ? ' selected' : ''}`}
                            onClick={() => selectClient(c.name)}
                          >
                            <span>{c.name}</span>
                            {(c.type || c.phone) && (
                              <span className="combobox-meta">{[c.type, c.phone].filter(Boolean).join(' • ')}</span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              <div className="field">
                <label htmlFor="workJobType">Job Type</label>
                <select
                  id="workJobType"
                  value={jobType}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    setJobType(nextType);
                    setChecklist(DEFAULT_CHECKLIST_BY_JOB[nextType] ? [...DEFAULT_CHECKLIST_BY_JOB[nextType]] : []);
                  }}
                >
                  {NEW_WORK_JOB_TYPES.map((j) => <option key={j}>{j}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="workStatus">Initial Status</label>
                <select id="workStatus" value={status} onChange={(e) => setStatus(e.target.value)}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s === 'Pending' ? 'Pending (Default)' : s}</option>
                  ))}
                </select>
              </div>
              <div className="field span2">
                <label htmlFor="workDesc">Work Description</label>
                <input
                  id="workDesc" type="text" value={description} placeholder="e.g. GST filing for Dec-26, Tax Audit FY25-26"
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </div>
          </section>

          <section className="form-section">
            <header className="form-section-head">
              <div>
                <h2>2. Assignment, Due Date &amp; Fee</h2>
                <p>Fees are tracked separately from work completion.</p>
              </div>
            </header>
            <div className="grid3">
              <div className="field">
                <label htmlFor="workStaff">Assigned Staff</label>
                <select id="workStaff" value={staffLabel} onChange={(e) => setStaffLabel(e.target.value)}>
                  {staffList.map((s) => <option key={s.key} value={s.label}>{s.label}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="workDue">Due Date</label>
                <input
                  id="workDue" type="date" value={dueDate} className="tabular"
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="workFee">Fee Amount (₹)</label>
                <input
                  id="workFee" type="number" min="0" value={fee} className="tabular"
                  onChange={(e) => setFee(e.target.value)}
                />
              </div>
            </div>
          </section>

          <section className="form-section">
            <header className="form-section-head row">
              <div>
                <h2>3. Repeat Schedule (Recurring Job)</h2>
                <p>Automatically creates the next cycle in Pending on the repeat date.</p>
              </div>
              <label className="check-pill">
                <input
                  type="checkbox" checked={repeatEnabled}
                  onChange={(e) => setRepeatEnabled(e.target.checked)}
                />
                Repeat Job
              </label>
            </header>
            {repeatEnabled && (
              <div className="grid2 repeat-options">
                <div className="field">
                  <label htmlFor="repeatFreq">Frequency</label>
                  <select id="repeatFreq" value={frequency} onChange={(e) => setFrequency(e.target.value)}>
                    {FREQUENCIES.map((f) => <option key={f}>{f}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="repeatCreateDay">Appears in Pending On (Day)</label>
                  <select id="repeatCreateDay" value={createDay} onChange={(e) => setCreateDay(e.target.value)}>
                    {DAY_OPTIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="repeatDueDay">Cycle Due Day</label>
                  <select id="repeatDueDay" value={dueDay} onChange={(e) => setDueDay(e.target.value)}>
                    {DAY_OPTIONS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="repeatEndDate">End Date (Optional)</label>
                  <input
                    id="repeatEndDate"
                    type="date"
                    value={endDate}
                    className="tabular"
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>
            )}
          </section>

          <section className="form-section">
            <header className="form-section-head row">
              <div>
                <h2>4. Checklist Inside Job (Optional)</h2>
                <p>Job stays Pending until all checklist steps (e.g. GSTR-1 and GSTR-3B) are done.</p>
              </div>
              <button
                type="button" className="btn btn-low btn-low-primary"
                onClick={() => setChecklist((items) => [...items, ''])}
              >
                <span className="material-symbols-outlined" aria-hidden="true">add</span>
                Add Step
              </button>
            </header>
            <div className="checklist">
              {checklist.map((item, i) => (
                <div className="check-item" key={i}>
                  <span className="material-symbols-outlined muted" aria-hidden="true">check_box_outline_blank</span>
                  <input
                    type="text" value={item} placeholder="Enter checklist step..."
                    onChange={(e) => setChecklist((items) => items.map((v, j) => (j === i ? e.target.value : v)))}
                  />
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Remove checklist step"
                    onClick={() => setChecklist((items) => items.filter((_, j) => j !== i))}
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">close</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          {error && <p className="form-error">{error}</p>}

          <div className="entry-actions" style={{ justifyContent: 'center' }}>
            <Link to="/" className="btn btn-ghost" style={{ minHeight: 44 }}>Cancel</Link>
            <button type="submit" className="btn btn-primary" style={{ minHeight: 44 }} disabled={saving}>
              <span className="material-symbols-outlined" aria-hidden="true">check</span>
              {saving ? 'Saving...' : 'Save Work Entry'}
            </button>
          </div>
        </form>
      </main>
    </>
  );
}
