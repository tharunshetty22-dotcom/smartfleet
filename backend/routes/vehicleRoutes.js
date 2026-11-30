import { Router } from 'express';
import {
  listVehicles,
  getVehicle,
  createVehicle,
  updateVehicle,
  deleteVehicle,
} from '../controllers/vehicleController.js';
import { assignDriver } from '../controllers/assignmentController.js';
import { blockIfHasHistory } from '../controllers/maintenanceController.js';

const router = Router();

router.get('/', listVehicles);
router.post('/', createVehicle);
router.get('/:id', getVehicle);
router.put('/:id', updateVehicle);
router.delete('/:id', blockIfHasHistory, deleteVehicle);
router.put('/:id/driver', assignDriver);

export default router;