import { Router } from 'express';
import {
  completeWork,
  createClient,
  createStaff,
  createWork,
  getBootstrap,
  getCompletedWork,
  getTransactions,
  recordReceipt,
  toggleChecklist,
  updateClient,
  updateDelayReason,
  updateFee,
  updateStaff,
} from '../controllers/tracker.controller.js';
import { requireAuth, requirePrincipal } from '../middleware/auth.middleware.js';

const router = Router();

router.use(requireAuth);
router.get('/bootstrap', getBootstrap);
router.post('/clients', createClient);
router.patch('/clients/:id', requirePrincipal, updateClient);
router.post('/staff', requirePrincipal, createStaff);
router.patch('/staff/:id', requirePrincipal, updateStaff);
router.post('/work', createWork);
router.get('/work/completed', getCompletedWork);
router.patch('/work/:ref/checklist', toggleChecklist);
router.patch('/work/:ref/delay-reason', updateDelayReason);
router.patch('/work/:ref/complete', completeWork);
router.post('/fees/:ref/receipt', recordReceipt);
router.patch('/fees/:id', requirePrincipal, updateFee);
router.get('/transactions', requirePrincipal, getTransactions);

export default router;
