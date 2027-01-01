import mongoose from 'mongoose';

const repeatSchema = new mongoose.Schema(
  {
    frequency: { type: String, enum: ['Monthly', 'Quarterly', 'Yearly'] },
    months: { type: [Number], default: [] },
    createDay: { type: String },
    dueDay: { type: String },
    endDate: { type: String, default: '' },
  },
  { _id: false },
);

const checklistItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    done: { type: Boolean, default: false },
  },
  { _id: false },
);

const workSchema = new mongoose.Schema(
  {
    ref: { type: String, required: true, trim: true },
    client: { type: String, required: true, trim: true },
    job: { type: String, required: true, trim: true },
    sub: { type: String, default: '', trim: true },
    dueDate: { type: String, required: true },
    dueLabel: { type: String, default: '' },
    urgent: { type: Boolean, default: false },
    group: { type: String, default: 'jan' },
    jobType: { type: String, default: 'Other' },
    staffKey: { type: String, required: true },
    staffLabel: { type: String, required: true },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Waiting for Client', 'Completed'],
      default: 'Pending',
    },
    fee: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    feesAmount: { type: Number, default: 0, min: 0 },
    repeat: { type: repeatSchema, default: null },
    checklist: { type: [checklistItemSchema], default: [] },
    delayReason: { type: String, default: '', trim: true },
    completedAt: { type: Date, default: null },
    completedBy: { type: String, default: '', trim: true },
  },
  { timestamps: true },
);

export default mongoose.model('Work', workSchema);
