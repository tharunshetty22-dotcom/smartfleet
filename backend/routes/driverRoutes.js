import { Router } from 'express';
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
router.put('/:id', updateDriver);
router.delete('/:id', blockIfAssigned, deleteDriver);

export default router;