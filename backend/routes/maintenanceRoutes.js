import { Router } from 'express';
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
router.put('/:id', updateMaintenance);
router.delete('/:id', deleteMaintenance);

export default router;