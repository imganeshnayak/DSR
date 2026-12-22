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
