import { Router } from 'express';
import * as printTemplateController from '../controllers/printTemplateController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { idParamSchema } from '../middleware/validators.js';
import { z } from 'zod';

const router = Router();

const templateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  paper_size: z.enum(['a4', '80mm']).default('a4'),
  show_logo: z.coerce.boolean().default(true),
  show_phone: z.coerce.boolean().default(true),
  show_notes: z.coerce.boolean().default(true),
  header_text: z.string().trim().max(500).optional().nullable(),
  footer_text: z.string().trim().max(500).optional().nullable(),
  is_default: z.coerce.boolean().default(false)
});

router.use(authenticate);
router.get('/', printTemplateController.list);
router.get('/:id', validate(idParamSchema, 'params'), printTemplateController.get);
router.post('/', authorize('admin'), validate(templateSchema), printTemplateController.create);
router.put('/:id', authorize('admin'), validate(idParamSchema, 'params'), validate(templateSchema.partial()), printTemplateController.update);
router.delete('/:id', authorize('admin'), validate(idParamSchema, 'params'), printTemplateController.remove);
router.patch('/:id/default', authorize('admin'), validate(idParamSchema, 'params'), printTemplateController.setDefault);

export default router;
