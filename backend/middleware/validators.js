import { z } from 'zod';

const id = z.coerce.number().int().positive();
const nullableId = z.preprocess((value) => (value === '' ? null : value), z.coerce.number().int().positive().nullable().optional());
const optionalText = z.preprocess((value) => (value === '' ? null : value), z.string().trim().max(2000).nullable().optional());
const money = z.coerce.number().min(0);
const qty = z.coerce.number().int().positive();
const pricingType = z.enum(['retail', 'half_wholesale', 'wholesale']);

export const idParamSchema = z.object({ id });

export const loginSchema = z.object({
  username: z.string().trim().min(2).max(60),
  password: z.string().min(6).max(128)
});

export const userCreateSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  username: z.string().trim().min(3).max(60).regex(/^[a-zA-Z0-9._-]+$/),
  password: z.string().min(8).max(128),
  role: z.enum(['admin', 'employee']),
  status: z.enum(['active', 'disabled']).default('active')
});

export const userUpdateSchema = z.object({
  full_name: z.string().trim().min(2).max(120).optional(),
  username: z.string().trim().min(3).max(60).regex(/^[a-zA-Z0-9._-]+$/).optional(),
  role: z.enum(['admin', 'employee']).optional(),
  status: z.enum(['active', 'disabled']).optional()
});

export const passwordResetSchema = z.object({
  password: z.string().min(8).max(128)
});

export const customerSchema = z.object({
  full_name: z.string().trim().min(2).max(160),
  phone1: z.string().trim().min(5).max(40),
  phone2: z.string().trim().max(40).optional().nullable(),
  wilaya: z.string().trim().max(80).optional().nullable(),
  municipality: z.string().trim().max(100).optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable()
});

export const productSchema = z.object({
  name: z.string().trim().min(2).max(180),
  sku: z.string().trim().max(80).optional().nullable(),
  barcode: z.string().trim().max(120).optional().nullable(),
  category: z.string().trim().max(120).optional().nullable(),
  description: z.string().trim().max(3000).optional().nullable(),
  image_path: z.string().trim().max(500).optional().nullable(),
  stock_quantity: z.coerce.number().int().min(0).default(0),
  min_stock_alert: z.coerce.number().int().min(0).default(0),
  retail_price: money,
  half_wholesale_price: money,
  wholesale_price: money,
  status: z.enum(['active', 'disabled']).default('active'),
  pieces_per_pack: z.coerce.number().int().positive().optional().nullable(),
  piece_weight: z.coerce.number().min(0).optional().nullable(),
  pack_weight: z.coerce.number().min(0).optional().nullable(),
  box_weight: z.coerce.number().min(0).optional().nullable()
});

export const categorySchema = z.object({
  name: z.string().trim().min(1).max(120)
});

export const productUpdateSchema = productSchema.partial();

const lineItemSchema = z.object({
  product_id: id,
  quantity: qty,
  pricing_type: pricingType.default('retail')
});

export const saleCreateSchema = z.object({
  customer_id: nullableId,
  items: z.array(lineItemSchema).min(1),
  discount: money.default(0),
  notes: optionalText
});

export const saleReturnSchema = z.object({
  reason: z.string().trim().min(2).max(500)
});

export const orderCreateSchema = z.object({
  customer_id: id,
  status: z.enum(['pending', 'confirmed', 'shipped', 'delivered']).default('pending'),
  items: z.array(lineItemSchema).min(1),
  delivery_address: z.string().trim().max(500).optional().nullable(),
  wilaya: z.string().trim().max(80).optional().nullable(),
  municipality: z.string().trim().max(100).optional().nullable(),
  delivery_type: z.enum(['home', 'office']).default('home'),
  shipping_cost: money.default(0),
  delivery_company: z.string().trim().max(120).optional().nullable(),
  tracking_number: z.string().trim().max(120).optional().nullable(),
  shipment_status: z.string().trim().max(60).optional().nullable(),
  discount: money.default(0),
  notes: optionalText
});

export const orderUpdateSchema = z.object({
  delivery_address: z.string().trim().max(500).optional().nullable(),
  wilaya: z.string().trim().max(80).optional().nullable(),
  municipality: z.string().trim().max(100).optional().nullable(),
  delivery_type: z.enum(['home', 'office']).optional(),
  shipping_cost: money.optional(),
  delivery_company: z.string().trim().max(120).optional().nullable(),
  tracking_number: z.string().trim().max(120).optional().nullable(),
  shipment_status: z.string().trim().max(60).optional().nullable(),
  discount: money.optional(),
  notes: optionalText
});

export const orderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'shipped', 'delivered', 'returned', 'cancelled'])
});

export const inventoryAdjustmentSchema = z.object({
  product_id: id,
  mode: z.enum(['delta', 'set']),
  quantity: z.coerce.number().int(),
  reason: z.string().trim().min(2).max(500)
});

export const settingsSchema = z.record(z.string().trim().min(1), z.union([z.string(), z.number(), z.boolean(), z.null()]));

export const backupRestoreSchema = z.object({
  filename: z.string().trim().min(5).max(255).regex(/^[a-zA-Z0-9._-]+$/)
});
