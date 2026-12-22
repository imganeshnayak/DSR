import express from 'express';
import cors from 'cors';
import healthRoutes from './routes/health.routes.js';
import trackerRoutes from './routes/tracker.routes.js';

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : true,
}));
app.use(express.json());

app.use('/api', healthRoutes);
app.use('/api', trackerRoutes);

app.use((err, req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

export default app;
