import { Router } from 'express';
import * as deliveryController from '../controllers/deliveryController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { idParamSchema } from '../middleware/validators.js';

const router = Router();

router.use(authenticate);
router.get('/', deliveryController.list);
router.get('/:id', validate(idParamSchema, 'params'), deliveryController.get);
router.patch('/:id/config', authorize('admin'), validate(idParamSchema, 'params'), deliveryController.updateConfig);

export default router;
