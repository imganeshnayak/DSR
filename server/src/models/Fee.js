import mongoose from 'mongoose';

const feeSchema = new mongoose.Schema(
  {
    ref: { type: String, required: true, trim: true },
    client: { type: String, required: true, trim: true },
    job: { type: String, default: '', trim: true },
    billed: { type: Number, required: true, min: 0 },
    received: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

export default mongoose.model('Fee', feeSchema);
