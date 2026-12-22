import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Product, IProductImageAsset } from '../models/Product';
import { Category } from '../models/Category';
import { adminAuth } from '../middleware/auth';
import { upload } from '../middleware/upload';
import { parsePagination } from '../utils/pagination';
import { escapeRegex, parseSearchTerm } from '../utils/safeRegex';
import {
  uploadImageBuffer,
  deleteCloudinaryImage,
  extractCloudinaryPublicId,
  UploadedImageResult
} from '../services/cloudinaryService';

const router = Router();

const isTemporaryOrInvalidUrl = (url: string): boolean => {
  const lower = url.trim().toLowerCase();
  return (
    !lower ||
    lower.startsWith('blob:') ||
    lower.startsWith('data:') ||
    lower.startsWith('file:') ||
    lower.includes('fakepath')
  );
};

const parseJsonArray = <T>(raw: unknown): T[] => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw as T[];
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const normalizeImageAssets = (
  incomingAssets: Array<Partial<IProductImageAsset>>,
  fallbackUrls: string[]
): IProductImageAsset[] => {
  const seenUrls = new Set<string>();
  const normalized: IProductImageAsset[] = [];

  for (const asset of incomingAssets) {
    const url = typeof asset?.url === 'string' ? asset.url.trim() : '';
    if (!url || isTemporaryOrInvalidUrl(url) || seenUrls.has(url)) continue;
    seenUrls.add(url);
    normalized.push({
      url,
      publicId: (typeof asset.publicId === 'string' && asset.publicId.trim())
        ? asset.publicId.trim()
        : (extractCloudinaryPublicId(url) || '')
    });
  }

  for (const rawUrl of fallbackUrls) {
    const url = typeof rawUrl === 'string' ? rawUrl.trim() : '';
    if (!url || isTemporaryOrInvalidUrl(url) || seenUrls.has(url)) continue;
    seenUrls.add(url);
    normalized.push({
      url,
      publicId: extractCloudinaryPublicId(url) || ''
    });
  }

  return normalized;
};

const deleteUnreferencedCloudinaryIds = async (
  candidates: Array<{ publicId?: string; url?: string }>,
  excludedProductId?: string
): Promise<void> => {
  const checked = new Set<string>();

  for (const item of candidates) {
    const pid = item.publicId?.trim() || extractCloudinaryPublicId(item.url);
    if (!pid || checked.has(pid)) continue;
    checked.add(pid);

    const orClauses: any[] = [
      { cloudinaryPublicId: pid },
      { 'imageAssets.publicId': pid }
    ];
    if (item.url) {
      orClauses.push({ image: item.url }, { images: item.url });
    }

    const filter: any = { $or: orClauses };
    if (excludedProductId) {
      filter._id = { $ne: excludedProductId };
    }

    const refCount = await Product.countDocuments(filter);
    if (refCount === 0) {
      await deleteCloudinaryImage(pid);
    }
  }
};

const uploadFilesToCloudinary = async (files: Express.Multer.File[]): Promise<UploadedImageResult[]> => {
  const uploaded: UploadedImageResult[] = [];
  try {
    for (const file of files) {
      const result = await uploadImageBuffer(file.buffer, { folder: 'products' });
      uploaded.push(result);
    }
    return uploaded;
  } catch (error) {
    // Roll back partial batch uploads if one file in a multi-file upload fails
    await Promise.all(uploaded.map((item) => deleteCloudinaryImage(item.publicId)));
    throw error;
  }
};

// POST /api/products/upload (Admin) — Standalone Cloudinary upload returning secure URL + publicId
router.post(
  '/upload',
  adminAuth,
  upload.fields([
    { name: 'image', maxCount: 1 },
    { name: 'images', maxCount: 8 }
  ]),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const fileMap = (req.files as Record<string, Express.Multer.File[]>) || {};
      const files = [...(fileMap.image || []), ...(fileMap.images || [])];

      if (files.length === 0) {
        res.status(400).json({ success: false, message: 'Please select a valid JPEG, JPG, PNG, or WebP image file (max 5 MB).' });
        return;
      }

      const uploaded = await uploadFilesToCloudinary(files);
      res.status(201).json({
        success: true,
        message: uploaded.length > 1 ? 'Images uploaded to Cloudinary' : 'Image uploaded to Cloudinary',
        data: {
          url: uploaded[0].url,
          publicId: uploaded[0].publicId,
          images: uploaded
        }
      });
    } catch (error: any) {
      const status = error?.status || 400;
      res.status(status).json({
        success: false,
        message: error?.message || 'Cloudinary image upload failed.'
      });
    }
  }
);

// DELETE /api/products/upload (Admin) — Cleanup unused uploaded Cloudinary asset safely
router.delete('/upload', adminAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const publicId = typeof req.body?.publicId === 'string' ? req.body.publicId.trim() : '';
    if (!publicId) {
      res.status(400).json({ success: false, message: 'Cloudinary publicId is required.' });
      return;
    }

    const refCount = await Product.countDocuments({
      $or: [{ cloudinaryPublicId: publicId }, { 'imageAssets.publicId': publicId }]
    });

    if (refCount > 0) {
      res.json({ success: true, message: 'Image is referenced by an existing product and was kept.' });
      return;
    }

    await deleteCloudinaryImage(publicId);
    res.json({ success: true, message: 'Unused Cloudinary image removed.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Failed to delete Cloudinary image.' });
  }
});

// GET /api/products
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      category,
      search,
      sort,
      featured,
      bestseller,
      minPrice,
      maxPrice,
      page = 1,
      limit = 12
    } = req.query;

    const query: any = { isActive: true };

    if (category && category !== 'all') {
      const categoryRecord = await Category.findOne({ slug: category, isActive: true }).select('_id');
      if (!categoryRecord) {
        res.json({ success: true, data: { products: [], total: 0, page: Number(page), pages: 0 } });
        return;
      }
      query.category = categoryRecord._id;
    }

    if (featured === 'true') {
      query.isFeatured = true;
    }

    if (bestseller === 'true') {
      query.isBestSeller = true;
    }

    const parsedMinPrice = minPrice !== undefined && minPrice !== '' ? Number(minPrice) : undefined;
    const parsedMaxPrice = maxPrice !== undefined && maxPrice !== '' ? Number(maxPrice) : undefined;
    if (
      (parsedMinPrice !== undefined && (!Number.isFinite(parsedMinPrice) || parsedMinPrice < 0)) ||
      (parsedMaxPrice !== undefined && (!Number.isFinite(parsedMaxPrice) || parsedMaxPrice < 0)) ||
      (parsedMinPrice !== undefined && parsedMaxPrice !== undefined && parsedMinPrice > parsedMaxPrice)
    ) {
      res.status(400).json({ success: false, message: 'Enter a valid price range.' });
      return;
    }
    if (parsedMinPrice !== undefined || parsedMaxPrice !== undefined) {
      query.price = {};
      if (parsedMinPrice !== undefined) query.price.$gte = parsedMinPrice;
      if (parsedMaxPrice !== undefined) query.price.$lte = parsedMaxPrice;
    }

    const searchTerm = parseSearchTerm(search);
    if (searchTerm) {
      const pattern = escapeRegex(searchTerm);
      query.$or = [
        { name: { $regex: pattern, $options: 'i' } },
        { shortDescription: { $regex: pattern, $options: 'i' } },
        { tags: { $regex: pattern, $options: 'i' } }
      ];
    }

    let sortObj: any = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { price: 1 };
    if (sort === 'price_desc') sortObj = { price: -1 };
    if (sort === 'popular') sortObj = { totalSold: -1 };
    if (sort === 'rating') sortObj = { averageRating: -1 };
    if (sort === 'newest') sortObj = { createdAt: -1 };

    const { page: pageNum, limit: limitNum, skip } = parsePagination(page, limit, 12, 50);
    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .populate('category', 'name slug')
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum);

    res.json({
      success: true,
      data: {
        products,
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
});

// GET /api/products/:slug
router.get('/:slug', async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await Product.findOne({
      $or: [{ slug: req.params.slug }, { _id: req.params.slug.match(/^[0-9a-fA-F]{24}$/) ? req.params.slug : null }],
      isActive: true
    }).populate('category', 'name slug');

    if (!product) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }

    const relatedProducts = await Product.find({
      category: product.category,
      _id: { $ne: product._id },
      isActive: true
    }).limit(4);

    res.json({
      success: true,
      data: {
        product,
        relatedProducts
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
});

// POST /api/products (Admin)
router.post('/', adminAuth, upload.array('images', 8), async (req: Request, res: Response): Promise<void> => {
  let newlyUploaded: UploadedImageResult[] = [];
  try {
    const files = (req.files as Express.Multer.File[]) || [];
    if (files.length > 0) {
      newlyUploaded = await uploadFilesToCloudinary(files);
    }

    const rawUrlCandidates: string[] = [];
    if (typeof req.body.image === 'string' && req.body.image.trim()) {
      rawUrlCandidates.push(req.body.image.trim());
    }
    if (typeof req.body.imageUrl === 'string' && req.body.imageUrl.trim()) {
      rawUrlCandidates.push(req.body.imageUrl.trim());
    }
    if (req.body.images) {
      rawUrlCandidates.push(...parseJsonArray<string>(req.body.images));
    }

    for (const candidate of rawUrlCandidates) {
      if (isTemporaryOrInvalidUrl(candidate)) {
        await Promise.all(newlyUploaded.map((item) => deleteCloudinaryImage(item.publicId)));
        res.status(400).json({ success: false, message: 'Temporary blob or local browser file paths cannot be saved.' });
        return;
      }
    }

    const bodyAssets = parseJsonArray<Partial<IProductImageAsset>>(req.body.imageAssets);
    if (typeof req.body.image === 'string' && req.body.image.trim() && req.body.cloudinaryPublicId) {
      bodyAssets.unshift({
        url: req.body.image.trim(),
        publicId: String(req.body.cloudinaryPublicId).trim()
      });
    }

    const imageAssets = normalizeImageAssets(
      [...bodyAssets, ...newlyUploaded],
      rawUrlCandidates
    );
    const images = imageAssets.map((item) => item.url);
    const primaryImage = images[0] || '';
    const primaryPublicId = imageAssets[0]?.publicId || '';

    const ingredients = parseJsonArray<any>(req.body.ingredients);

    let tags: string[] = [];
    if (req.body.tags) {
      tags = typeof req.body.tags === 'string'
        ? req.body.tags.split(',').map((t: string) => t.trim()).filter(Boolean)
        : Array.isArray(req.body.tags)
          ? req.body.tags.map((t: any) => String(t).trim()).filter(Boolean)
          : [];
    }

    const name = String(req.body.name || '').trim();
    const categoryId = String(req.body.category || '').trim();
    const price = Number(req.body.price);
    const salePrice = req.body.salePrice !== undefined && req.body.salePrice !== '' && req.body.salePrice !== null
      ? Number(req.body.salePrice)
      : undefined;
    const stock = Number(req.body.stock ?? 0);

    if (!name || name.length > 160) {
      await Promise.all(newlyUploaded.map((item) => deleteCloudinaryImage(item.publicId)));
      res.status(400).json({ success: false, message: 'Product name is required (max 160 characters).' });
      return;
    }
    if (!mongoose.isValidObjectId(categoryId) || !(await Category.exists({ _id: categoryId }))) {
      await Promise.all(newlyUploaded.map((item) => deleteCloudinaryImage(item.publicId)));
      res.status(400).json({ success: false, message: 'Select a valid product category.' });
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      await Promise.all(newlyUploaded.map((item) => deleteCloudinaryImage(item.publicId)));
      res.status(400).json({ success: false, message: 'Price must be a positive number.' });
      return;
    }
    if (salePrice !== undefined && (!Number.isFinite(salePrice) || salePrice <= 0 || salePrice >= price)) {
      await Promise.all(newlyUploaded.map((item) => deleteCloudinaryImage(item.publicId)));
      res.status(400).json({ success: false, message: 'Sale price must be a positive number lower than the regular price.' });
      return;
    }
    if (!Number.isInteger(stock) || stock < 0) {
      await Promise.all(newlyUploaded.map((item) => deleteCloudinaryImage(item.publicId)));
      res.status(400).json({ success: false, message: 'Stock must be a whole number of zero or more.' });
      return;
    }

    const baseSlug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'product';
    let slug = baseSlug;
    let counter = 1;
    while (await Product.findOne({ slug })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    const product = await Product.create({
      name,
      slug,
      shortDescription: String(req.body.shortDescription || '').trim(),
      description: String(req.body.description || '').trim(),
      category: categoryId,
      image: primaryImage,
      cloudinaryPublicId: primaryPublicId,
      imageAssets,
      images,
      price,
      salePrice,
      volume: req.body.volume ? String(req.body.volume).trim() : '100 g',
      ingredients,
      howToUse: req.body.howToUse ? String(req.body.howToUse).trim() : '',
      storage: req.body.storage ? String(req.body.storage).trim() : '',
      manufacturingInfo: req.body.manufacturingInfo ? String(req.body.manufacturingInfo).trim() : '',
      expiryInfo: req.body.expiryInfo ? String(req.body.expiryInfo).trim() : '',
      stock,
      sku: req.body.sku ? String(req.body.sku).trim() : '',
      isFeatured: req.body.isFeatured === 'true' || req.body.isFeatured === true,
      isBestSeller: req.body.isBestSeller === 'true' || req.body.isBestSeller === true,
      isActive: req.body.isActive === undefined ? true : (req.body.isActive === 'true' || req.body.isActive === true),
      tags,
      metaTitle: req.body.metaTitle ? String(req.body.metaTitle).trim() : '',
      metaDescription: req.body.metaDescription ? String(req.body.metaDescription).trim() : ''
    });

    res.status(201).json({ success: true, message: 'Product created successfully', data: product });
  } catch (error: any) {
    // Clean up newly uploaded Cloudinary files if DB save failed
    await Promise.all(newlyUploaded.map((item) => deleteCloudinaryImage(item.publicId)));
    res.status(error?.status || 400).json({ success: false, message: error.message });
  }
});

// PUT /api/products/:id (Admin)
router.put('/:id', adminAuth, upload.array('images', 8), async (req: Request, res: Response): Promise<void> => {
  let newlyUploaded: UploadedImageResult[] = [];
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }

    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name || name.length > 160) {
        res.status(400).json({ success: false, message: 'Product name is required (max 160 characters).' });
        return;
      }
    }
    if (req.body.category !== undefined) {
      const categoryId = String(req.body.category || '').trim();
      if (!mongoose.isValidObjectId(categoryId) || !(await Category.exists({ _id: categoryId }))) {
        res.status(400).json({ success: false, message: 'Select a valid product category.' });
        return;
      }
    }

    const effectivePrice = req.body.price !== undefined ? Number(req.body.price) : Number(product.price);
    if (!Number.isFinite(effectivePrice) || effectivePrice <= 0) {
      res.status(400).json({ success: false, message: 'Price must be a positive number.' });
      return;
    }
    if (req.body.salePrice !== undefined) {
      if (req.body.salePrice !== '' && req.body.salePrice !== null) {
        const salePrice = Number(req.body.salePrice);
        if (!Number.isFinite(salePrice) || salePrice <= 0 || salePrice >= effectivePrice) {
          res.status(400).json({ success: false, message: 'Sale price must be a positive number lower than the regular price.' });
          return;
        }
      }
    } else if (product.salePrice !== undefined && product.salePrice !== null && Number(product.salePrice) >= effectivePrice) {
      res.status(400).json({ success: false, message: 'Sale price must be lower than the regular price.' });
      return;
    }
    if (req.body.stock !== undefined) {
      const stock = Number(req.body.stock);
      if (!Number.isInteger(stock) || stock < 0) {
        res.status(400).json({ success: false, message: 'Stock must be a whole number of zero or more.' });
        return;
      }
    }

    const oldAssetPool: Array<{ publicId?: string; url?: string }> = [];
    if (product.cloudinaryPublicId || product.image) {
      oldAssetPool.push({ publicId: product.cloudinaryPublicId, url: product.image });
    }
    for (const asset of product.imageAssets || []) {
      oldAssetPool.push({ publicId: asset.publicId, url: asset.url });
    }
    for (const url of product.images || []) {
      oldAssetPool.push({ publicId: extractCloudinaryPublicId(url) || undefined, url });
    }

    const files = (req.files as Express.Multer.File[]) || [];
    if (files.length > 0) {
      newlyUploaded = await uploadFilesToCloudinary(files);
    }

    let finalAssets: IProductImageAsset[];
    const hasExplicitImageUpdate =
      req.body.imageAssets !== undefined ||
      req.body.keepImages !== undefined ||
      req.body.images !== undefined ||
      req.body.image !== undefined ||
      req.body.imageUrl !== undefined ||
      newlyUploaded.length > 0;

    if (hasExplicitImageUpdate) {
      const existingMap = new Map<string, string>();
      for (const a of product.imageAssets || []) {
        if (a.url) existingMap.set(a.url, a.publicId || '');
      }
      if (product.image && product.cloudinaryPublicId) {
        existingMap.set(product.image, product.cloudinaryPublicId);
      }

      const providedAssets = parseJsonArray<Partial<IProductImageAsset>>(req.body.imageAssets);
      const keepUrls = req.body.keepImages !== undefined
        ? parseJsonArray<string>(req.body.keepImages)
        : req.body.images !== undefined
          ? parseJsonArray<string>(req.body.images)
          : providedAssets.length > 0
            ? []
            : product.images;

      const extraUrls: string[] = [...keepUrls];
      if (typeof req.body.image === 'string' && req.body.image.trim()) {
        extraUrls.unshift(req.body.image.trim());
      }
      if (typeof req.body.imageUrl === 'string' && req.body.imageUrl.trim()) {
        extraUrls.push(req.body.imageUrl.trim());
      }

      for (const u of extraUrls) {
        if (isTemporaryOrInvalidUrl(u)) {
          await Promise.all(newlyUploaded.map((item) => deleteCloudinaryImage(item.publicId)));
          res.status(400).json({ success: false, message: 'Temporary blob or local browser file paths cannot be saved.' });
          return;
        }
      }

      const keptWithIds: Partial<IProductImageAsset>[] = extraUrls.map((url) => ({
        url,
        publicId: existingMap.get(url) || extractCloudinaryPublicId(url) || ''
      }));

      finalAssets = normalizeImageAssets([...providedAssets, ...keptWithIds, ...newlyUploaded], []);
    } else {
      finalAssets = normalizeImageAssets(product.imageAssets || [], product.images || []);
    }

    const images = finalAssets.map((item) => item.url);
    const primaryImage = images[0] || '';
    const primaryPublicId = finalAssets[0]?.publicId || '';

    const updateData: any = {
      image: primaryImage,
      cloudinaryPublicId: primaryPublicId,
      imageAssets: finalAssets,
      images
    };

    if (req.body.name !== undefined) updateData.name = String(req.body.name).trim();
    if (req.body.shortDescription !== undefined) updateData.shortDescription = String(req.body.shortDescription).trim();
    if (req.body.description !== undefined) updateData.description = String(req.body.description).trim();
    if (req.body.category !== undefined) updateData.category = req.body.category;
    if (req.body.volume !== undefined) updateData.volume = String(req.body.volume).trim();
    if (req.body.howToUse !== undefined) updateData.howToUse = String(req.body.howToUse).trim();
    if (req.body.storage !== undefined) updateData.storage = String(req.body.storage).trim();
    if (req.body.manufacturingInfo !== undefined) updateData.manufacturingInfo = String(req.body.manufacturingInfo).trim();
    if (req.body.expiryInfo !== undefined) updateData.expiryInfo = String(req.body.expiryInfo).trim();
    if (req.body.sku !== undefined) updateData.sku = String(req.body.sku).trim();
    if (req.body.metaTitle !== undefined) updateData.metaTitle = String(req.body.metaTitle).trim();
    if (req.body.metaDescription !== undefined) updateData.metaDescription = String(req.body.metaDescription).trim();

    if (req.body.ingredients !== undefined) {
      updateData.ingredients = parseJsonArray<any>(req.body.ingredients);
    }

    if (req.body.tags !== undefined) {
      updateData.tags = typeof req.body.tags === 'string'
        ? req.body.tags.split(',').map((t: string) => t.trim()).filter(Boolean)
        : Array.isArray(req.body.tags)
          ? req.body.tags.map((t: any) => String(t).trim()).filter(Boolean)
          : [];
    }

    if (req.body.price !== undefined) updateData.price = Number(req.body.price);
    if (req.body.salePrice !== undefined) updateData.salePrice = req.body.salePrice ? Number(req.body.salePrice) : undefined;
    if (req.body.stock !== undefined) updateData.stock = Number(req.body.stock);
    if (req.body.isFeatured !== undefined) updateData.isFeatured = req.body.isFeatured === 'true' || req.body.isFeatured === true;
    if (req.body.isBestSeller !== undefined) updateData.isBestSeller = req.body.isBestSeller === 'true' || req.body.isBestSeller === true;
    if (req.body.isActive !== undefined) updateData.isActive = req.body.isActive === 'true' || req.body.isActive === true;

    const updated = await Product.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!updated) {
      await Promise.all(newlyUploaded.map((item) => deleteCloudinaryImage(item.publicId)));
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }

    // Delete replaced Cloudinary images ONLY after DB update succeeds & only if not shared by another product
    const activeIds = new Set(finalAssets.map((a) => a.publicId).filter(Boolean));
    const activeUrls = new Set(images);
    const removedCandidates = oldAssetPool.filter((oldItem) => {
      const pid = oldItem.publicId || extractCloudinaryPublicId(oldItem.url);
      if (!pid) return false;
      if (activeIds.has(pid)) return false;
      if (oldItem.url && activeUrls.has(oldItem.url)) return false;
      return true;
    });

    await deleteUnreferencedCloudinaryIds(removedCandidates, String(product._id));

    res.json({ success: true, message: 'Product updated successfully', data: updated });
  } catch (error: any) {
    await Promise.all(newlyUploaded.map((item) => deleteCloudinaryImage(item.publicId)));
    res.status(error?.status || 400).json({ success: false, message: error.message });
  }
});

// DELETE /api/products/:id (Admin)
router.delete('/:id', adminAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }

    const candidates: Array<{ publicId?: string; url?: string }> = [];
    if (product.cloudinaryPublicId || product.image) {
      candidates.push({ publicId: product.cloudinaryPublicId, url: product.image });
    }
    for (const asset of product.imageAssets || []) {
      candidates.push({ publicId: asset.publicId, url: asset.url });
    }
    for (const url of product.images || []) {
      candidates.push({ publicId: extractCloudinaryPublicId(url) || undefined, url });
    }

    await deleteUnreferencedCloudinaryIds(candidates, String(product._id));

    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
