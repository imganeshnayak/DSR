import { useEffect, useMemo, useState } from 'react';
import { fetchTransactionsApi } from '../services/api.js';
import { inr } from '../utils/format.js';

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchTransactionsApi()
      .then((data) => {
        if (active && Array.isArray(data.transactions)) setTransactions(data.transactions);
      })
      .catch((err) => {
        if (active) setError(err?.response?.data?.error || 'Could not load transactions.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return transactions;
    return transactions.filter((t) =>
      [t.ref, t.client, t.job, t.mode, t.utr, t.date].some((v) => (v || '').toLowerCase().includes(q)),
    );
  }, [transactions, query]);

  const totals = useMemo(() => filtered.reduce(
    (acc, t) => ({
      tax: acc.tax + (Number(t.taxationAmount) || 0),
      fees: acc.fees + (Number(t.feesAmount) || 0),
      total: acc.total + (Number(t.amount) || 0),
    }),
    { tax: 0, fees: 0, total: 0 },
  ), [filtered]);

  return (
    <main className="page page-wide">
      <section className="block">
        <div className="section-head">
          <div>
            <h2>Transaction History</h2>
            <p>Complete history of all receipts, Tax / GST amounts, and fees collected.</p>
          </div>
          <div className="search-box">
            <span className="material-symbols-outlined muted" aria-hidden="true">search</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ref, client, job, mode, UTR..."
              aria-label="Search transactions"
            />
          </div>
        </div>

        <section className="kpis" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <article className="kpi">
            <div className="kpi-head"><h2>TAX / GST COLLECTED</h2></div>
            <p className="value tabular">{inr(totals.tax)}</p>
          </article>
          <article className="kpi">
            <div className="kpi-head"><h2>FEES COLLECTED</h2></div>
            <p className="value tabular">{inr(totals.fees)}</p>
          </article>
          <article className="kpi">
            <div className="kpi-head"><h2>TOTAL RECEIVED</h2></div>
            <p className="value green tabular">{inr(totals.total)}</p>
          </article>
        </section>

        {error && <p className="form-error">{error}</p>}

        <div className="table-card">
          <table>
            <thead>
              <tr>
                <th>Date</th><th>Ref No</th><th>Client</th><th>Job</th><th>Mode</th><th>UTR / Ref</th>
                <th className="right">Tax / GST</th><th className="right">Fees</th><th className="right">Total</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan="9" className="empty-cell">Loading transactions...</td></tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan="9" className="empty-cell">No transactions recorded yet.</td></tr>
              )}
              {!loading && filtered.map((t, i) => (
                <tr key={`${t.feeId}-${t.date}-${i}`}>
                  <td className="nowrap tabular">{t.date || '—'}</td>
                  <td className="nowrap mono">{t.ref}</td>
                  <td><span className="client">{t.client}</span></td>
                  <td>{t.job || '—'}</td>
                  <td className="nowrap">{t.mode || '—'}</td>
                  <td className="nowrap mono">{t.utr || '—'}</td>
                  <td className="right nowrap tabular">{inr(t.taxationAmount)}</td>
                  <td className="right nowrap tabular">{inr(t.feesAmount)}</td>
                  <td className="right nowrap tabular money-green" style={{ fontWeight: 700 }}>{inr(t.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
