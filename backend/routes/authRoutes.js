import { Router } from 'express';
import { login, createManager, listManagers, deleteManager } from '../controllers/authController.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';

const router = Router();

router.post('/login', login);
router.post('/users', requireAuth, requireRole('admin'), createManager);
router.get('/users', requireAuth, requireRole('admin'), listManagers);
router.delete('/users/:id', requireAuth, requireRole('admin'), deleteManager);

export default router;



