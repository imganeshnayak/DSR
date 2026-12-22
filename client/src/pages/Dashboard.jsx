import { useMemo, useState } from 'react';
import { CompleteModal, DelayReasonModal } from '../components/Modals.jsx';
import { JOB_TYPE_FILTERS } from '../constants/options.js';
import { inr } from '../utils/format.js';

function KpiCard({ label, icon, iconClass, value, sub, subClass = '', valueClass = '' }) {
  return (
    <article className="kpi">
      <div className="kpi-head">
        <h2>{label}</h2>
        <span className={`material-symbols-outlined ${iconClass}`} aria-hidden="true">{icon}</span>
      </div>
      <div>
        <p className={`value tabular ${valueClass}`}>{value}</p>
        <p className={`sub ${subClass}`}>{sub}</p>
      </div>
    </article>
  );
}

function statusPill(w) {
  if (w.status === 'Waiting for Client') return 'pill-warning';
  return w.urgent ? 'pill-error' : 'pill-status';
}

export default function Dashboard({ work, fees, modes, completed, staffList, clientsList, onCompleteWork, onToggleChecklist, onUpdateDelayReason }) {
  const [staff, setStaff] = useState('all');
  const [client, setClient] = useState('all');
  const [jobType, setJobType] = useState('all');
  const [due, setDue] = useState('all');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [completeTarget, setCompleteTarget] = useState(null);
  const [delayTarget, setDelayTarget] = useState(null);

  const clients = useMemo(
    () => [...new Set([...clientsList.map((c) => c.name), ...work.map((w) => w.client)])].sort(),
    [clientsList, work],
  );

  const visibleWork = work.filter((w) =>
    (staff === 'all' || w.staffKey === staff) &&
    (client === 'all' || w.client === client) &&
    (jobType === 'all' || w.jobType === jobType) &&
    (due === 'all' || w.group === due) &&
    (!urgentOnly || w.urgent),
  );

  const groupedWork = useMemo(() => {
    const sorted = [...visibleWork].sort((a, b) => (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31'));
    const map = new Map();
    sorted.forEach((w) => {
      if (!map.has(w.client)) map.set(w.client, []);
      map.get(w.client).push(w);
    });
    return [...map.entries()].map(([clientName, items]) => ({ clientName, items }));
  }, [visibleWork]);

  const urgentCount = work.filter((w) => w.urgent).length;
  const pendingFees = fees.reduce((s, f) => s + (f.billed - f.received), 0);
  const receivedTotal = Object.values(modes).reduce((a, b) => a + b, 0);

  const staffSummary = staffList.map((s) => {
    const mine = work.filter((w) => w.staffKey === s.key);
    const overdue = mine.filter((w) => w.dueLabel.includes('Overdue')).length;
    const week = mine.filter((w) => w.dueLabel.includes('This Week')).length;
    let warn = '';
    if (overdue && week) warn = `${overdue + week} Overdue / Due This Week`;
    else if (overdue) warn = `${overdue} Overdue`;
    else if (week) warn = `${week} Due This Week`;
    return { ...s, count: mine.length, warn };
  });

  return (
    <main className="page">
      <section className="kpis" aria-label="Key office metrics">
        <KpiCard
          label="PENDING WORK" icon="pending_actions" iconClass="ic-primary"
          value={work.length}
          sub={`${urgentCount} Overdue / Due This Week`} subClass={urgentCount ? 'red' : ''}
        />
        <KpiCard
          label="COMPLETED THIS MONTH" icon="task_alt" iconClass="ic-success"
          value={completed} sub="December 2026 filings & audits"
        />
        <KpiCard
          label="FEES PENDING (₹)" icon="account_balance_wallet" iconClass="ic-warning"
          value={inr(pendingFees)} sub={`Across ${fees.length} client bills`}
        />
        <KpiCard
          label="FEES RECEIVED (DEC)" icon="payments" iconClass="ic-success"
          value={inr(receivedTotal)} sub="Cash • Bank • UPI • Transfer" valueClass="green"
        />
      </section>

      <section>
        <div className="section-head">
          <div>
            <h2>Pending Work List</h2>
            <p>Overdue and due-this-week jobs are highlighted in red. Click Mark Complete to update status and check pending fees.</p>
          </div>
          <label className="urgent-toggle">
            <input type="checkbox" checked={urgentOnly} onChange={(e) => setUrgentOnly(e.target.checked)} />
            Show Overdue / Due This Week Only
          </label>
        </div>

        <div className="filters-card">
          <div className="filters" style={{ marginTop: 0 }}>
            <div className="field">
              <label htmlFor="filterStaff">Assigned Staff</label>
              <select id="filterStaff" value={staff} onChange={(e) => setStaff(e.target.value)}>
                <option value="all">All Staff</option>
                {staffList.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="filterClient">Client</label>
              <select id="filterClient" value={client} onChange={(e) => setClient(e.target.value)}>
                <option value="all">All Clients</option>
                {clients.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="filterJobType">Job Type</label>
              <select id="filterJobType" value={jobType} onChange={(e) => setJobType(e.target.value)}>
                <option value="all">All Job Types</option>
                {JOB_TYPE_FILTERS.map((j) => <option key={j.value} value={j.value}>{j.label}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="filterDue">Due Date</label>
              <select id="filterDue" value={due} onChange={(e) => setDue(e.target.value)}>
                <option value="all">All Due Dates</option>
                <option value="urgent">Overdue &amp; This Week</option>
                <option value="jan">January 2027</option>
              </select>
            </div>
          </div>

          <div className="table-card">
            <table>
              <thead>
                <tr>
                  <th>Ref No</th><th>Client</th><th>Job</th><th>Due</th><th>Assigned</th><th>Status</th>
                  <th className="right">Action</th>
                </tr>
              </thead>
              <tbody>
                {visibleWork.length === 0 && (
                  <tr><td colSpan="7" className="empty-cell">No pending work matches these filters.</td></tr>
                )}
                {groupedWork.map(({ clientName, items }) =>
                  items.map((w, idx) => (
                    <tr key={w._id || `${w.ref}-${w.job}-${idx}`} className={w.urgent ? 'urgent' : undefined}>
                      <td className="nowrap mono">{w.ref}</td>
                      {idx === 0 && (
                        <td rowSpan={items.length} className={items.length > 1 ? 'client-span-cell' : undefined}>
                          <span className="client">{clientName}</span>
                          {items.length > 1 && <span className="sub">{items.length} pending jobs</span>}
                        </td>
                      )}
                      <td>
                        <span className="job">{w.job}</span>
                        {w.repeat?.frequency && <span className="sub">Repeat {w.repeat.frequency}</span>}
                        {Array.isArray(w.checklist) && w.checklist.length > 0 ? (
                          <div className="work-checklist">
                            {w.checklist.map((step, sIdx) => {
                              const label = typeof step === 'string' ? step : step.label;
                              const done = typeof step === 'string' ? false : Boolean(step.done);
                              return (
                                <label key={`${w._id || w.ref}-${sIdx}`} className={`work-step${done ? ' done' : ''}`}>
                                  <input
                                    type="checkbox"
                                    checked={done}
                                    onChange={(e) => onToggleChecklist?.(w, sIdx, e.target.checked)}
                                  />
                                  <span>{label}</span>
                                </label>
                              );
                            })}
                          </div>
                        ) : (
                          w.sub && <span className="sub">{w.sub}</span>
                        )}
                      </td>
                      <td>
                        <span className={w.urgent ? 'due-hot tabular' : 'nowrap tabular'}>{w.dueLabel}</span>
                        {w.dueLabel?.includes('Overdue') && (
                          <div style={{ marginTop: 4 }}>
                            {w.delayReason && <span className="sub" style={{ marginTop: 0 }}>Delay: {w.delayReason}</span>}
                            <button
                              type="button"
                              className="delay-link"
                              onClick={() => setDelayTarget(w)}
                            >
                              {w.delayReason ? 'Edit delay note' : '+ Add delay note'}
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="nowrap">{w.staffLabel}</td>
                      <td className="nowrap"><span className={`pill ${statusPill(w)}`}>{w.status}</span></td>
                      <td className="right nowrap">
                        <button type="button" className="btn btn-primary" onClick={() => setCompleteTarget(w)}>
                          Mark Complete
                        </button>
                      </td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="summaries" aria-label="Staff and fee mode summaries">
        <article className="summary-card">
          <div className="summary-head">
            <div>
              <h2>Staff-wise Pending Work</h2>
              <p>Current active workload per team member</p>
            </div>
            <span className="material-symbols-outlined ic-primary" aria-hidden="true">group</span>
          </div>
          <div className="summary-rows">
            {staffSummary.map((s) => (
              <div className="summary-row" key={s.key}>
                <div>
                  <p className="name">{s.label}</p>
                  {s.warn && <p className="warn">{s.warn}</p>}
                </div>
                <span className="count tabular">{s.count} job{s.count === 1 ? '' : 's'}</span>
              </div>
            ))}
          </div>
          <footer className="summary-foot">
            <span className="muted">Total Pending Across Staff</span>
            <span className="total tabular">{work.length} jobs</span>
          </footer>
        </article>

        <article className="summary-card">
          <div className="summary-head">
            <div>
              <h2>Fees Received This Month by Mode</h2>
              <p>December 2026 collections</p>
            </div>
            <span className="material-symbols-outlined ic-success" aria-hidden="true">receipt_long</span>
          </div>
          <div className="summary-rows">
            {Object.entries(modes).map(([mode, amount]) => (
              <div className="summary-row" key={mode}>
                <span style={{ fontSize: 16 }}>{mode}</span>
                <span className="amount tabular">{inr(amount)}</span>
              </div>
            ))}
          </div>
          <footer className="summary-foot">
            <span style={{ fontWeight: 700 }}>Total Received (Dec 2026)</span>
            <span className="total green tabular">{inr(receivedTotal)}</span>
          </footer>
        </article>
      </section>

      {completeTarget && (
        <CompleteModal
          work={completeTarget}
          onClose={() => setCompleteTarget(null)}
          onConfirm={(item, delayReason) => { onCompleteWork(item, delayReason); setCompleteTarget(null); }}
        />
      )}
      {delayTarget && (
        <DelayReasonModal
          work={delayTarget}
          onClose={() => setDelayTarget(null)}
          onSave={onUpdateDelayReason}
        />
      )}
    </main>
  );
}
