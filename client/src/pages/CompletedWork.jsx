import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchCompletedWorkApi } from '../services/api.js';
import { inr } from '../utils/format.js';

export default function CompletedWork() {
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchCompletedWorkApi()
      .then((data) => {
        if (active && Array.isArray(data.work)) setItems(data.work);
      })
      .catch((err) => {
        if (active) setError(err?.response?.data?.error || 'Could not load completed work.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((w) =>
      [w.ref, w.client, w.job, w.jobType, w.staffLabel, w.completedBy, w.delayReason]
        .some((v) => (v || '').toLowerCase().includes(q)),
    );
  }, [items, query]);

  const formatCompletedAt = (val) => {
    if (!val) return '—';
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  return (
    <main className="page page-wide">
      <section className="block">
        <div className="section-head">
          <div>
            <h2>Completed Work List</h2>
            <p>All completed filings, audits, and tasks with completion dates and delay notes.</p>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="search-box">
              <span className="material-symbols-outlined muted" aria-hidden="true">search</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ref, client, job, staff..."
                aria-label="Search completed work"
              />
            </div>
            <Link to="/" className="btn btn-secondary" style={{ textDecoration: 'none' }}>
              <span className="material-symbols-outlined" aria-hidden="true">arrow_back</span>
              Dashboard
            </Link>
          </div>
        </div>

        {error && <p className="form-error">{error}</p>}

        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Ref No</th><th>Client</th><th>Job</th><th>Assigned</th><th>Due Date</th>
                <th>Completed On</th><th>Completed By</th><th>Delay Note</th><th className="right">Fee</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan="9" className="empty-cell">Loading completed work...</td></tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan="9" className="empty-cell">No completed work yet.</td></tr>
              )}
              {!loading && filtered.map((w, i) => (
                <tr key={w._id || `${w.ref}-${i}`}>
                  <td className="nowrap mono">{w.ref}</td>
                  <td><span className="client">{w.client}</span></td>
                  <td><span className="job">{w.job}</span></td>
                  <td className="nowrap">{w.staffLabel || '—'}</td>
                  <td className="nowrap tabular">{w.dueDate || '—'}</td>
                  <td className="nowrap tabular">{formatCompletedAt(w.completedAt)}</td>
                  <td className="nowrap">{w.completedBy || '—'}</td>
                  <td>{w.delayReason || '—'}</td>
                  <td className="right nowrap tabular">{inr(Number(w.fee) || 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
