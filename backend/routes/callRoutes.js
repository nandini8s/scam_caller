import { Router } from 'express';
import {
  clearCalls,
  getCallDetails,
  getCalls,
  removeCall,
  resetDemoData,
} from '../controllers/callController.js';

const router = Router();

router.get('/', getCalls);
router.post('/reset', resetDemoData);
router.delete('/', clearCalls);
router.get('/:id', getCallDetails);
router.delete('/:id', removeCall);

export default router;
