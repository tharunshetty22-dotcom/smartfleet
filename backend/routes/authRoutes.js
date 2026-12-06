import { Router } from 'express';
import { login, createManager } from '../controllers/authController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();

router.post('/login', login);
router.post('/users', requireAuth, requireRole('admin'), createManager);

export default router;


