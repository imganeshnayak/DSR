import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { NEW_WORK_JOB_TYPES } from '../constants/options.js';

const STATUSES = ['Pending', 'In Progress', 'Waiting for Client'];
const FREQUENCIES = ['Monthly', 'Quarterly', 'Yearly'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const QUARTER_CYCLES = [
  { value: '1,4,7,10', label: 'Jan, Apr, Jul, Oct' },
  { value: '2,5,8,11', label: 'Feb, May, Aug, Nov' },
  { value: '3,6,9,12', label: 'Mar, Jun, Sep, Dec' },
];
const DAY_OPTIONS = [
  ...Array.from({ length: 28 }, (_, i) => {
    const d = i + 1;
    const mod100 = d % 100;
    const suffix = mod100 >= 11 && mod100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[d % 10] || 'th');
    return { value: String(d), label: `${d}${suffix} of the month` };
  }),
  { value: 'last', label: 'Last day of month' },
];

export default function NewWorkEntry({ user, staffList, clientsList, onSave }) {
  const assignableStaff = useMemo(() => {
    if (user?.role === 'staff' || !user?.name) return staffList;
    const adminLabel = `${user.name} (Admin)`;
    const exists = staffList.some((s) => s.label.toLowerCase().includes(user.name.toLowerCase()));
    return exists ? staffList : [{ key: 'admin-self', label: adminLabel }, ...staffList];
  }, [staffList, user]);

  const [client, setClient] = useState('');
  const [clientQuery, setClientQuery] = useState('');
  const [clientOpen, setClientOpen] = useState(false);
  const clientBoxRef = useRef(null);
  const [jobType, setJobType] = useState(NEW_WORK_JOB_TYPES[0]);
  const [status, setStatus] = useState('Pending');
  const [description, setDescription] = useState('');
  const [staffLabel, setStaffLabel] = useState(assignableStaff[0]?.label || '');
  const [dueDate, setDueDate] = useState('');
  const [taxAmount, setTaxAmount] = useState('');
  const [feesAmount, setFeesAmount] = useState('');
  const [repeatEnabled, setRepeatEnabled] = useState(true);
  const [frequency, setFrequency] = useState(FREQUENCIES[0]);
  const [quarterCycle, setQuarterCycle] = useState(QUARTER_CYCLES[0].value);
  const [yearlyMonth, setYearlyMonth] = useState('7');
  const [createDay, setCreateDay] = useState('1');
  const [dueDay, setDueDay] = useState('20');
  const [endDate, setEndDate] = useState('');
  const [checklist, setChecklist] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!staffLabel && assignableStaff[0]?.label) setStaffLabel(assignableStaff[0].label);
  }, [assignableStaff, staffLabel]);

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
    const repeatMonths = frequency === 'Quarterly'
      ? quarterCycle.split(',').map(Number)
      : frequency === 'Yearly'
        ? [Number(yearlyMonth)]
        : [];
    const taxNum = Math.max(0, Number(taxAmount) || 0);
    const feesNum = Math.max(0, Number(feesAmount) || 0);
    try {
      await onSave({
        client: matched.name, jobType, status, description, staffLabel, dueDate,
        fee: taxNum + feesNum,
        taxAmount: taxNum,
        feesAmount: feesNum,
        repeat: repeatEnabled ? { frequency, months: repeatMonths, createDay, dueDay, endDate } : null,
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
                  onChange={(e) => setJobType(e.target.value)}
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
            <div className="grid2">
              <div className="field">
                <label htmlFor="workStaff">Assigned Staff</label>
                <select id="workStaff" value={staffLabel} onChange={(e) => setStaffLabel(e.target.value)}>
                  {assignableStaff.map((s) => <option key={s.key} value={s.label}>{s.label}</option>)}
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
                <label htmlFor="workTaxAmount">Tax / GST Amount (₹)</label>
                <input
                  id="workTaxAmount" type="number" min="0" value={taxAmount} placeholder="0" className="tabular"
                  onChange={(e) => setTaxAmount(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="workFeesAmount">Fees Amount (₹)</label>
                <input
                  id="workFeesAmount" type="number" min="0" value={feesAmount} placeholder="0" className="tabular"
                  onChange={(e) => setFeesAmount(e.target.value)}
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
                {frequency === 'Quarterly' && (
                  <div className="field">
                    <label htmlFor="repeatQuarterCycle">Quarter Cycle (Months)</label>
                    <select id="repeatQuarterCycle" value={quarterCycle} onChange={(e) => setQuarterCycle(e.target.value)}>
                      {QUARTER_CYCLES.map((q) => <option key={q.value} value={q.value}>{q.label}</option>)}
                    </select>
                  </div>
                )}
                {frequency === 'Yearly' && (
                  <div className="field">
                    <label htmlFor="repeatYearlyMonth">Repeat Month</label>
                    <select id="repeatYearlyMonth" value={yearlyMonth} onChange={(e) => setYearlyMonth(e.target.value)}>
                      {MONTH_NAMES.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}
                    </select>
                  </div>
                )}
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
