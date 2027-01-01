import { useMemo, useState } from 'react';
import { inr } from '../utils/format.js';

export default function ClientList({ clientsList, work, fees }) {
  const [query, setQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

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
              </tr>
            </thead>
            <tbody>
              {filteredClients.length === 0 && (
                <tr><td colSpan="11" className="empty-cell">{clients.length === 0 ? 'No clients yet.' : 'No matching clients.'}</td></tr>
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
