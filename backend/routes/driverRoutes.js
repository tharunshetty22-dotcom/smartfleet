import { Router } from 'express';
import { requireRole } from '../middleware/requireRole.js';
import {
  listDrivers,
  getDriver,
  createDriver,
  updateDriver,
  deleteDriver,
} from '../controllers/driverController.js';
import { blockIfAssigned } from '../controllers/assignmentController.js';

const router = Router();

router.get('/', listDrivers);
router.post('/', createDriver);
router.get('/:id', getDriver);
router.put('/:id', requireRole('admin'), updateDriver);
router.delete('/:id', requireRole('admin'), blockIfAssigned, deleteDriver);

export default router;
