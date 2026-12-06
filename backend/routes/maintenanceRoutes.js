import { Router } from 'express';
import { requireRole } from '../middleware/requireRole.js';
import {
  listMaintenance,
  getMaintenance,
  createMaintenance,
  updateMaintenance,
  deleteMaintenance,
} from '../controllers/maintenanceController.js';

const router = Router();

router.get('/', listMaintenance);
router.post('/', createMaintenance);
router.get('/:id', getMaintenance);
router.put('/:id', requireRole('admin'), updateMaintenance);
router.delete('/:id', requireRole('admin'), deleteMaintenance);

export default router;
