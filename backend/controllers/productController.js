import path from 'path';
import env from '../config/env.js';
import asyncHandler from '../utils/asyncHandler.js';
import * as productService from '../services/productService.js';

const publicUploadPath = (file) => `/uploads/${path.relative(env.UPLOAD_DIR, file.path).replaceAll(path.sep, '/')}`;

export const list = asyncHandler((req, res) => res.json(productService.listProducts(req.query)));
export const get = asyncHandler((req, res) => res.json(productService.getProduct(req.params.id)));
export const create = asyncHandler((req, res) => res.status(201).json(productService.createProduct(req.body, req.user.id)));
export const update = asyncHandler((req, res) => res.json(productService.updateProduct(req.params.id, req.body, req.user.id)));
export const disable = asyncHandler((req, res) => res.json(productService.disableProduct(req.params.id, req.user.id)));
export const categories = asyncHandler((_req, res) => res.json(productService.listCategories()));
export const createCategory = asyncHandler((req, res) => res.status(201).json(productService.createCategory(req.body.name)));
export const uploadImage = asyncHandler((req, res) => {
  if (!req.file) {
    res.status(422).json({ message: 'Image file is required', details: null });
    return;
  }
  res.json(productService.updateProductImage(req.params.id, publicUploadPath(req.file), req.user.id));
});
