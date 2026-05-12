import { Router } from 'express';
import * as shippingController from '../controllers/shippingController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { idParamSchema } from '../middleware/validators.js';
import { z } from 'zod';

const router = Router();

const upsertSchema = z.object({
  delivery_company_id: z.coerce.number().int().positive(),
  wilaya: z.string().trim().min(1).max(80),
  delivery_type: z.enum(['home', 'office']).default('home'),
  price: z.coerce.number().min(0)
});

router.use(authenticate);
router.get('/', shippingController.list);
router.get('/calculate', shippingController.calculate);
router.post('/', authorize('admin'), validate(upsertSchema), shippingController.upsert);
router.delete('/:id', authorize('admin'), validate(idParamSchema, 'params'), shippingController.remove);

export default router;
