import multer from 'multer';
import path from 'path';
import { nanoid } from 'nanoid';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const allowedMimeTypes = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, env.UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${nanoid(8)}${extension}`);
  }
});

const fileFilter = (_req, file, cb) => {
  if (!allowedMimeTypes.has(file.mimetype)) {
    cb(new ApiError(415, 'Only PNG, JPG, WEBP, and GIF images are allowed'));
    return;
  }
  cb(null, true);
};

export const imageUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 3 * 1024 * 1024
  }
});
