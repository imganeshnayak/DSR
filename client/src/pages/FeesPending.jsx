import { useMemo, useState } from 'react';
import { ReceiptModal } from '../components/Modals.jsx';
import { inr } from '../utils/format.js';

export default function FeesPending({ fees, work = [], onRecordReceipt }) {
  const [receiptTarget, setReceiptTarget] = useState(null);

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
                    <td><span className="job">{f.job || workByRef[f.ref]?.job || '—'}</span></td>
                    <td className="right nowrap tabular">{inr(f.billed)}</td>
                    <td className={`right nowrap tabular ${f.received > 0 ? 'money-green' : 'money-zero'}`}>{inr(f.received)}</td>
                    <td className="right nowrap tabular money-balance">{inr(f.billed - f.received)}</td>
                    <td className="right nowrap">
                      {(isAdmin || isAssignedToUser(workByRef[f.ref], user)) ? (
                        <button type="button" className="btn btn-secondary" onClick={() => setReceiptTarget(f)}>
                          Record Receipt
                        </button>
                      ) : (
                        <span className="muted" style={{ fontSize: 12 }}>Assigned only</span>
                      )}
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
    </main>
  );
}
