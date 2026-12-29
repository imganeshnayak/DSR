import mongoose from 'mongoose';

const clientSchema = new mongoose.Schema(
  {
    ref: { type: String, trim: true, unique: true, sparse: true },
    name: { type: String, required: true, trim: true, unique: true },
    type: { type: String, default: '', trim: true },
    contact: { type: String, default: '', trim: true },
    phone: { type: String, default: '', trim: true },
    email: { type: String, default: '', trim: true },
    dobOrIncorp: { type: String, default: '', trim: true },
    reference: { type: String, default: '', trim: true },
    address: { type: String, default: '', trim: true },
    pan: { type: String, default: '', trim: true, uppercase: true },
    gstin: { type: String, default: '', trim: true, uppercase: true },
    tan: { type: String, default: '', trim: true, uppercase: true },
    cin: { type: String, default: '', trim: true, uppercase: true },
    aadhaar: { type: String, default: '', trim: true },
    itrForm: { type: String, default: '', trim: true },
    gstScheme: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },
  },
  { timestamps: true },
);

export default mongoose.model('Client', clientSchema);
