import { Router } from 'express';
import * as saleController from '../controllers/saleController.js';
import validate from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { idParamSchema, saleCreateSchema, saleReturnSchema } from '../middleware/validators.js';

const router = Router();

router.use(authenticate);
router.get('/', saleController.list);
router.post('/', validate(saleCreateSchema), saleController.create);
router.get('/:id', validate(idParamSchema, 'params'), saleController.get);
router.get('/:id/invoice', validate(idParamSchema, 'params'), saleController.invoice);
router.post('/:id/return', authorize('admin'), validate(idParamSchema, 'params'), validate(saleReturnSchema), saleController.returnSale);

export default router;
