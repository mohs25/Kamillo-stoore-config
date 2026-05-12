import { Router } from 'express';
import * as backupController from '../controllers/backupController.js';
import validate from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { backupRestoreSchema } from '../middleware/validators.js';

const router = Router();

router.use(authenticate, authorize('admin'));
router.get('/', backupController.list);
router.post('/', backupController.create);
router.post('/restore', validate(backupRestoreSchema), backupController.restore);

export default router;
