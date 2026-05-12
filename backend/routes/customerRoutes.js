import { Router } from 'express';
import * as customerController from '../controllers/customerController.js';
import validate from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { customerSchema, idParamSchema } from '../middleware/validators.js';

const router = Router();

router.use(authenticate);
router.get('/', customerController.list);
router.post('/', validate(customerSchema), customerController.create);
router.get('/:id', validate(idParamSchema, 'params'), customerController.get);
router.get('/:id/history', validate(idParamSchema, 'params'), customerController.history);
router.put('/:id', validate(idParamSchema, 'params'), validate(customerSchema), customerController.update);
router.delete('/:id', authorize('admin'), validate(idParamSchema, 'params'), customerController.remove);

export default router;
