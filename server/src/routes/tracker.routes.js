import { Router } from 'express';
import {
  completeWork,
  createClient,
  createStaff,
  createWork,
  getBootstrap,
  recordReceipt,
  toggleChecklist,
  updateDelayReason,
} from '../controllers/tracker.controller.js';
import { requireAuth, requirePrincipal } from '../middleware/auth.middleware.js';

const router = Router();

router.use(requireAuth);
router.get('/bootstrap', getBootstrap);
router.post('/clients', createClient);
router.post('/staff', requirePrincipal, createStaff);
router.post('/work', createWork);
router.patch('/work/:ref/checklist', toggleChecklist);
router.patch('/work/:ref/delay-reason', updateDelayReason);
router.patch('/work/:ref/complete', completeWork);
router.post('/fees/:ref/receipt', recordReceipt);

export default router;
