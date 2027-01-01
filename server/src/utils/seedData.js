import TrackerState from '../models/TrackerState.js';
import { isDBConnected } from '../config/db.js';

export const PAYMENT_MODE_KEYS = {
  UPI: 'UPI',
  'Bank Transfer': 'Bank Transfer (NEFT / IMPS)',
  Bank: 'Bank (Cheque / DD)',
  Cash: 'Cash',
};

export const memoryStore = {
  users: [],
  staff: [],
  clients: [],
  work: [],
  completedWork: [],
  fees: [],
  schedules: [],
  completed: 0,
  nextRefNum: 1,
  modes: {
    'Bank Transfer (NEFT / IMPS)': 0,
    UPI: 0,
    'Bank (Cheque / DD)': 0,
    Cash: 0,
  },
};

export async function ensureSeeded() {
  if (!isDBConnected()) return;
  const state = await TrackerState.findOne({ key: 'default' });
  if (state) return;

  await TrackerState.create({
    key: 'default',
    nextRefNum: 1,
    completedCount: 0,
    modes: memoryStore.modes,
  });
}
