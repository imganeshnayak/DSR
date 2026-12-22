export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Demo "today" matches the reference UI (21 Dec 2026).
export const DEMO_TODAY = new Date('2026-12-21T00:00:00');

/** Classify a due date the way the reference dashboard does. */
export function classifyDue(iso) {
  const d = new Date(iso + 'T00:00:00');
  const base = `${d.getDate()}-${MONTHS[d.getMonth()]}`;
  const weekEnd = new Date(DEMO_TODAY);
  weekEnd.setDate(weekEnd.getDate() + 6);
  if (d < DEMO_TODAY) return { label: `${base} (Overdue)`, urgent: true, group: 'urgent', kind: 'overdue' };
  if (d <= weekEnd) return { label: `${base} (This Week)`, urgent: true, group: 'urgent', kind: 'week' };
  return { label: base, urgent: false, group: d.getMonth() === 0 ? 'jan' : 'later', kind: 'later' };
}
