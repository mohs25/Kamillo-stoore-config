import { Router } from 'express';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import productRoutes from './productRoutes.js';
import customerRoutes from './customerRoutes.js';
import saleRoutes from './saleRoutes.js';
import orderRoutes from './orderRoutes.js';
import inventoryRoutes from './inventoryRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import reportRoutes from './reportRoutes.js';
import settingsRoutes from './settingsRoutes.js';
import backupRoutes from './backupRoutes.js';
import deliveryRoutes from './deliveryRoutes.js';
import deliveryActionRoutes from './deliveryActionRoutes.js';
import shippingRoutes from './shippingRoutes.js';
import printTemplateRoutes from './printTemplateRoutes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'local-enterprise-erp' });
});

router.use('/auth', authRoutes);
router.use('/employees', userRoutes);
router.use('/products', productRoutes);
router.use('/customers', customerRoutes);
router.use('/sales', saleRoutes);
router.use('/orders', orderRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/reports', reportRoutes);
router.use('/settings', settingsRoutes);
router.use('/backups', backupRoutes);
router.use('/delivery-companies', deliveryRoutes);
router.use('/delivery-actions', deliveryActionRoutes);
router.use('/shipping-prices', shippingRoutes);
router.use('/print-templates', printTemplateRoutes);

export default router;
