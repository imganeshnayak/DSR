import crypto from 'node:crypto';
import Work from '../models/Work.js';
import Fee from '../models/Fee.js';
import RecurringSchedule from '../models/RecurringSchedule.js';
import { isDBConnected } from '../config/db.js';
import { memoryStore } from './seedData.js';
import { classifyDue } from './format.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function toIso(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function resolveDayIso(year, monthIndex, daySpec) {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const day = daySpec === 'last'
    ? lastDay
    : Math.min(Math.max(1, Number(daySpec) || 1), lastDay);
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function stepMonths(frequency) {
  if (frequency === 'Quarterly') return 3;
  if (frequency === 'Yearly') return 12;
  return 1;
}

export function nextCycleIso(baseIso, frequency, daySpec, months = []) {
  const [y, m] = baseIso.split('-').map(Number);
  const validMonths = Array.isArray(months)
    ? [...new Set(months.map(Number).filter((n) => n >= 1 && n <= 12))].sort((a, b) => a - b)
    : [];

  if (validMonths.length > 0) {
    const nextInSameYear = validMonths.find((mo) => mo > m);
    if (nextInSameYear) {
      return resolveDayIso(y, nextInSameYear - 1, daySpec);
    }
    return resolveDayIso(y + 1, validMonths[0] - 1, daySpec);
  }

  const target = new Date(y, (m - 1) + stepMonths(frequency), 1);
  return resolveDayIso(target.getFullYear(), target.getMonth(), daySpec);
}

export function cycleDueFromCreate(createIso, dueDay) {
  const [y, m] = createIso.split('-').map(Number);
  let dueIso = resolveDayIso(y, m - 1, dueDay);
  if (dueIso < createIso) {
    const next = new Date(y, m, 1);
    dueIso = resolveDayIso(next.getFullYear(), next.getMonth(), dueDay);
  }
  return dueIso;
}

export function formatCycleJob(jobBase, dueIso) {
  const [y, m] = dueIso.split('-').map(Number);
  const monthLabel = `${MONTHS[(m - 1) % 12]} ${y}`;
  return `${jobBase} (${monthLabel})`;
}

export async function processDueRecurrences() {
  const todayIso = toIso(new Date());

  if (!isDBConnected()) {
    for (const sched of memoryStore.schedules) {
      if (!sched.active) continue;
      let guard = 0;
      while (sched.nextCreateDate <= todayIso && (!sched.endDate || sched.nextCreateDate <= sched.endDate) && guard < 24) {
        guard += 1;
        const dueIso = cycleDueFromCreate(sched.nextCreateDate, sched.dueDay);
        const job = formatCycleJob(sched.jobBase, dueIso);
        const exists = memoryStore.work.some(
          (w) => w.status !== 'Completed' && w.client === sched.client && w.job === job && w.dueDate === dueIso,
        );
        if (!exists) {
          const due = classifyDue(dueIso);
          const checklist = sched.checklist.map((label) => ({ label, done: false }));
          const subParts = [`Repeat ${sched.frequency}`, ...sched.checklist];
          memoryStore.work.push({
            _id: crypto.randomUUID(),
            ref: sched.ref,
            client: sched.client,
            job,
            sub: subParts.join(' • '),
            dueDate: dueIso,
            dueLabel: due.label,
            urgent: due.urgent,
            group: due.group,
            jobType: sched.jobType,
            staffKey: sched.staffKey,
            staffLabel: sched.staffLabel,
            status: 'Pending',
            fee: sched.fee,
            repeat: { frequency: sched.frequency, months: sched.months || [], createDay: sched.createDay, dueDay: sched.dueDay, endDate: sched.endDate },
            checklist,
          });
          if (sched.fee > 0) {
            memoryStore.fees.push({
              _id: crypto.randomUUID(),
              ref: sched.ref,
              client: sched.client,
              job,
              billed: sched.fee,
              received: 0,
            });
          }
        }
        sched.nextCreateDate = nextCycleIso(sched.nextCreateDate, sched.frequency, sched.createDay, sched.months);
        if (sched.endDate && sched.nextCreateDate > sched.endDate) {
          sched.active = false;
        }
      }
    }
    return;
  }

  const schedules = await RecurringSchedule.find({ active: true, nextCreateDate: { $lte: todayIso } });
  for (const sched of schedules) {
    let guard = 0;
    while (sched.active && sched.nextCreateDate <= todayIso && (!sched.endDate || sched.nextCreateDate <= sched.endDate) && guard < 24) {
      guard += 1;
      const dueIso = cycleDueFromCreate(sched.nextCreateDate, sched.dueDay);
      const job = formatCycleJob(sched.jobBase, dueIso);
      const exists = await Work.findOne({
        status: { $ne: 'Completed' },
        client: sched.client,
        job,
        dueDate: dueIso,
      }).lean();

      if (!exists) {
        const due = classifyDue(dueIso);
        const checklist = sched.checklist.map((label) => ({ label, done: false }));
        const subParts = [`Repeat ${sched.frequency}`, ...sched.checklist];
        await Work.create({
          ref: sched.ref,
          client: sched.client,
          job,
          sub: subParts.join(' • '),
          dueDate: dueIso,
          dueLabel: due.label,
          urgent: due.urgent,
          group: due.group,
          jobType: sched.jobType,
          staffKey: sched.staffKey,
          staffLabel: sched.staffLabel,
          status: 'Pending',
          fee: sched.fee,
          repeat: { frequency: sched.frequency, months: sched.months || [], createDay: sched.createDay, dueDay: sched.dueDay, endDate: sched.endDate },
          checklist,
        });
        if (sched.fee > 0) {
          await Fee.create({
            ref: sched.ref,
            client: sched.client,
            job,
            billed: sched.fee,
            received: 0,
          });
        }
      }

      sched.nextCreateDate = nextCycleIso(sched.nextCreateDate, sched.frequency, sched.createDay, sched.months);
      if (sched.endDate && sched.nextCreateDate > sched.endDate) {
        sched.active = false;
      }
    }
    await sched.save();
  }
}
