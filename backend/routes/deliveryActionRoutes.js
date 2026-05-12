import { Router } from 'express';
import * as deliveryActionController from '../controllers/deliveryActionController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { idParamSchema } from '../middleware/validators.js';

const router = Router();

router.use(authenticate);
router.post('/sync-all', authorize('admin'), deliveryActionController.syncAll);
router.post('/:id/send', authorize('admin'), validate(idParamSchema, 'params'), deliveryActionController.sendToDelivery);
router.post('/:id/sync', validate(idParamSchema, 'params'), deliveryActionController.syncStatus);
router.get('/:id/label', validate(idParamSchema, 'params'), deliveryActionController.getLabel);
router.get('/:id/logs', validate(idParamSchema, 'params'), deliveryActionController.getLogs);

export default router;
