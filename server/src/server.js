import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import app from './app.js';
import { connectDB } from './config/db.js';
import { ensureSeeded } from './utils/seedData.js';
import { processDueRecurrences } from './utils/recurring.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const PORT = process.env.PORT || 5000;

const connected = await connectDB();
if (process.env.NODE_ENV === 'production' && process.env.MONGO_URI && !connected) {
  console.error('MongoDB is required in production — exiting so the platform can restart the service.');
  process.exit(1);
}
await ensureSeeded();
await processDueRecurrences();
setInterval(() => {
  processDueRecurrences().catch((err) => console.error('Recurring job check failed:', err));
}, 6 * 60 * 60 * 1000);
app.listen(PORT, '0.0.0.0', () => console.log(`Server running on http://localhost:${PORT}`));
