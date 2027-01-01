import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CompleteModal, DelayReasonModal } from '../components/Modals.jsx';
import { JOB_TYPE_FILTERS } from '../constants/options.js';
import { fetchCompletedWorkApi } from '../services/api.js';
import { inr } from '../utils/format.js';

function KpiCard({ label, icon, iconClass, accentClass = '', value, sub, subClass = '', valueClass = '', onClick }) {
  return (
    <article
      className={`kpi ${accentClass}${onClick ? ' kpi-clickable' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
    >
      <div className="kpi-head">
        <span className={`kpi-icon-badge ${iconClass}`} aria-hidden="true">
          <span className="material-symbols-outlined">{icon}</span>
        </span>
      </div>
      <div>
        <h2>{label}</h2>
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

export default function Dashboard({ user, work, fees, modes, completed, staffList, clientsList, searchQuery = '', onCompleteWork, onToggleChecklist, onUpdateDelayReason }) {
  const navigate = useNavigate();
  const isAdmin = user?.role !== 'staff';
  const [staff, setStaff] = useState('all');
  const [client, setClient] = useState('all');
  const [jobType, setJobType] = useState('all');
  const [due, setDue] = useState('all');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [workView, setWorkView] = useState('pending');
  const [completedItems, setCompletedItems] = useState([]);
  const [completedLoading, setCompletedLoading] = useState(false);
  const [completeTarget, setCompleteTarget] = useState(null);
  const [delayTarget, setDelayTarget] = useState(null);

  useEffect(() => {
    if (workView !== 'completed') return;
    let active = true;
    setCompletedLoading(true);
    fetchCompletedWorkApi()
      .then((data) => {
        if (active && Array.isArray(data.work)) setCompletedItems(data.work);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCompletedLoading(false);
      });
    return () => { active = false; };
  }, [workView, completed]);

  const showList = (view) => {
    setWorkView(view);
    document.getElementById('pending-work')?.scrollIntoView({ behavior: 'smooth' });
  };

  const clients = useMemo(
    () => [...new Set([...clientsList.map((c) => c.name), ...work.map((w) => w.client)])].sort(),
    [clientsList, work],
  );

  const q = searchQuery.trim().toLowerCase();
  const visibleWork = work.filter((w) =>
    (staff === 'all' || w.staffKey === staff) &&
    (client === 'all' || w.client === client) &&
    (jobType === 'all' || w.jobType === jobType) &&
    (due === 'all' || w.group === due) &&
    (!urgentOnly || w.urgent) &&
    (!q ||
      (w.client || '').toLowerCase().includes(q) ||
      (w.job || '').toLowerCase().includes(q) ||
      (w.ref || '').toLowerCase().includes(q)),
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
          label="Pending Work" icon="pending_actions" iconClass="ic-primary" accentClass="kpi-indigo"
          value={work.length}
          sub={`${urgentCount} Overdue / Due This Week`} subClass="kpi-pill-blue"
          onClick={() => showList('pending')}
        />
        <KpiCard
          label="Completed This Month" icon="task_alt" iconClass="ic-success" accentClass="kpi-green"
          value={completed} sub="Click to view completed list"
          onClick={() => showList('completed')}
        />
        {isAdmin && (
          <>
            <KpiCard
              label="Fees Pending (₹)" icon="account_balance_wallet" iconClass="ic-warning" accentClass="kpi-amber"
              value={inr(pendingFees)} sub={`Across ${fees.length} client bills`}
            />
            <KpiCard
              label="Fees Received (Dec)" icon="payments" iconClass="ic-teal" accentClass="kpi-teal"
              value={inr(receivedTotal)} sub="Cash • Bank • UPI • Transfer"
            />
          </>
        )}
      </section>

      <section id="pending-work" className="work-section-card">
        <div className="section-head">
          <div>
            <h2>{workView === 'pending' ? 'Pending Work List' : 'Completed Work List'}</h2>
            <p>
              {workView === 'pending'
                ? 'Overdue and due-this-week jobs are highlighted in red. Click Mark Complete to update status and check pending fees.'
                : 'All completed filings, audits, and tasks with completion dates and delay notes.'}
            </p>
          </div>
          <div style={{ display: 'inline-flex', gap: 8 }}>
            <button
              type="button"
              className={`btn ${workView === 'pending' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setWorkView('pending')}
            >
              Pending ({work.length})
            </button>
            <button
              type="button"
              className={`btn ${workView === 'completed' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setWorkView('completed')}
            >
              Completed ({completed})
            </button>
          </div>
        </div>

        {workView === 'completed' ? (
          <div className="table-card">
            <table>
              <thead>
                <tr>
                  <th>Ref No</th><th>Client</th><th>Job</th><th>Assigned</th><th>Due Date</th>
                  <th>Completed On</th><th>Completed By</th><th>Delay Note</th><th className="right">Fee</th>
                </tr>
              </thead>
              <tbody>
                {completedLoading && (
                  <tr><td colSpan="9" className="empty-cell">Loading completed work...</td></tr>
                )}
                {!completedLoading && completedItems.length === 0 && (
                  <tr><td colSpan="9" className="empty-cell">No completed work yet.</td></tr>
                )}
                {!completedLoading && completedItems.map((w, i) => (
                  <tr key={w._id || `${w.ref}-${i}`}>
                    <td className="nowrap mono">{w.ref}</td>
                    <td><span className="client">{w.client}</span></td>
                    <td><span className="job">{w.job}</span></td>
                    <td className="nowrap">{w.staffLabel || '—'}</td>
                    <td className="nowrap tabular">{w.dueDate || '—'}</td>
                    <td className="nowrap tabular">
                      {w.completedAt ? new Date(w.completedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td className="nowrap">{w.completedBy || '—'}</td>
                    <td>{w.delayReason || '—'}</td>
                    <td className="right nowrap tabular">{inr(Number(w.fee) || 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
        <>
        <div className="filters-toolbar">
          <div className="filters-inline">
            <select id="filterStaff" aria-label="Assigned Staff" value={staff} onChange={(e) => setStaff(e.target.value)}>
              <option value="all">All Staff</option>
              {staffList.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
            <select id="filterClient" aria-label="Client" value={client} onChange={(e) => setClient(e.target.value)}>
              <option value="all">All Clients</option>
              {clients.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select id="filterJobType" aria-label="Job Type" value={jobType} onChange={(e) => setJobType(e.target.value)}>
              <option value="all">All Job Types</option>
              {JOB_TYPE_FILTERS.map((j) => <option key={j.value} value={j.value}>{j.label}</option>)}
            </select>
            <select id="filterDue" aria-label="Due Date" value={due} onChange={(e) => setDue(e.target.value)}>
              <option value="all">All Due Dates</option>
              <option value="urgent">Overdue &amp; This Week</option>
              <option value="jan">January 2027</option>
            </select>
          </div>
          <label className="urgent-toggle">
            <input type="checkbox" checked={urgentOnly} onChange={(e) => setUrgentOnly(e.target.checked)} />
            Show Overdue / Due This Week Only
          </label>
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
                <tr>
                  <td colSpan="7" className="empty-state-cell">
                    <div className="empty-state-box">
                      <span className="empty-state-icon" aria-hidden="true">
                        <span className="material-symbols-outlined">assignment_turned_in</span>
                      </span>
                      <h3>No pending work matches these filters.</h3>
                      <p>All caught up! Check filters or create a new work entry to get started.</p>
                      <Link to="/new-work" className="btn btn-secondary empty-state-cta">
                        <span className="material-symbols-outlined" aria-hidden="true">add</span>
                        New Work Entry
                      </Link>
                    </div>
                  </td>
                </tr>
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
                      <td className="job-col">
                        <div className="job-cell-wrap" tabIndex={0}>
                          <span className="job job-clamp">{w.job}</span>
                          {w.job && w.job.length > 60 && (
                            <span className="job-tooltip" role="tooltip">{w.job}</span>
                          )}
                        </div>
                        {w.repeat?.frequency && (
                          <span className="repeat-pill">
                            <span className="material-symbols-outlined" aria-hidden="true">sync</span>
                            {w.repeat.frequency}
                          </span>
                        )}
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
                          w.sub && !(w.repeat?.frequency && w.sub.startsWith('Repeat ')) && <span className="sub">{w.sub}</span>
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
        </>
        )}
      </section>

      <section className="summaries" aria-label="Staff and fee mode summaries">
        {isAdmin && (
          <article className="summary-card">
            <div className="summary-head">
              <div>
                <h2>Staff-wise Pending Work</h2>
                <p>Current active workload per team member</p>
              </div>
            </div>
            {work.length === 0 ? (
              <div className="summary-empty-state">
                <span className="summary-empty-icon" aria-hidden="true">
                  <span className="material-symbols-outlined">group</span>
                </span>
                <p>No active pending work</p>
              </div>
            ) : (
              <>
                <div className="summary-rows">
                  {staffSummary.map((s) => (
                    <div
                      className="summary-row"
                      key={s.key}
                      onClick={() => setStaff((prev) => (prev === s.key ? 'all' : s.key))}
                      style={{ cursor: 'pointer', background: staff === s.key ? '#f1f5f9' : undefined, borderRadius: 8, padding: '8px 10px' }}
                      title="Click to filter Pending Work List by this staff member"
                    >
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
              </>
            )}
          </article>
        )}

        {isAdmin && (
          <article className="summary-card">
            <div className="summary-head">
              <div>
                <h2>Fees Received This Month by Mode</h2>
                <p>December 2026 collections • Total {inr(receivedTotal)}</p>
              </div>
            </div>
            <div className="donut-layout">
              <div className="donut-chart-wrap" aria-label={`Total received ${inr(receivedTotal)}`}>
                {(() => {
                  const entries = Object.entries(modes);
                  const colors = ['#0d9488', '#4f46e5', '#10b981', '#6ee7b7'];
                  const radius = 52;
                  const circumference = 2 * Math.PI * radius;
                  let cumulative = 0;

                  return (
                    <svg viewBox="0 0 140 140" className="donut-svg">
                      <circle
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="none"
                        stroke="#e2e8f0"
                        strokeWidth="18"
                      />
                      {receivedTotal > 0 && entries.map(([mode, amount], idx) => {
                        const pct = amount / receivedTotal;
                        const dash = pct * circumference;
                        const offset = -cumulative * circumference;
                        cumulative += pct;
                        if (amount <= 0) return null;
                        return (
                          <circle
                            key={mode}
                            cx="70"
                            cy="70"
                            r={radius}
                            fill="none"
                            stroke={colors[idx % colors.length]}
                            strokeWidth="18"
                            strokeDasharray={`${dash} ${circumference - dash}`}
                            strokeDashoffset={offset}
                            transform="rotate(-90 70 70)"
                          />
                        );
                      })}
                    </svg>
                  );
                })()}
                <div className="donut-center">
                  <span className="donut-total tabular">{inr(receivedTotal)}</span>
                </div>
              </div>
              <div className="donut-legend">
                {Object.entries(modes).map(([mode, amount], idx) => {
                  const colors = ['#0d9488', '#4f46e5', '#10b981', '#6ee7b7'];
                  const pct = receivedTotal > 0 ? Math.round((amount / receivedTotal) * 100) : 0;
                  return (
                    <div className="donut-legend-item" key={mode}>
                      <span className="donut-dot" style={{ backgroundColor: colors[idx % colors.length] }} />
                      <div className="donut-legend-text">
                        <span className="donut-mode-name">{mode}</span>
                        <span className="donut-mode-val tabular">{inr(amount)} ({pct}%)</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </article>
        )}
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
