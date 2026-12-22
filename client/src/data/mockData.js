// Placeholder data matching ref.html — replace with src/services/api.js calls later.

export const STAFF = [
  { key: 'Staff 1', label: 'Staff 1 (Ramesh)' },
  { key: 'Staff 2', label: 'Staff 2 (Kavya)' },
  { key: 'Staff 3', label: 'Staff 3 (Suresh)' },
];

export const initialStaff = STAFF.map((s) => ({
  key: s.key,
  label: s.label,
  name: s.label.match(/\((.+)\)/)?.[1] || s.label,
  role: '',
}));

export const CLIENTS = [
  'ABC Traders',
  'Udupi Cashew Exports',
  'Manipal Diagnostics',
  'Sri Krishna Hardware',
  'Coastal Fisheries LLP',
  'Karavali Motors',
  'Dr. Raghavendra Pai',
  'Malpe Boat Builders',
];

export const CLIENT_TYPES = [
  'Individual',
  'Proprietorship',
  'HUF',
  'Partnership Firm',
  'LLP',
  'Company',
  'Trust',
  'AOP / BOI',
  'Other',
];

export const ITR_FORMS = [
  'ITR-1 (Sahaj)',
  'ITR-2',
  'ITR-3 (Business / Profession)',
  'ITR-4 (Sugam)',
  'ITR-5 (Firm / LLP)',
  'ITR-6 (Company)',
  'ITR-7 (Trust / Institution)',
  'Not Applicable',
];

export const GST_SCHEMES = [
  'Regular (Monthly)',
  'QRMP (Quarterly)',
  'Composition',
  'Not Registered',
];

export const initialClients = CLIENTS.map((name) => ({
  name, type: '', contact: '', phone: '', email: '',
}));

export const JOB_TYPE_FILTERS = [
  { value: 'GST', label: 'GST Filing' },
  { value: 'TDS', label: 'TDS Return' },
  { value: 'Audit', label: 'Income Tax Audit' },
  { value: 'ROC', label: 'ROC Filing' },
];

export const NEW_WORK_JOB_TYPES = [
  'GST Filing',
  'Income Tax Return',
  'TDS Return',
  'Income Tax Audit',
  'ROC Annual Filing',
  'Other Advisory',
];

// value -> key used in the Fees Received by Mode card
export const PAYMENT_MODES = [
  { value: 'UPI', label: 'UPI', totalKey: 'UPI' },
  { value: 'Bank Transfer', label: 'Bank Transfer', totalKey: 'Bank Transfer (NEFT / IMPS)' },
  { value: 'Bank', label: 'Bank (Cheque / DD)', totalKey: 'Bank (Cheque / DD)' },
  { value: 'Cash', label: 'Cash', totalKey: 'Cash' },
];

export const initialWork = [
  {
    ref: 'BVC/26-27/0038', client: 'Udupi Cashew Exports', job: 'GST Nov-26',
    sub: 'Repeat Monthly • GSTR-1 ✓, GSTR-3B pending', dueDate: '2026-12-18', dueLabel: '18-Dec (Overdue)',
    urgent: true, group: 'urgent', jobType: 'GST', staffKey: 'Staff 2', staffLabel: 'Staff 2 (Kavya)',
    status: 'In Progress', fee: 12000,
  },
  {
    ref: 'BVC/26-27/0041', client: 'Manipal Diagnostics', job: 'TDS Return Q3',
    sub: 'Repeat Quarterly • Form 24Q & 26Q', dueDate: '2026-12-23', dueLabel: '23-Dec (This Week)',
    urgent: true, group: 'urgent', jobType: 'TDS', staffKey: 'Staff 1', staffLabel: 'Staff 1 (Ramesh)',
    status: 'Pending', fee: 18000,
  },
  {
    ref: 'BVC/26-27/0042', client: 'Sri Krishna Hardware', job: 'Income Tax Audit FY25-26',
    sub: 'Bank statements awaited from client', dueDate: '2026-12-24', dueLabel: '24-Dec (This Week)',
    urgent: true, group: 'urgent', jobType: 'Audit', staffKey: 'Staff 3', staffLabel: 'Staff 3 (Suresh)',
    status: 'Waiting for Client', fee: 30000,
  },
  {
    ref: 'BVC/26-27/0045', client: 'ABC Traders', job: 'GST Dec-26',
    sub: 'Repeat Monthly • GSTR-1, GSTR-3B', dueDate: '2027-01-20', dueLabel: '20-Jan',
    urgent: false, group: 'jan', jobType: 'GST', staffKey: 'Staff 1', staffLabel: 'Staff 1',
    status: 'Pending', fee: 6000,
  },
  {
    ref: 'BVC/26-27/0046', client: 'Coastal Fisheries LLP', job: 'ROC Annual Filing',
    sub: 'Repeat Yearly • Form 8 & Form 11', dueDate: '2027-01-15', dueLabel: '15-Jan',
    urgent: false, group: 'jan', jobType: 'ROC', staffKey: 'Staff 2', staffLabel: 'Staff 2 (Kavya)',
    status: 'Pending', fee: 15000,
  },
  {
    ref: 'BVC/26-27/0047', client: 'Karavali Motors', job: 'GST Dec-26',
    sub: 'Repeat Monthly • GSTR-1, GSTR-3B', dueDate: '2027-01-20', dueLabel: '20-Jan',
    urgent: false, group: 'jan', jobType: 'GST', staffKey: 'Staff 1', staffLabel: 'Staff 1 (Ramesh)',
    status: 'Pending', fee: 8000,
  },
];

export const initialFees = [
  { ref: 'BVC/26-27/0034', client: 'Udupi Cashew Exports', billed: 45000, received: 20000 },
  { ref: 'BVC/26-27/0039', client: 'Manipal Diagnostics', billed: 35000, received: 0 },
  { ref: 'BVC/26-27/0040', client: 'Sri Krishna Hardware', billed: 60000, received: 30000 },
  { ref: 'BVC/26-27/0043', client: 'Malpe Boat Builders', billed: 28500, received: 10000 },
];

export const initialModes = {
  'Bank Transfer (NEFT / IMPS)': 135000,
  UPI: 68000,
  'Bank (Cheque / DD)': 27000,
  Cash: 15000,
};

export const initialCompleted = 22;
export const firstNewRef = 48;
