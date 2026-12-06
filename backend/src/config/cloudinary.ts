import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME?.trim() || '',
  api_key: process.env.CLOUDINARY_API_KEY?.trim() || '',
  api_secret: process.env.CLOUDINARY_API_SECRET?.trim() || '',
  secure: true
});

export const isCloudinaryConfigured = (): boolean => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || '';
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim() || '';
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || '';
  return Boolean(
    cloudName &&
    cloudName !== 'placeholder_cloud_name' &&
    apiKey &&
    apiSecret
  );
};

export default cloudinary;
