import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import Client from '../models/Client.js';
import Staff from '../models/Staff.js';
import User from '../models/User.js';
import Work from '../models/Work.js';
import Fee from '../models/Fee.js';
import TrackerState from '../models/TrackerState.js';
import RecurringSchedule from '../models/RecurringSchedule.js';
import { isDBConnected } from '../config/db.js';
import { memoryStore, PAYMENT_MODE_KEYS } from '../utils/seedData.js';
import { classifyDue, formatRef, jobCategory } from '../utils/format.js';
import { nextCycleIso, processDueRecurrences } from '../utils/recurring.js';

function idFilter(idOrRef) {
  if (mongoose.Types.ObjectId.isValid(idOrRef)) {
    return { $or: [{ _id: idOrRef }, { ref: idOrRef }] };
  }
  return { ref: idOrRef };
}

export async function getBootstrap(req, res) {
  await processDueRecurrences();

  if (!isDBConnected()) {
    return res.json({
      work: [...memoryStore.work].sort((a, b) => (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31')),
      fees: memoryStore.fees,
      modes: memoryStore.modes,
      completed: memoryStore.completed,
      staffList: memoryStore.staff,
      clientsList: memoryStore.clients,
      nextRefNum: memoryStore.nextRefNum,
    });
  }

  const [work, rawFees, staffList, clientsList, state] = await Promise.all([
    Work.find({ status: { $ne: 'Completed' } }).sort({ dueDate: 1, createdAt: 1 }).lean(),
    Fee.find({ $expr: { $lt: ['$received', '$billed'] } }).sort({ createdAt: 1 }).lean(),
    Staff.find().sort({ createdAt: 1 }).lean(),
    Client.find().sort({ createdAt: 1 }).lean(),
    TrackerState.findOne({ key: 'default' }).lean(),
  ]);

  let nextRefNum = state?.nextRefNum ?? 1;
  const clientsWithoutRef = clientsList.filter((c) => !c.ref);
  if (clientsWithoutRef.length > 0) {
    for (const c of clientsWithoutRef) {
      const assigned = formatRef(nextRefNum);
      nextRefNum += 1;
      await Client.updateOne({ _id: c._id }, { $set: { ref: assigned } });
      c.ref = assigned;
    }
    await TrackerState.findOneAndUpdate(
      { key: 'default' },
      { $set: { nextRefNum } },
      { upsert: true },
    );
  }

  const missingRefs = rawFees.filter((f) => !f.job).map((f) => f.ref);
  let jobByRef = {};
  if (missingRefs.length > 0) {
    const linkedWorks = await Work.find({ ref: { $in: missingRefs } }).select('ref job').lean();
    jobByRef = Object.fromEntries(linkedWorks.map((w) => [w.ref, w.job]));
  }
  const fees = rawFees.map((f) => (f.job ? f : { ...f, job: jobByRef[f.ref] || '' }));

  res.json({
    work,
    fees,
    modes: state?.modes || memoryStore.modes,
    completed: state?.completedCount ?? 0,
    staffList,
    clientsList,
    nextRefNum,
  });
}

export async function createClient(req, res) {
  const name = String(req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Client name is required.' });

  const phone = String(req.body.phone || '').trim();
  if (phone && !/^\d{10}$/.test(phone)) {
    return res.status(400).json({ error: 'Phone number must be 10 digits.' });
  }

  const pan = String(req.body.pan || '').trim().toUpperCase();
  if (pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) {
    return res.status(400).json({ error: 'PAN must be 10 characters (e.g. ABCDE1234F).' });
  }

  const gstin = String(req.body.gstin || '').trim().toUpperCase();
  if (gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) {
    return res.status(400).json({ error: 'GSTIN must be 15 characters (e.g. 29ABCDE1234F1Z5).' });
  }

  const tan = String(req.body.tan || '').trim().toUpperCase();
  if (tan && !/^[A-Z]{4}[0-9]{5}[A-Z]$/.test(tan)) {
    return res.status(400).json({ error: 'TAN must be 10 characters (e.g. BLRA12345B).' });
  }

  const aadhaar = String(req.body.aadhaar || '').trim();
  if (aadhaar && !/^\d{12}$/.test(aadhaar)) {
    return res.status(400).json({ error: 'Aadhaar must be 12 digits.' });
  }

  const payload = {
    name,
    type: String(req.body.type || '').trim(),
    contact: String(req.body.contact || '').trim(),
    phone,
    email: String(req.body.email || '').trim(),
    dobOrIncorp: String(req.body.dobOrIncorp || '').trim(),
    reference: String(req.body.reference || '').trim(),
    address: String(req.body.address || '').trim(),
    pan,
    gstin,
    tan,
    cin: String(req.body.cin || '').trim().toUpperCase(),
    aadhaar,
    itrForm: String(req.body.itrForm || '').trim(),
    gstScheme: String(req.body.gstScheme || '').trim(),
    notes: String(req.body.notes || '').trim(),
  };

  if (!isDBConnected()) {
    const exists = memoryStore.clients.some((c) => c.name.toLowerCase() === name.toLowerCase());
    if (exists) return res.status(409).json({ error: 'This client already exists in Client Master.' });
    const ref = formatRef(memoryStore.nextRefNum);
    memoryStore.nextRefNum += 1;
    const created = { ...payload, ref };
    memoryStore.clients.push(created);
    return res.status(201).json({ client: created, nextRefNum: memoryStore.nextRefNum });
  }

  const existing = await Client.findOne({ name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
  if (existing) return res.status(409).json({ error: 'This client already exists in Client Master.' });

  const state = await TrackerState.findOneAndUpdate(
    { key: 'default' },
    { $inc: { nextRefNum: 1 } },
    { new: false, upsert: true },
  );
  const refNum = state?.nextRefNum ?? 1;
  const ref = formatRef(refNum);

  const created = await Client.create({ ...payload, ref });
  res.status(201).json({ client: created, nextRefNum: refNum + 1 });
}

function nextStaffKey(list) {
  const maxNum = list.reduce((max, s) => {
    const m = /^Staff\s+(\d+)$/i.exec(s.key || '');
    return m ? Math.max(max, Number(m[1])) : max;
  }, 0);
  return `Staff ${maxNum + 1}`;
}

export async function updateClient(req, res) {
  const idOrRef = decodeURIComponent(req.params.id);
  const name = req.body.name !== undefined ? String(req.body.name).trim() : undefined;
  if (name !== undefined && !name) return res.status(400).json({ error: 'Client name cannot be empty.' });

  const phone = req.body.phone !== undefined ? String(req.body.phone).trim() : undefined;
  if (phone && !/^\d{10}$/.test(phone)) {
    return res.status(400).json({ error: 'Phone number must be 10 digits.' });
  }
  const pan = req.body.pan !== undefined ? String(req.body.pan).trim().toUpperCase() : undefined;
  if (pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) {
    return res.status(400).json({ error: 'PAN must be 10 characters (e.g. ABCDE1234F).' });
  }
  const gstin = req.body.gstin !== undefined ? String(req.body.gstin).trim().toUpperCase() : undefined;
  if (gstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) {
    return res.status(400).json({ error: 'GSTIN must be 15 characters (e.g. 29ABCDE1234F1Z5).' });
  }

  const update = {};
  for (const field of ['name', 'type', 'contact', 'phone', 'email', 'dobOrIncorp', 'address', 'pan', 'gstin', 'tan', 'cin', 'aadhaar', 'itrForm', 'gstScheme', 'notes']) {
    if (req.body[field] !== undefined) {
      const val = String(req.body[field]).trim();
      update[field] = ['pan', 'gstin', 'tan', 'cin'].includes(field) ? val.toUpperCase() : val;
    }
  }

  if (!isDBConnected()) {
    const item = memoryStore.clients.find((c) => c._id === idOrRef || c.ref === idOrRef || c.name === idOrRef);
    if (!item) return res.status(404).json({ error: 'Client not found.' });
    Object.assign(item, update);
    return res.json({ client: item });
  }

  const updated = await Client.findOneAndUpdate(idFilter(idOrRef), { $set: update }, { new: true });
  if (!updated) return res.status(404).json({ error: 'Client not found.' });
  res.json({ client: updated });
}

export async function updateStaff(req, res) {
  const idOrKey = decodeURIComponent(req.params.id);
  const name = req.body.name !== undefined ? String(req.body.name).trim() : undefined;
  const email = req.body.email !== undefined ? String(req.body.email).trim().toLowerCase() : undefined;
  const role = req.body.role !== undefined ? String(req.body.role).trim() : undefined;
  const password = req.body.password !== undefined ? String(req.body.password) : '';

  if (name !== undefined && !name) return res.status(400).json({ error: 'Staff name cannot be empty.' });
  if (password && password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });

  if (!isDBConnected()) {
    const item = memoryStore.staff.find((s) => s._id === idOrKey || s.key === idOrKey);
    if (!item) return res.status(404).json({ error: 'Staff member not found.' });
    const oldEmail = item.email;
    if (name !== undefined) {
      item.name = name;
      item.label = `${item.key} (${name})`;
    }
    if (email !== undefined) item.email = email;
    if (role !== undefined) item.role = role;
    const u = memoryStore.users.find((x) => x.email === oldEmail);
    if (u) {
      if (name !== undefined) u.name = name;
      if (email !== undefined) u.email = email;
      if (password) u.passwordHash = await bcrypt.hash(password, 10);
    }
    return res.json({ staff: item });
  }

  const filter = mongoose.Types.ObjectId.isValid(idOrKey) ? { _id: idOrKey } : { key: idOrKey };
  const existing = await Staff.findOne(filter);
  if (!existing) return res.status(404).json({ error: 'Staff member not found.' });
  const oldEmail = existing.email;
  if (name !== undefined) {
    existing.name = name;
    existing.label = `${existing.key} (${name})`;
  }
  if (email !== undefined) existing.email = email;
  if (role !== undefined) existing.role = role;
  await existing.save();

  if (oldEmail) {
    const userUpdate = {};
    if (name !== undefined) userUpdate.name = name;
    if (email !== undefined) userUpdate.email = email;
    if (password) userUpdate.passwordHash = await bcrypt.hash(password, 10);
    if (Object.keys(userUpdate).length) {
      await User.findOneAndUpdate({ email: oldEmail }, { $set: userUpdate });
    }
  }
  res.json({ staff: existing });
}

export async function updateFee(req, res) {
  const idOrRef = decodeURIComponent(req.params.id);
  const update = {};
  if (req.body.job !== undefined) update.job = String(req.body.job).trim();
  if (req.body.billedTax !== undefined || req.body.billedFees !== undefined) {
    const billedTax = Math.max(0, Number(req.body.billedTax) || 0);
    const billedFees = Math.max(0, Number(req.body.billedFees) || 0);
    update.billedTax = billedTax;
    update.billedFees = billedFees;
    update.billed = billedTax + billedFees;
  } else if (req.body.billed !== undefined) {
    update.billed = Math.max(0, Number(req.body.billed) || 0);
  }
  if (req.body.received !== undefined) update.received = Math.max(0, Number(req.body.received) || 0);

  if (!isDBConnected()) {
    const item = memoryStore.fees.find((f) => f._id === idOrRef || f.ref === idOrRef);
    if (!item) return res.status(404).json({ error: 'Fee record not found.' });
    Object.assign(item, update);
    return res.json({ fee: item });
  }

  const updated = await Fee.findOneAndUpdate(idFilter(idOrRef), { $set: update }, { new: true });
  if (!updated) return res.status(404).json({ error: 'Fee record not found.' });
  res.json({ fee: updated });
}

export async function getTransactions(req, res) {
  const fees = isDBConnected()
    ? await Fee.find().sort({ updatedAt: -1 }).lean()
    : memoryStore.fees;

  const transactions = [];
  for (const f of fees) {
    const receipts = Array.isArray(f.receipts) ? f.receipts : [];
    for (const r of receipts) {
      transactions.push({
        feeId: f._id || f.ref,
        ref: f.ref,
        client: f.client,
        job: f.job || '',
        date: r.date || '',
        taxationAmount: Number(r.taxationAmount) || 0,
        feesAmount: Number(r.feesAmount) || 0,
        amount: Number(r.amount) || 0,
        mode: r.mode || '',
        utr: r.utr || '',
      });
    }
  }
  transactions.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  res.json({ transactions });
}

export async function createStaff(req, res) {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const role = String(req.body.role || '').trim();

  if (!name || !email || password.length < 6) {
    return res.status(400).json({ error: 'Staff name, valid email, and password (min 6 chars) are required.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  if (!isDBConnected()) {
    const exists = memoryStore.staff.some((s) => s.name.toLowerCase() === name.toLowerCase());
    if (exists) return res.status(409).json({ error: 'This staff member already exists.' });
    const emailUsed = memoryStore.users.some((u) => u.email === email);
    if (emailUsed) return res.status(409).json({ error: 'An account with this email already exists.' });

    const key = nextStaffKey(memoryStore.staff);
    const item = { key, label: `${key} (${name})`, name, email, role };
    memoryStore.staff.push(item);
    memoryStore.users.push({ _id: crypto.randomUUID(), name, email, passwordHash, role: 'staff' });
    return res.status(201).json(item);
  }

  const existing = await Staff.findOne({ name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }).lean();
  if (existing) return res.status(409).json({ error: 'This staff member already exists.' });

  const emailUsed = await User.findOne({ email }).lean();
  if (emailUsed) return res.status(409).json({ error: 'An account with this email already exists.' });

  const allStaff = await Staff.find().select('key').lean();
  const key = nextStaffKey(allStaff);
  await User.create({ name, email, passwordHash, role: 'staff' });
  const created = await Staff.create({ key, label: `${key} (${name})`, name, email, role });
  res.status(201).json(created);
}

export async function createWork(req, res) {
  const {
    client,
    jobType,
    status = 'Pending',
    description = '',
    staffLabel = '',
    dueDate,
    fee = 0,
    taxAmount,
    feesAmount,
    repeat = null,
    checklist = [],
  } = req.body;

  if (!client || !dueDate) {
    return res.status(400).json({ error: 'Client and dueDate are required.' });
  }

  const due = classifyDue(dueDate);
  const staffKey = staffLabel.split('(')[0].trim() || 'Staff 1';
  const cleanChecklist = Array.isArray(checklist)
    ? checklist
      .map((s) => (typeof s === 'string' ? { label: s.trim(), done: false } : { label: String(s?.label || '').trim(), done: Boolean(s?.done) }))
      .filter((s) => s.label)
    : [];
  const detailParts = [
    ...(repeat?.frequency ? [`Repeat ${repeat.frequency}`] : []),
    ...cleanChecklist.map((c) => (c.done ? `${c.label} ✓` : c.label)),
  ];
  const hasFeeSplit = taxAmount !== undefined || feesAmount !== undefined;
  const numericTax = hasFeeSplit ? Math.max(0, Number(taxAmount) || 0) : 0;
  const numericFees = hasFeeSplit ? Math.max(0, Number(feesAmount) || 0) : Math.max(0, Number(fee) || 0);
  const numericFee = numericTax + numericFees;
  const job = String(description || '').trim() || jobType;

  if (!isDBConnected()) {
    const clientObj = memoryStore.clients.find((c) => c.name.toLowerCase() === client.toLowerCase());
    if (!clientObj) return res.status(404).json({ error: 'Client not found in Client Master.' });

    const duplicate = memoryStore.work.some(
      (w) =>
        w.status !== 'Completed' &&
        w.client.toLowerCase() === clientObj.name.toLowerCase() &&
        w.job.toLowerCase() === job.toLowerCase() &&
        w.dueDate === dueDate,
    );
    if (duplicate) {
      return res.status(409).json({ error: 'A pending task for this client, job, and due date already exists.' });
    }

    const item = {
      _id: crypto.randomUUID(),
      ref: clientObj.ref,
      client: clientObj.name,
      job,
      sub: detailParts.join(' • '),
      dueDate,
      dueLabel: due.label,
      urgent: due.urgent,
      group: due.group,
      jobType: jobCategory(jobType),
      staffKey,
      staffLabel,
      status,
      fee: numericFee,
      taxAmount: numericTax,
      feesAmount: numericFees,
      repeat: repeat || null,
      checklist: cleanChecklist,
    };
    memoryStore.work.push(item);
    let createdFee = null;
    if (numericFee > 0) {
      createdFee = {
        _id: crypto.randomUUID(),
        ref: clientObj.ref,
        client: clientObj.name,
        job: item.job,
        billed: numericFee,
        billedTax: numericTax,
        billedFees: numericFees,
        received: 0,
        taxationAmount: 0,
        feesAmount: 0,
      };
      memoryStore.fees.push(createdFee);
    }
    if (repeat?.frequency) {
      const months = Array.isArray(repeat.months) ? repeat.months : [];
      const nextCreateDate = nextCycleIso(dueDate, repeat.frequency, repeat.createDay || '1', months);
      if (!repeat.endDate || nextCreateDate <= repeat.endDate) {
        memoryStore.schedules.push({
          _id: crypto.randomUUID(),
          ref: clientObj.ref,
          client: clientObj.name,
          jobBase: job,
          jobType: jobCategory(jobType),
          staffKey,
          staffLabel,
          fee: numericFee,
          checklist: cleanChecklist.map((c) => c.label),
          frequency: repeat.frequency,
          months,
          createDay: repeat.createDay || '1',
          dueDay: repeat.dueDay || '20',
          nextCreateDate,
          endDate: repeat.endDate || '',
          active: true,
        });
      }
    }
    return res.status(201).json({ work: item, fee: createdFee });
  }

  const clientDoc = await Client.findOne({ name: new RegExp(`^${client.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
  if (!clientDoc) return res.status(404).json({ error: 'Client not found in Client Master.' });

  const existingWork = await Work.findOne({
    status: { $ne: 'Completed' },
    client: clientDoc.name,
    job: new RegExp(`^${job.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    dueDate,
  });
  if (existingWork) {
    return res.status(409).json({ error: 'A pending task for this client, job, and due date already exists.' });
  }

  const createdWork = await Work.create({
    ref: clientDoc.ref,
    client: clientDoc.name,
    job,
    sub: detailParts.join(' • '),
    dueDate,
    dueLabel: due.label,
    urgent: due.urgent,
    group: due.group,
    jobType: jobCategory(jobType),
    staffKey,
    staffLabel,
    status,
    fee: numericFee,
    taxAmount: numericTax,
    feesAmount: numericFees,
    repeat: repeat || null,
    checklist: cleanChecklist,
  });

  let createdFee = null;
  if (numericFee > 0) {
    createdFee = await Fee.create({
      ref: clientDoc.ref,
      client: clientDoc.name,
      job: createdWork.job,
      billed: numericFee,
      billedTax: numericTax,
      billedFees: numericFees,
      received: 0,
      taxationAmount: 0,
      feesAmount: 0,
    });
  }

  if (repeat?.frequency) {
    const months = Array.isArray(repeat.months) ? repeat.months : [];
    const nextCreateDate = nextCycleIso(dueDate, repeat.frequency, repeat.createDay || '1', months);
    if (!repeat.endDate || nextCreateDate <= repeat.endDate) {
      await RecurringSchedule.create({
        ref: clientDoc.ref,
        client: clientDoc.name,
        jobBase: job,
        jobType: jobCategory(jobType),
        staffKey,
        staffLabel,
        fee: numericFee,
        checklist: cleanChecklist.map((c) => c.label),
        frequency: repeat.frequency,
        months,
        createDay: repeat.createDay || '1',
        dueDay: repeat.dueDay || '20',
        nextCreateDate,
        endDate: repeat.endDate || '',
        active: true,
      });
    }
  }

  res.status(201).json({ work: createdWork, fee: createdFee });
}

export async function toggleChecklist(req, res) {
  const idOrRef = decodeURIComponent(req.params.ref);
  const index = Number(req.body.index);
  const done = Boolean(req.body.done);

  if (!Number.isInteger(index) || index < 0) {
    return res.status(400).json({ error: 'Valid checklist index is required.' });
  }

  const rebuildSub = (item) => {
    const parts = [
      ...(item.repeat?.frequency ? [`Repeat ${item.repeat.frequency}`] : []),
      ...(item.checklist || []).map((c) => (c.done ? `${c.label} ✓` : c.label)),
    ];
    return parts.join(' • ');
  };

  if (!isDBConnected()) {
    const item = memoryStore.work.find((w) => w._id === idOrRef || w.ref === idOrRef);
    if (!item) return res.status(404).json({ error: 'Work item not found.' });
    if (!item.checklist || !item.checklist[index]) {
      return res.status(404).json({ error: 'Checklist step not found.' });
    }
    item.checklist[index].done = done;
    item.sub = rebuildSub(item);
    return res.json({ work: item });
  }

  const item = await Work.findOne(idFilter(idOrRef));
  if (!item) return res.status(404).json({ error: 'Work item not found.' });
  if (!item.checklist || !item.checklist[index]) {
    return res.status(404).json({ error: 'Checklist step not found.' });
  }
  item.checklist[index].done = done;
  item.sub = rebuildSub(item);
  await item.save();
  res.json({ work: item });
}

export async function updateDelayReason(req, res) {
  const idOrRef = decodeURIComponent(req.params.ref);
  const delayReason = String(req.body.delayReason || '').trim();

  if (!isDBConnected()) {
    const item = memoryStore.work.find((w) => w._id === idOrRef || w.ref === idOrRef);
    if (!item) return res.status(404).json({ error: 'Work item not found.' });
    item.delayReason = delayReason;
    return res.json({ work: item });
  }

  const item = await Work.findOneAndUpdate(
    idFilter(idOrRef),
    { delayReason },
    { new: true },
  );
  if (!item) return res.status(404).json({ error: 'Work item not found.' });
  res.json({ work: item });
}

export async function getCompletedWork(req, res) {
  if (!isDBConnected()) {
    const items = [...(memoryStore.completedWork || [])].sort(
      (a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0),
    );
    return res.json({ work: items });
  }
  const items = await Work.find({ status: 'Completed' }).sort({ completedAt: -1, updatedAt: -1 }).lean();
  res.json({ work: items });
}

export async function completeWork(req, res) {
  const idOrRef = decodeURIComponent(req.params.ref);
  const delayReason = req.body?.delayReason !== undefined ? String(req.body.delayReason).trim() : undefined;
  const completedAt = new Date();
  const completedBy = req.user?.name || '';

  if (!isDBConnected()) {
    const idx = memoryStore.work.findIndex((w) => w._id === idOrRef || w.ref === idOrRef);
    if (idx === -1) return res.status(404).json({ error: 'Work item not found.' });
    const [doneItem] = memoryStore.work.splice(idx, 1);
    if (delayReason !== undefined) doneItem.delayReason = delayReason;
    doneItem.status = 'Completed';
    doneItem.completedAt = completedAt;
    doneItem.completedBy = completedBy;
    memoryStore.completedWork = memoryStore.completedWork || [];
    memoryStore.completedWork.unshift(doneItem);
    memoryStore.completed += 1;
    return res.json({ id: idOrRef, completed: memoryStore.completed });
  }

  const update = {
    status: 'Completed',
    completedAt,
    completedBy,
    ...(delayReason !== undefined ? { delayReason } : {}),
  };
  const updated = await Work.findOneAndUpdate(idFilter(idOrRef), update, { new: true });
  if (!updated) return res.status(404).json({ error: 'Work item not found.' });

  const state = await TrackerState.findOneAndUpdate(
    { key: 'default' },
    { $inc: { completedCount: 1 } },
    { new: true },
  );

  res.json({ id: updated._id, completed: state?.completedCount ?? 0 });
}

export async function recordReceipt(req, res) {
  const idOrRef = decodeURIComponent(req.params.ref);
  const taxationAmount = Math.max(0, Number(req.body.taxationAmount) || 0);
  const feesAmount = Math.max(0, Number(req.body.feesAmount) || 0);
  const hasSplit = req.body.taxationAmount !== undefined || req.body.feesAmount !== undefined;
  const amount = hasSplit ? taxationAmount + feesAmount : Number(req.body.amount);
  const modeValue = req.body.mode;
  const date = String(req.body.date || '').trim();
  const utr = String(req.body.utr || '').trim();
  const totalKey = PAYMENT_MODE_KEYS[modeValue] || modeValue;

  if (!amount || amount <= 0) {
    return res.status(400).json({ error: 'Valid positive amount is required.' });
  }

  const receiptEntry = { date, taxationAmount, feesAmount, amount, mode: modeValue || '', utr };

  if (!isDBConnected()) {
    const fee = memoryStore.fees.find((f) => f._id === idOrRef || f.ref === idOrRef);
    if (!fee) return res.status(404).json({ error: 'Fee record not found.' });
    fee.received += amount;
    fee.taxationAmount = (fee.taxationAmount || 0) + taxationAmount;
    fee.feesAmount = (fee.feesAmount || 0) + feesAmount;
    fee.receipts = [...(fee.receipts || []), receiptEntry];
    memoryStore.fees = memoryStore.fees.filter((f) => f.billed !== f.received);
    memoryStore.modes[totalKey] = (memoryStore.modes[totalKey] || 0) + amount;
    return res.json({ fees: memoryStore.fees, modes: memoryStore.modes });
  }

  const fee = await Fee.findOneAndUpdate(
    idFilter(idOrRef),
    {
      $inc: { received: amount, taxationAmount, feesAmount },
      $push: { receipts: receiptEntry },
    },
    { new: true },
  );
  if (!fee) return res.status(404).json({ error: 'Fee record not found.' });

  const state = await TrackerState.findOneAndUpdate(
    { key: 'default' },
    { $inc: { [`modes.${totalKey}`]: amount } },
    { new: true },
  ).lean();

  const pendingFees = await Fee.find({ $expr: { $lt: ['$received', '$billed'] } }).sort({ createdAt: 1 }).lean();
  res.json({ fees: pendingFees, modes: state?.modes || memoryStore.modes });
}
