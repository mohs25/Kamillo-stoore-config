import { Router } from 'express';
import * as orderController from '../controllers/orderController.js';
import validate from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { idParamSchema, orderCreateSchema, orderStatusSchema, orderUpdateSchema } from '../middleware/validators.js';

const router = Router();

router.use(authenticate);
router.get('/', orderController.list);
router.post('/', validate(orderCreateSchema), orderController.create);
router.get('/:id', validate(idParamSchema, 'params'), orderController.get);
router.put('/:id', validate(idParamSchema, 'params'), validate(orderUpdateSchema), orderController.update);
router.patch('/:id/status', validate(idParamSchema, 'params'), validate(orderStatusSchema), orderController.updateStatus);

export default router;
