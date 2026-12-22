import { Router, Request, Response } from 'express';
import { Category } from '../models/Category';
import { Product } from '../models/Product';
import { adminAuth } from '../middleware/auth';
import { upload } from '../middleware/upload';
import {
  uploadImageBuffer,
  deleteCloudinaryImage,
  extractCloudinaryPublicId
} from '../services/cloudinaryService';

const router = Router();

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'category';

const generateUniqueSlug = async (base: string, excludeId?: string): Promise<string> => {
  let slug = base;
  let counter = 1;
  while (await Category.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    slug = `${base}-${counter}`;
    counter += 1;
  }
  return slug;
};

const isSafeImageUrl = (value: unknown): value is string => {
  if (typeof value !== 'string') return false;
  const url = value.trim();
  if (!url) return false;
  const lower = url.toLowerCase();
  return !(lower.startsWith('blob:') || lower.startsWith('data:') || lower.startsWith('file:') || lower.includes('fakepath'));
};

// GET /api/categories
router.get('/', async (_req: Request, res: Response): Promise<void> => {
  try {
    const categories = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
    res.json({ success: true, data: categories });
  } catch (error: any) {
    console.error('Load categories error:', error);
    res.status(500).json({ success: false, message: 'Unable to load categories.' });
  }
});

router.get('/admin/all', adminAuth, async (_req: Request, res: Response): Promise<void> => {
  try {
    const categories = await Category.find().sort({ sortOrder: 1, name: 1 });
    res.json({ success: true, data: categories });
  } catch (error: any) {
    console.error('Load admin categories error:', error);
    res.status(500).json({ success: false, message: 'Unable to load categories.' });
  }
});

// POST /api/categories (Admin)
router.post('/', adminAuth, upload.single('image'), async (req: Request, res: Response): Promise<void> => {
  let uploadedPublicId = '';
  try {
    const categoryName = String(req.body.nameEnglish || req.body.name || '').trim();
    if (!categoryName || categoryName.length > 120) {
      res.status(400).json({ success: false, message: 'Category name is required (max 120 characters).' });
      return;
    }

    let image = isSafeImageUrl(req.body.image) ? req.body.image.trim() : '';
    if (req.file?.buffer) {
      const uploaded = await uploadImageBuffer(req.file.buffer, { folder: 'categories' });
      image = uploaded.url;
      uploadedPublicId = uploaded.publicId;
    }

    const sortOrder = Number(req.body.sortOrder ?? 0);
    if (!Number.isFinite(sortOrder)) {
      if (uploadedPublicId) await deleteCloudinaryImage(uploadedPublicId);
      res.status(400).json({ success: false, message: 'Sort order must be a number.' });
      return;
    }

    const slug = await generateUniqueSlug(slugify(categoryName));

    const category = await Category.create({
      name: categoryName,
      nameHindi: String(req.body.nameHindi || '').trim(),
      nameEnglish: String(req.body.nameEnglish || categoryName).trim(),
      slug,
      description: String(req.body.description || '').trim(),
      descriptionHindi: String(req.body.descriptionHindi || '').trim(),
      descriptionEnglish: String(req.body.descriptionEnglish || req.body.description || '').trim(),
      image,
      sortOrder,
      isActive: req.body.isActive === undefined ? true : (req.body.isActive === 'true' || req.body.isActive === true)
    });

    res.status(201).json({ success: true, message: 'Category created', data: category });
  } catch (error: any) {
    if (uploadedPublicId) await deleteCloudinaryImage(uploadedPublicId);
    if (error?.code === 11000) {
      res.status(409).json({ success: false, message: 'A category with this name already exists.' });
      return;
    }
    console.error('Create category error:', error);
    res.status(400).json({ success: false, message: 'Unable to create category. Check the entered values.' });
  }
});

// PUT /api/categories/:id (Admin)
router.put('/:id', adminAuth, upload.single('image'), async (req: Request, res: Response): Promise<void> => {
  let uploadedPublicId = '';
  try {
    const existing = await Category.findById(req.params.id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Category not found' });
      return;
    }

    const updateData: Record<string, any> = {};

    if (req.body.nameEnglish !== undefined || req.body.name !== undefined) {
      const name = String(req.body.nameEnglish || req.body.name || '').trim();
      if (!name || name.length > 120) {
        res.status(400).json({ success: false, message: 'Category name is required (max 120 characters).' });
        return;
      }
      updateData.name = name;
      updateData.nameEnglish = name;
    }
    if (req.body.nameHindi !== undefined) updateData.nameHindi = String(req.body.nameHindi).trim();
    if (req.body.description !== undefined) updateData.description = String(req.body.description).trim();
    if (req.body.descriptionHindi !== undefined) updateData.descriptionHindi = String(req.body.descriptionHindi).trim();
    if (req.body.descriptionEnglish !== undefined) updateData.descriptionEnglish = String(req.body.descriptionEnglish).trim();
    if (req.body.sortOrder !== undefined) {
      const sortOrder = Number(req.body.sortOrder);
      if (!Number.isFinite(sortOrder)) {
        res.status(400).json({ success: false, message: 'Sort order must be a number.' });
        return;
      }
      updateData.sortOrder = sortOrder;
    }
    if (req.body.isActive !== undefined) {
      updateData.isActive = req.body.isActive === 'true' || req.body.isActive === true;
    }

    if (req.file?.buffer) {
      const uploaded = await uploadImageBuffer(req.file.buffer, { folder: 'categories' });
      uploadedPublicId = uploaded.publicId;
      updateData.image = uploaded.url;
    } else if (req.body.image !== undefined && isSafeImageUrl(req.body.image)) {
      updateData.image = req.body.image.trim();
    }

    const category = await Category.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true
    });
    if (!category) {
      if (uploadedPublicId) await deleteCloudinaryImage(uploadedPublicId);
      res.status(404).json({ success: false, message: 'Category not found' });
      return;
    }

    // Clean up the replaced image after a successful save.
    if (uploadedPublicId && existing.image && existing.image !== category.image) {
      const oldPublicId = extractCloudinaryPublicId(existing.image);
      if (oldPublicId) await deleteCloudinaryImage(oldPublicId);
    }

    res.json({ success: true, message: 'Category updated', data: category });
  } catch (error: any) {
    if (uploadedPublicId) await deleteCloudinaryImage(uploadedPublicId);
    if (error?.code === 11000) {
      res.status(409).json({ success: false, message: 'A category with this name already exists.' });
      return;
    }
    console.error('Update category error:', error);
    res.status(400).json({ success: false, message: 'Unable to update category. Check the entered values.' });
  }
});

// DELETE /api/categories/:id (Admin)
router.delete('/:id', adminAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const productCount = await Product.countDocuments({ category: req.params.id });
    if (productCount > 0) {
      res.status(409).json({
        success: false,
        message: `Category cannot be deleted while ${productCount} product${productCount === 1 ? '' : 's'} are assigned to it. Reassign products first.`
      });
      return;
    }
    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) {
      res.status(404).json({ success: false, message: 'Category not found' });
      return;
    }

    const publicId = category.image ? extractCloudinaryPublicId(category.image) : null;
    if (publicId) await deleteCloudinaryImage(publicId);

    res.json({ success: true, message: 'Category deleted' });
  } catch (error: any) {
    console.error('Delete category error:', error);
    res.status(500).json({ success: false, message: 'Unable to delete category.' });
  }
});

export default router;
