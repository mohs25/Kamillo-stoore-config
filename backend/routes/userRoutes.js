import { Router } from 'express';
import * as userController from '../controllers/userController.js';
import validate from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { idParamSchema, passwordResetSchema, userCreateSchema, userUpdateSchema } from '../middleware/validators.js';

const router = Router();

router.use(authenticate, authorize('admin'));
router.get('/', userController.list);
router.post('/', validate(userCreateSchema), userController.create);
router.get('/:id', validate(idParamSchema, 'params'), userController.get);
router.put('/:id', validate(idParamSchema, 'params'), validate(userUpdateSchema), userController.update);
router.patch('/:id/disable', validate(idParamSchema, 'params'), userController.disable);
router.patch('/:id/reset-password', validate(idParamSchema, 'params'), validate(passwordResetSchema), userController.resetPassword);

export default router;
