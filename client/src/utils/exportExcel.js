import * as XLSX from 'xlsx';

function autoFitColumns(rows) {
  if (!rows.length) return [];
  const keys = Object.keys(rows[0]);
  return keys.map((key) => {
    const maxLen = rows.reduce((max, row) => {
      const val = row[key] === null || row[key] === undefined ? '' : String(row[key]);
      return Math.max(max, val.length);
    }, key.length);
    return { wch: Math.min(Math.max(maxLen + 3, 10), 42) };
  });
}

function appendSheet(wb, name, rows) {
  const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Message: 'No records' }]);
  ws['!cols'] = autoFitColumns(rows.length ? rows : [{ Message: 'No records' }]);
  XLSX.utils.book_append_sheet(wb, ws, name);
}

export function exportTrackerExcel({ work, fees, modes, completed, staffList, clientsList }) {
  const wb = XLSX.utils.book_new();
  const todayIso = new Date().toISOString().slice(0, 10);

  const urgentCount = work.filter((w) => w.urgent).length;
  const totalPendingFees = fees.reduce((sum, f) => sum + ((Number(f.billed) || 0) - (Number(f.received) || 0)), 0);
  const totalReceived = Object.values(modes).reduce((sum, v) => sum + (Number(v) || 0), 0);

  const summaryRows = [
    { Metric: 'Report Date', Value: todayIso },
    { Metric: 'Pending Work', Value: work.length },
    { Metric: 'Overdue / Due This Week', Value: urgentCount },
    { Metric: 'Completed Work', Value: completed },
    { Metric: 'Pending Fees (INR)', Value: totalPendingFees },
    { Metric: 'Fees Received (INR)', Value: totalReceived },
    { Metric: '', Value: '' },
    { Metric: 'Fees Received by Mode', Value: 'Amount (INR)' },
    ...Object.entries(modes).map(([mode, amount]) => ({ Metric: mode, Value: Number(amount) || 0 })),
  ];
  appendSheet(wb, 'Summary', summaryRows);

  const pendingRows = work.map((w) => {
    const checklist = Array.isArray(w.checklist) ? w.checklist : [];
    const doneCount = checklist.filter((s) => (typeof s === 'string' ? false : Boolean(s.done))).length;
    return {
      'Ref No': w.ref || '',
      Client: w.client || '',
      Job: w.job || '',
      'Job Type': w.jobType || '',
      'Due Date': w.dueDate || '',
      'Due Label': w.dueLabel || '',
      Priority: w.urgent ? 'Urgent' : 'Normal',
      'Assigned Staff': w.staffLabel || '',
      Status: w.status || '',
      Repeat: w.repeat?.frequency || 'One-time',
      Checklist: checklist.length ? `${doneCount}/${checklist.length}` : '',
      'Delay Reason': w.delayReason || '',
      'Fee (INR)': Number(w.fee) || 0,
    };
  });
  appendSheet(wb, 'Pending Work', pendingRows);

  const jobByRef = Object.fromEntries(work.map((w) => [w.ref, w.job]));
  const feeRows = fees.map((f) => ({
    'Ref No': f.ref || '',
    Client: f.client || '',
    Job: f.job || jobByRef[f.ref] || '',
    'Billed (INR)': Number(f.billed) || 0,
    'Received (INR)': Number(f.received) || 0,
    'Taxation Amount (INR)': Number(f.taxationAmount) || 0,
    'Fees Amount (INR)': Number(f.feesAmount) || 0,
    'Balance (INR)': (Number(f.billed) || 0) - (Number(f.received) || 0),
  }));
  appendSheet(wb, 'Fees Pending', feeRows);

  const clientAgg = {};
  clientsList.forEach((c) => {
    clientAgg[c.name] = { ...c, jobs: 0, billed: 0, received: 0 };
  });
  work.forEach((w) => {
    clientAgg[w.client] = clientAgg[w.client] || { name: w.client, ref: w.ref || '', jobs: 0, billed: 0, received: 0 };
    clientAgg[w.client].jobs += 1;
  });
  fees.forEach((f) => {
    clientAgg[f.client] = clientAgg[f.client] || { name: f.client, ref: f.ref || '', jobs: 0, billed: 0, received: 0 };
    clientAgg[f.client].billed += Number(f.billed) || 0;
    clientAgg[f.client].received += Number(f.received) || 0;
  });

  const clientRows = Object.values(clientAgg)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((c) => ({
      'Ref No': c.ref || '',
      Client: c.name || '',
      'Entity Type': c.type || '',
      PAN: c.pan || '',
      GSTIN: c.gstin || '',
      TAN: c.tan || '',
      Aadhaar: c.aadhaar || '',
      'CIN / LLPIN': c.cin || '',
      'Contact Person': c.contact || '',
      Phone: c.phone || '',
      Email: c.email || '',
      Address: c.address || '',
      'ITR Form': c.itrForm || '',
      'GST Scheme': c.gstScheme || '',
      'Pending Jobs': c.jobs,
      'Billed (INR)': c.billed,
      'Received (INR)': c.received,
      'Balance (INR)': c.billed - c.received,
    }));
  appendSheet(wb, 'Clients', clientRows);

  const staffRows = staffList.map((s) => {
    const mine = work.filter((w) => w.staffKey === s.key);
    const urgentMine = mine.filter((w) => w.urgent).length;
    return {
      'Staff Key': s.key || '',
      Name: s.name || '',
      Email: s.email || '',
      Role: s.role || '',
      'Pending Jobs': mine.length,
      'Overdue / This Week': urgentMine,
    };
  });
  appendSheet(wb, 'Staff', staffRows);

  XLSX.writeFile(wb, `AL_Shetty_Advisories_Tracker_${todayIso}.xlsx`);
}
