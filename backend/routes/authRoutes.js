import { Router } from 'express';
import { login, createManager } from '../controllers/authController.js';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

router.post('/login', login);
router.post('/users', requireAuth, createManager);

export default router;
