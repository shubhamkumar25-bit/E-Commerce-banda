import { Router, Request, Response } from 'express';
import { Blog } from '../models/Blog';
import { adminAuth } from '../middleware/auth';
import { upload } from '../middleware/upload';
import {
  uploadImageBuffer,
  deleteCloudinaryImage,
  extractCloudinaryPublicId
} from '../services/cloudinaryService';
import { parsePagination } from '../utils/pagination';

const router = Router();

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'article';

const generateUniqueSlug = async (base: string, excludeId?: string): Promise<string> => {
  let slug = base;
  let counter = 1;
  while (await Blog.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    slug = `${base}-${counter}`;
    counter += 1;
  }
  return slug;
};

const parseTags = (raw: unknown): string[] => {
  const values: string[] = typeof raw === 'string'
    ? raw.split(',').map((tag) => tag.trim())
    : Array.isArray(raw)
      ? raw.map((tag) => String(tag).trim())
      : [];
  return Array.from(new Set(values.filter(Boolean).map((tag) => tag.slice(0, 40)))).slice(0, 20);
};

const isSafeImageUrl = (value: unknown): value is string => {
  if (typeof value !== 'string') return false;
  const url = value.trim();
  if (!url) return false;
  const lower = url.toLowerCase();
  return !(lower.startsWith('blob:') || lower.startsWith('data:') || lower.startsWith('file:') || lower.includes('fakepath'));
};

const getExcerptOrContent = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : '';

// GET /api/blogs
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 9, tag } = req.query;
    const query: any = { isPublished: true };
    if (typeof tag === 'string' && tag.trim()) {
      query.tags = tag.trim().slice(0, 40);
    }

    const { page: pageNum, limit: limitNum, skip } = parsePagination(page, limit, 9, 50);
    const total = await Blog.countDocuments(query);
    const blogs = await Blog.find(query)
      .sort({ publishedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json({
      success: true,
      data: {
        blogs,
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error: any) {
    console.error('Load blogs error:', error);
    res.status(500).json({ success: false, message: 'Unable to load articles.' });
  }
});

// GET /api/blogs/:slug
router.get('/:slug', async (req: Request, res: Response): Promise<void> => {
  try {
    const blog = await Blog.findOne({
      $or: [{ slug: req.params.slug }, { _id: req.params.slug.match(/^[0-9a-fA-F]{24}$/) ? req.params.slug : null }],
      isPublished: true
    });

    if (!blog) {
      res.status(404).json({ success: false, message: 'Article not found' });
      return;
    }

    const recentBlogs = await Blog.find({ _id: { $ne: blog._id }, isPublished: true })
      .sort({ publishedAt: -1 })
      .limit(3);

    res.json({
      success: true,
      data: {
        blog,
        recentBlogs
      }
    });
  } catch (error: any) {
    console.error('Load blog error:', error);
    res.status(500).json({ success: false, message: 'Unable to load article.' });
  }
});

// POST /api/blogs (Admin)
router.post('/', adminAuth, upload.single('image'), async (req: Request, res: Response): Promise<void> => {
  let uploadedPublicId = '';
  try {
    const title = String(req.body.title || '').trim();
    const excerpt = getExcerptOrContent(req.body.excerpt);
    const content = getExcerptOrContent(req.body.content);

    if (!title || title.length > 180) {
      res.status(400).json({ success: false, message: 'Blog title is required (max 180 characters).' });
      return;
    }
    if (!excerpt || !content) {
      res.status(400).json({ success: false, message: 'Excerpt and content are required.' });
      return;
    }

    let image = isSafeImageUrl(req.body.image) ? req.body.image.trim() : '';
    if (req.file?.buffer) {
      const uploaded = await uploadImageBuffer(req.file.buffer, { folder: 'blogs' });
      image = uploaded.url;
      uploadedPublicId = uploaded.publicId;
    }

    const slug = await generateUniqueSlug(slugify(title));
    const isPublished = req.body.isPublished === 'true' || req.body.isPublished === true;

    const blog = await Blog.create({
      title,
      slug,
      excerpt,
      content,
      image,
      author: String(req.body.author || 'Jeevan Shaili Ayurveda').trim().slice(0, 120),
      tags: parseTags(req.body.tags),
      isPublished,
      metaTitle: String(req.body.metaTitle || '').trim().slice(0, 180),
      metaDescription: String(req.body.metaDescription || '').trim().slice(0, 320),
      publishedAt: isPublished ? new Date() : undefined
    });

    res.status(201).json({ success: true, message: 'Blog published successfully', data: blog });
  } catch (error: any) {
    if (uploadedPublicId) await deleteCloudinaryImage(uploadedPublicId);
    if (error?.code === 11000) {
      res.status(409).json({ success: false, message: 'An article with this title already exists.' });
      return;
    }
    console.error('Create blog error:', error);
    res.status(400).json({ success: false, message: 'Unable to create article. Check the entered values.' });
  }
});

// PUT /api/blogs/:id (Admin)
router.put('/:id', adminAuth, upload.single('image'), async (req: Request, res: Response): Promise<void> => {
  let uploadedPublicId = '';
  try {
    const existing = await Blog.findById(req.params.id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Blog not found' });
      return;
    }

    const updateData: Record<string, any> = {};

    if (req.body.title !== undefined) {
      const title = String(req.body.title || '').trim();
      if (!title || title.length > 180) {
        res.status(400).json({ success: false, message: 'Blog title is required (max 180 characters).' });
        return;
      }
      updateData.title = title;
    }
    if (req.body.excerpt !== undefined) {
      const excerpt = getExcerptOrContent(req.body.excerpt);
      if (!excerpt) {
        res.status(400).json({ success: false, message: 'Excerpt is required.' });
        return;
      }
      updateData.excerpt = excerpt;
    }
    if (req.body.content !== undefined) {
      const content = getExcerptOrContent(req.body.content);
      if (!content) {
        res.status(400).json({ success: false, message: 'Content is required.' });
        return;
      }
      updateData.content = content;
    }
    if (req.body.author !== undefined) {
      updateData.author = String(req.body.author || '').trim().slice(0, 120) || 'Jeevan Shaili Ayurveda';
    }
    if (req.body.tags !== undefined) updateData.tags = parseTags(req.body.tags);
    if (req.body.metaTitle !== undefined) updateData.metaTitle = String(req.body.metaTitle || '').trim().slice(0, 180);
    if (req.body.metaDescription !== undefined) updateData.metaDescription = String(req.body.metaDescription || '').trim().slice(0, 320);
    if (req.body.isPublished !== undefined) {
      const isPublished = req.body.isPublished === 'true' || req.body.isPublished === true;
      updateData.isPublished = isPublished;
      if (isPublished && !existing.publishedAt) updateData.publishedAt = new Date();
    }

    if (req.file?.buffer) {
      const uploaded = await uploadImageBuffer(req.file.buffer, { folder: 'blogs' });
      uploadedPublicId = uploaded.publicId;
      updateData.image = uploaded.url;
    } else if (req.body.image !== undefined && isSafeImageUrl(req.body.image)) {
      updateData.image = req.body.image.trim();
    }

    const blog = await Blog.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true
    });
    if (!blog) {
      if (uploadedPublicId) await deleteCloudinaryImage(uploadedPublicId);
      res.status(404).json({ success: false, message: 'Blog not found' });
      return;
    }

    if (uploadedPublicId && existing.image && existing.image !== blog.image) {
      const oldPublicId = extractCloudinaryPublicId(existing.image);
      if (oldPublicId) await deleteCloudinaryImage(oldPublicId);
    }

    res.json({ success: true, message: 'Blog updated successfully', data: blog });
  } catch (error: any) {
    if (uploadedPublicId) await deleteCloudinaryImage(uploadedPublicId);
    console.error('Update blog error:', error);
    res.status(400).json({ success: false, message: 'Unable to update article. Check the entered values.' });
  }
});

// DELETE /api/blogs/:id (Admin)
router.delete('/:id', adminAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const blog = await Blog.findByIdAndDelete(req.params.id);
    if (!blog) {
      res.status(404).json({ success: false, message: 'Blog not found' });
      return;
    }

    const publicId = blog.image ? extractCloudinaryPublicId(blog.image) : null;
    if (publicId) await deleteCloudinaryImage(publicId);

    res.json({ success: true, message: 'Blog deleted' });
  } catch (error: any) {
    console.error('Delete blog error:', error);
    res.status(500).json({ success: false, message: 'Unable to delete article.' });
  }
});

export default router;
