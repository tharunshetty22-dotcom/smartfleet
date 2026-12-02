import { Router } from 'express';
import { askAi } from '../controllers/aiController.js';

const router = Router();

router.post('/ask', askAi);

export default router;