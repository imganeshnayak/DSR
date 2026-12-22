import { Router } from 'express';
import { isDBConnected } from '../config/db.js';

const router = Router();

router.get('/health', (req, res) => {
  const db = isDBConnected();
  const ok = db || !process.env.MONGO_URI;
  res.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'degraded', db, uptime: process.uptime() });
});

export default router;
