const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatShortDate(iso) {
  if (!iso) return '';
  const [, m, d] = iso.split('-');
  const month = MONTHS[Number(m) - 1] || m;
  return `${Number(d)}-${month}`;
}

function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function classifyDue(iso) {
  if (!iso) return { label: '', urgent: false, group: 'jan' };
  const short = formatShortDate(iso);
  const now = new Date();
  const todayIso = toIsoDate(now);
  const weekEnd = new Date(now);
  weekEnd.setDate(weekEnd.getDate() + 7);
  const weekIso = toIsoDate(weekEnd);

  if (iso < todayIso) return { label: `${short} (Overdue)`, urgent: true, group: 'urgent' };
  if (iso <= weekIso) return { label: `${short} (This Week)`, urgent: true, group: 'urgent' };
  return { label: short, urgent: false, group: 'jan' };
}

export function jobCategory(jobType = '') {
  if (jobType.startsWith('GST')) return 'GST';
  if (jobType.startsWith('TDS')) return 'TDS';
  if (jobType.startsWith('ROC')) return 'ROC';
  if (jobType.startsWith('Income Tax')) return 'Audit';
  return 'Other';
}

export function formatRef(num) {
  return `BVC/26-27/${String(num).padStart(4, '0')}`;
}
