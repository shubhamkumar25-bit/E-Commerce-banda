import { Router, Request, Response } from 'express';
import { LeadershipProfile, LeadershipProfileType } from '../models/LeadershipProfile';
import { adminAuth } from '../middleware/auth';
import { upload } from '../middleware/upload';
import {
  uploadImageBuffer,
  deleteCloudinaryImage,
  extractCloudinaryPublicId
} from '../services/cloudinaryService';

const router = Router();
const VALID_PROFILE_TYPES = new Set<LeadershipProfileType>(['founder', 'co-founder', 'partner', 'team-member']);

const isTemporaryOrInvalidUrl = (url: string): boolean => {
  const lower = url.trim().toLowerCase();
  return (
    lower.startsWith('blob:') ||
    lower.startsWith('data:') ||
    lower.startsWith('file:') ||
    lower.includes('fakepath')
  );
};

const parseDisplayOrder = (raw: unknown): number => {
  const value = Number(raw);
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.floor(value));
};

const sanitizeSocialUrl = (raw: unknown): string => {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
};

const parseSocialLinks = (raw: unknown) => {
  let obj: any = raw;
  if (typeof raw === 'string') {
    try {
      obj = JSON.parse(raw);
    } catch {
      obj = {};
    }
  }
  return {
    linkedin: sanitizeSocialUrl(obj?.linkedin),
    instagram: sanitizeSocialUrl(obj?.instagram),
    facebook: sanitizeSocialUrl(obj?.facebook),
    website: sanitizeSocialUrl(obj?.website)
  };
};

const deleteUnreferencedLeadershipImage = async (
  publicId?: string | null,
  imageUrl?: string,
  excludedProfileId?: string
): Promise<void> => {
  const pid = publicId?.trim() || extractCloudinaryPublicId(imageUrl);
  if (!pid) return;

  const filter: any = {
    $or: [{ cloudinaryPublicId: pid }]
  };
  if (imageUrl) {
    filter.$or.push({ image: imageUrl });
  }
  if (excludedProfileId) {
    filter._id = { $ne: excludedProfileId };
  }

  const refCount = await LeadershipProfile.countDocuments(filter);
  if (refCount === 0) {
    await deleteCloudinaryImage(pid);
  }
};

// GET /api/leadership — Public active leadership & partners list
router.get('/', async (_req: Request, res: Response): Promise<void> => {
  try {
    const profiles = await LeadershipProfile.find({ isActive: true })
      .sort({ displayOrder: 1, isFeatured: -1, createdAt: 1 });
    res.json({ success: true, data: profiles });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
});

// GET /api/leadership/admin/all — Admin list (active + inactive)
router.get('/admin/all', adminAuth, async (_req: Request, res: Response): Promise<void> => {
  try {
    const profiles = await LeadershipProfile.find()
      .sort({ displayOrder: 1, createdAt: -1 });
    res.json({ success: true, data: profiles });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
});

// POST /api/leadership/upload — Upload portrait to Cloudinary leadership/ folder
router.post('/upload', adminAuth, upload.single('image'), async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.file?.buffer) {
      res.status(400).json({ success: false, message: 'Please select a valid JPEG, JPG, PNG, or WebP portrait image (max 5 MB).' });
      return;
    }

    const uploaded = await uploadImageBuffer(req.file.buffer, { folder: 'leadership' });
    res.status(201).json({
      success: true,
      message: 'Profile photograph uploaded to Cloudinary',
      data: uploaded
    });
  } catch (error: any) {
    res.status(error?.status || 400).json({
      success: false,
      message: error?.message || 'Failed to upload profile photograph.'
    });
  }
});

// DELETE /api/leadership/upload — Safely remove unused uploaded Cloudinary portrait
router.delete('/upload', adminAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const publicId = typeof req.body?.publicId === 'string' ? req.body.publicId.trim() : '';
    if (!publicId) {
      res.status(400).json({ success: false, message: 'Cloudinary publicId is required.' });
      return;
    }

    await deleteUnreferencedLeadershipImage(publicId);
    res.json({ success: true, message: 'Unused profile image removed.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Failed to delete profile image.' });
  }
});

// POST /api/leadership — Admin create profile
router.post('/', adminAuth, upload.single('image'), async (req: Request, res: Response): Promise<void> => {
  let uploadedPublicId = '';
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const designation = typeof req.body.designation === 'string' ? req.body.designation.trim() : '';
    const biography = typeof req.body.biography === 'string' ? req.body.biography.trim() : '';
    const profileTypeRaw = typeof req.body.profileType === 'string' ? req.body.profileType.trim() : 'team-member';

    if (!name || !designation || !biography) {
      res.status(400).json({ success: false, message: 'Full name, designation, and short biography are required.' });
      return;
    }
    if (!VALID_PROFILE_TYPES.has(profileTypeRaw as LeadershipProfileType)) {
      res.status(400).json({ success: false, message: 'Invalid profile type.' });
      return;
    }

    let imageUrl = typeof req.body.image === 'string' ? req.body.image.trim() : '';
    let cloudinaryPublicId = typeof req.body.cloudinaryPublicId === 'string' ? req.body.cloudinaryPublicId.trim() : '';

    if (req.file?.buffer) {
      const uploaded = await uploadImageBuffer(req.file.buffer, { folder: 'leadership' });
      imageUrl = uploaded.url;
      cloudinaryPublicId = uploaded.publicId;
      uploadedPublicId = uploaded.publicId;
    } else if (imageUrl && isTemporaryOrInvalidUrl(imageUrl)) {
      res.status(400).json({ success: false, message: 'Temporary blob or local browser paths cannot be saved.' });
      return;
    } else if (imageUrl && !cloudinaryPublicId) {
      cloudinaryPublicId = extractCloudinaryPublicId(imageUrl) || '';
    }

    const profile = await LeadershipProfile.create({
      name,
      designation,
      profileType: profileTypeRaw,
      biography,
      image: imageUrl,
      cloudinaryPublicId,
      socialLinks: parseSocialLinks(req.body.socialLinks),
      isFeatured: req.body.isFeatured === 'true' || req.body.isFeatured === true,
      displayOrder: parseDisplayOrder(req.body.displayOrder),
      isActive: req.body.isActive === undefined ? true : (req.body.isActive === 'true' || req.body.isActive === true)
    });

    res.status(201).json({ success: true, message: 'Leadership profile created', data: profile });
  } catch (error: any) {
    if (uploadedPublicId) {
      await deleteCloudinaryImage(uploadedPublicId);
    }
    res.status(error?.status || 400).json({ success: false, message: error.message || 'Failed to create profile' });
  }
});

// PUT /api/leadership/:id — Admin update profile & clean up replaced Cloudinary image
router.put('/:id', adminAuth, upload.single('image'), async (req: Request, res: Response): Promise<void> => {
  let newlyUploadedPublicId = '';
  try {
    const existing = await LeadershipProfile.findById(req.params.id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Leadership profile not found' });
      return;
    }

    const oldImage = existing.image;
    const oldPublicId = existing.cloudinaryPublicId;

    const updateData: any = {};

    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name) {
        res.status(400).json({ success: false, message: 'Full name cannot be empty.' });
        return;
      }
      updateData.name = name;
    }
    if (req.body.designation !== undefined) {
      const designation = String(req.body.designation).trim();
      if (!designation) {
        res.status(400).json({ success: false, message: 'Designation cannot be empty.' });
        return;
      }
      updateData.designation = designation;
    }
    if (req.body.biography !== undefined) {
      const biography = String(req.body.biography).trim();
      if (!biography) {
        res.status(400).json({ success: false, message: 'Biography cannot be empty.' });
        return;
      }
      updateData.biography = biography;
    }
    if (req.body.profileType !== undefined) {
      const pt = String(req.body.profileType).trim();
      if (!VALID_PROFILE_TYPES.has(pt as LeadershipProfileType)) {
        res.status(400).json({ success: false, message: 'Invalid profile type.' });
        return;
      }
      updateData.profileType = pt;
    }

    if (req.file?.buffer) {
      const uploaded = await uploadImageBuffer(req.file.buffer, { folder: 'leadership' });
      updateData.image = uploaded.url;
      updateData.cloudinaryPublicId = uploaded.publicId;
      newlyUploadedPublicId = uploaded.publicId;
    } else if (req.body.image !== undefined) {
      const rawImg = String(req.body.image || '').trim();
      if (rawImg && isTemporaryOrInvalidUrl(rawImg)) {
        res.status(400).json({ success: false, message: 'Temporary blob or local browser paths cannot be saved.' });
        return;
      }
      updateData.image = rawImg;
      updateData.cloudinaryPublicId = rawImg
        ? (typeof req.body.cloudinaryPublicId === 'string' && req.body.cloudinaryPublicId.trim()
          ? req.body.cloudinaryPublicId.trim()
          : (extractCloudinaryPublicId(rawImg) || ''))
        : '';
    }

    if (req.body.socialLinks !== undefined) {
      updateData.socialLinks = parseSocialLinks(req.body.socialLinks);
    }
    if (req.body.isFeatured !== undefined) {
      updateData.isFeatured = req.body.isFeatured === 'true' || req.body.isFeatured === true;
    }
    if (req.body.displayOrder !== undefined) {
      updateData.displayOrder = parseDisplayOrder(req.body.displayOrder);
    }
    if (req.body.isActive !== undefined) {
      updateData.isActive = req.body.isActive === 'true' || req.body.isActive === true;
    }

    const updated = await LeadershipProfile.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!updated) {
      if (newlyUploadedPublicId) await deleteCloudinaryImage(newlyUploadedPublicId);
      res.status(404).json({ success: false, message: 'Leadership profile not found' });
      return;
    }

    // Delete replaced Cloudinary portrait only after DB update succeeds & no other profile references it
    if (
      (oldPublicId || extractCloudinaryPublicId(oldImage)) &&
      updated.cloudinaryPublicId !== oldPublicId &&
      updated.image !== oldImage
    ) {
      await deleteUnreferencedLeadershipImage(oldPublicId, oldImage, String(existing._id));
    }

    res.json({ success: true, message: 'Leadership profile updated', data: updated });
  } catch (error: any) {
    if (newlyUploadedPublicId) {
      await deleteCloudinaryImage(newlyUploadedPublicId);
    }
    res.status(error?.status || 400).json({ success: false, message: error.message || 'Failed to update profile' });
  }
});

// DELETE /api/leadership/:id — Admin delete profile & clean up Cloudinary image
router.delete('/:id', adminAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const deleted = await LeadershipProfile.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Leadership profile not found' });
      return;
    }

    await deleteUnreferencedLeadershipImage(deleted.cloudinaryPublicId, deleted.image, String(deleted._id));
    res.json({ success: true, message: 'Leadership profile deleted' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
});

export default router;
