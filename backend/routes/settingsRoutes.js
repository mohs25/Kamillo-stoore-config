import { Router } from 'express';
import * as settingsController from '../controllers/settingsController.js';
import validate from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { settingsSchema } from '../middleware/validators.js';

const router = Router();

router.get('/', authenticate, settingsController.get);
router.put('/', authenticate, authorize('admin'), validate(settingsSchema), settingsController.update);

export default router;
