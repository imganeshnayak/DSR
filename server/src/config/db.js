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

  const attempts = process.env.NODE_ENV === 'production' ? 3 : 1;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      dbConnected = true;
      console.log('MongoDB connected');
      return true;
    } catch (err) {
      if (attempt < attempts) {
        console.warn(`MongoDB connection attempt ${attempt}/${attempts} failed: ${err.message} — retrying...`);
        await new Promise((resolve) => setTimeout(resolve, 2000 * attempt));
      } else {
        console.warn(`MongoDB unavailable (${err.message}) — using in-memory store`);
        dbConnected = false;
        return false;
      }
    }
  }
  return false;
}
