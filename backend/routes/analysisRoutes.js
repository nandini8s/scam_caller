import { Router } from 'express';
import { analyzeCall } from '../controllers/analysisController.js';

const router = Router();

router.post('/', analyzeCall);

export default router;
