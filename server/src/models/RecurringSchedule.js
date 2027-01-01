import mongoose from 'mongoose';

const recurringScheduleSchema = new mongoose.Schema(
  {
    ref: { type: String, required: true, trim: true },
    client: { type: String, required: true, trim: true },
    jobBase: { type: String, required: true, trim: true },
    jobType: { type: String, default: 'Other', trim: true },
    staffKey: { type: String, required: true },
    staffLabel: { type: String, required: true },
    fee: { type: Number, default: 0, min: 0 },
    checklist: { type: [String], default: [] },
    frequency: { type: String, enum: ['Monthly', 'Quarterly', 'Yearly'], required: true },
    months: { type: [Number], default: [] },
    createDay: { type: String, default: '1' },
    dueDay: { type: String, default: '20' },
    nextCreateDate: { type: String, required: true },
    endDate: { type: String, default: '' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export default mongoose.model('RecurringSchedule', recurringScheduleSchema);
