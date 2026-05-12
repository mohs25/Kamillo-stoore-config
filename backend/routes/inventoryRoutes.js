import { Router } from 'express';
import * as inventoryController from '../controllers/inventoryController.js';
import validate from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { inventoryAdjustmentSchema } from '../middleware/validators.js';

const router = Router();

router.use(authenticate);
router.get('/movements', inventoryController.movements);
router.get('/low-stock', inventoryController.lowStock);
router.post('/adjustments', authorize('admin'), validate(inventoryAdjustmentSchema), inventoryController.adjust);

export default router;
