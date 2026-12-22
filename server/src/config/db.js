import mongoose from 'mongoose';

let dbConnected = false;

export function isDBConnected() {
  return dbConnected && mongoose.connection.readyState === 1;
}

export async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.warn('MONGO_URI not set — using in-memory store');
    return false;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
    dbConnected = true;
    console.log('MongoDB connected');
    return true;
  } catch (err) {
    console.warn(`MongoDB unavailable (${err.message}) — using in-memory store`);
    dbConnected = false;
    return false;
  }
}
