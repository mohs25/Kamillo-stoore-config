import { Router } from 'express';
import * as productController from '../controllers/productController.js';
import validate from '../middleware/validate.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { imageUpload } from '../middleware/upload.js';
import { idParamSchema, productSchema, productUpdateSchema, categorySchema } from '../middleware/validators.js';

const router = Router();

router.use(authenticate);
router.get('/', productController.list);
router.get('/:id', validate(idParamSchema, 'params'), productController.get);
router.post('/', authorize('admin'), validate(productSchema), productController.create);
router.put('/:id', authorize('admin'), validate(idParamSchema, 'params'), validate(productUpdateSchema), productController.update);
router.patch('/:id/disable', authorize('admin'), validate(idParamSchema, 'params'), productController.disable);
router.post('/:id/image', authorize('admin'), validate(idParamSchema, 'params'), imageUpload.single('image'), productController.uploadImage);
router.get('/categories/list', productController.categories);
router.post('/categories', authorize('admin'), validate(categorySchema), productController.createCategory);

export default router;
