import mongoose from 'mongoose';

const receiptSchema = new mongoose.Schema(
  {
    date: { type: String, default: '' },
    taxationAmount: { type: Number, default: 0, min: 0 },
    feesAmount: { type: Number, default: 0, min: 0 },
    amount: { type: Number, required: true, min: 0 },
    mode: { type: String, default: '' },
    utr: { type: String, default: '', trim: true },
  },
  { _id: false },
);

const feeSchema = new mongoose.Schema(
  {
    ref: { type: String, required: true, trim: true },
    client: { type: String, required: true, trim: true },
    job: { type: String, default: '', trim: true },
    billed: { type: Number, required: true, min: 0 },
    billedTax: { type: Number, default: 0, min: 0 },
    billedFees: { type: Number, default: 0, min: 0 },
    received: { type: Number, default: 0, min: 0 },
    taxationAmount: { type: Number, default: 0, min: 0 },
    feesAmount: { type: Number, default: 0, min: 0 },
    receipts: { type: [receiptSchema], default: [] },
  },
  { timestamps: true },
);

export default mongoose.model('Fee', feeSchema);
