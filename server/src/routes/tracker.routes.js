import { Router } from 'express';
import {
  completeWork,
  createClient,
  createStaff,
  createWork,
  getBootstrap,
  recordReceipt,
  toggleChecklist,
} from '../controllers/tracker.controller.js';

const router = Router();

router.get('/bootstrap', getBootstrap);
router.post('/clients', createClient);
router.post('/staff', createStaff);
router.post('/work', createWork);
router.patch('/work/:ref/checklist', toggleChecklist);
router.patch('/work/:ref/complete', completeWork);
router.post('/fees/:ref/receipt', recordReceipt);

export default router;
