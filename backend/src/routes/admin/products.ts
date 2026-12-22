import { Router, Request, Response } from 'express';
import { Product } from '../../models/Product';
import { parsePagination } from '../../utils/pagination';
import { escapeRegex, parseSearchTerm } from '../../utils/safeRegex';

const router = Router();

// GET /api/admin/products
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 20, search, category } = req.query;
    const query: any = {};

    if (category && category !== 'all') {
      query.category = category;
    }

    const searchTerm = parseSearchTerm(search);
    if (searchTerm) {
      const pattern = escapeRegex(searchTerm);
      query.$or = [
        { name: { $regex: pattern, $options: 'i' } },
        { sku: { $regex: pattern, $options: 'i' } }
      ];
    }

    const { page: pageNum, limit: limitNum, skip } = parsePagination(page, limit, 20, 100);
    const total = await Product.countDocuments(query);
    const products = await Product.find(query)
      .populate('category', 'name slug')
      .sort({ createdAt: -1 })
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

// GET /api/admin/products/low-stock
router.get('/low-stock', async (req: Request, res: Response): Promise<void> => {
  try {
    const lowStockProducts = await Product.find({ stock: { $lte: 10 } })
      .populate('category', 'name')
      .sort({ stock: 1 });

    res.json({ success: true, data: lowStockProducts });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
});

// PATCH /api/admin/products/:id/toggle-status
router.patch('/:id/toggle-status', async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }

    product.isActive = !product.isActive;
    await product.save();

    res.json({
      success: true,
      message: `Product ${product.isActive ? 'activated' : 'deactivated'}`,
      data: product
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
});

export default router;

