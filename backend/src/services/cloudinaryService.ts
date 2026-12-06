import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary';

export interface UploadedImageResult {
  url: string;
  publicId: string;
}

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp'
]);

/**
 * Inspect file header bytes to ensure uploaded buffers are real JPEG, PNG, or WebP images.
 */
export const validateImageMagicBytes = (buffer: Buffer): 'jpeg' | 'png' | 'webp' | null => {
  if (!buffer || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }

  return null;
};

/**
 * Extract Cloudinary public_id from a standard res.cloudinary.com secure URL.
 */
export const extractCloudinaryPublicId = (imageUrl?: string): string | null => {
  if (!imageUrl || typeof imageUrl !== 'string') return null;
  if (!imageUrl.includes('res.cloudinary.com')) return null;

  const marker = '/image/upload/';
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return null;

  let afterUpload = imageUrl.slice(idx + marker.length).split('?')[0];
  // Strip optional transformation segments or version segment (e.g. v1733500000/)
  const segments = afterUpload.split('/').filter(Boolean);
  const versionIndex = segments.findIndex((seg) => /^v\d+$/.test(seg));
  const publicParts = versionIndex >= 0 ? segments.slice(versionIndex + 1) : segments;
  if (publicParts.length === 0) return null;

  const joined = publicParts.join('/');
  const dotIdx = joined.lastIndexOf('.');
  return dotIdx > 0 ? joined.slice(0, dotIdx) : joined;
};

/**
 * Upload a validated image buffer directly from memory to Cloudinary.
 */
export const uploadImageBuffer = async (
  buffer: Buffer,
  options?: { folder?: string }
): Promise<UploadedImageResult> => {
  if (!isCloudinaryConfigured()) {
    throw new Error('Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.');
  }

  const detectedType = validateImageMagicBytes(buffer);
  if (!detectedType) {
    const err: any = new Error('Invalid image file content. Only valid JPEG, JPG, PNG, and WebP images are supported.');
    err.status = 400;
    throw err;
  }

  const folder = options?.folder || 'products';

  return new Promise<UploadedImageResult>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ width: 1400, height: 1400, crop: 'limit', quality: 'auto', fetch_format: 'auto' }]
      },
      (error, result) => {
        if (error || !result?.secure_url || !result?.public_id) {
          reject(new Error(error?.message || 'Cloudinary image upload failed.'));
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id
        });
      }
    );

    stream.end(buffer);
  });
};

/**
 * Safely delete an image from Cloudinary by its public_id.
 */
export const deleteCloudinaryImage = async (publicId?: string | null): Promise<boolean> => {
  if (!publicId || !publicId.trim() || !isCloudinaryConfigured()) {
    return false;
  }

  try {
    const result = await cloudinary.uploader.destroy(publicId.trim(), { resource_type: 'image', invalidate: true });
    return result?.result === 'ok' || result?.result === 'not found';
  } catch (error) {
    console.error(`Failed to delete Cloudinary image "${publicId}":`, error);
    return false;
  }
};
