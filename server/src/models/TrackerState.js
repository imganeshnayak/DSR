import mongoose from 'mongoose';

const trackerStateSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    nextRefNum: { type: Number, default: 1 },
    completedCount: { type: Number, default: 0 },
    modes: {
      type: Map,
      of: Number,
      default: {
        'Bank Transfer (NEFT / IMPS)': 0,
        UPI: 0,
        'Bank (Cheque / DD)': 0,
        Cash: 0,
      },
    },
  },
  { timestamps: true },
);

export default mongoose.model('TrackerState', trackerStateSchema);
