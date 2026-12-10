import { Router } from 'express';
import {
  getAllReputations,
  getReputationByNumber,
} from '../controllers/reputationController.js';

const router = Router();

router.get('/', getAllReputations);
router.get('/:number', getReputationByNumber);

export default router;
