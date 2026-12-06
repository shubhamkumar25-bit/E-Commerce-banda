import multer from 'multer';
import { ALLOWED_IMAGE_MIME_TYPES } from '../services/cloudinaryService';

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_SIZE_BYTES,
    files: 8
  },
  fileFilter: (_req, file, cb) => {
    const mime = (file.mimetype || '').toLowerCase();
    if (ALLOWED_IMAGE_MIME_TYPES.has(mime)) {
      cb(null, true);
    } else {
      const err: any = new Error('Invalid file type. Only JPEG, JPG, PNG, and WebP images are allowed.');
      err.status = 400;
      cb(err);
    }
  }
});
