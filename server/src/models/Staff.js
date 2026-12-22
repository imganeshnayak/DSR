import mongoose from 'mongoose';

const staffSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true },
    label: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: '', trim: true, lowercase: true },
    role: { type: String, default: '', trim: true },
  },
  { timestamps: true },
);

export default mongoose.model('Staff', staffSchema);
