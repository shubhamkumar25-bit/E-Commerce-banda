import { Request, Response, NextFunction } from 'express';
import multer from 'multer';

export const errorHandler = (err: any, _req: Request, res: Response, _next: NextFunction): void => {
  console.error('Unhandled Error:', err);

  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Image file exceeds the maximum allowed size of 5 MB.'
      : err.code === 'LIMIT_FILE_COUNT'
        ? 'Too many image files selected (maximum 8 allowed).'
        : err.message;
    res.status(400).json({ success: false, message });
    return;
  }

  const status = err.status || err.statusCode || 500;
  const isProduction = process.env.NODE_ENV === 'production';
  const message = status >= 500 && isProduction
    ? 'Internal server error. Please try again later.'
    : (err.message || 'Internal Server Error');

  res.status(status).json({
    success: false,
    message,
    ...(!isProduction && status >= 500 ? { stack: err.stack } : {})
  });
};
