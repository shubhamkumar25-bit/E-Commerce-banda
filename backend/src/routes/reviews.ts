import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { Review } from '../models/Review';
import { Product } from '../models/Product';
import { Order } from '../models/Order';
import { adminAuth } from '../middleware/auth';
import { publicFormLimiter } from '../middleware/rateLimit';

const router = Router();

const recalculateProductRating = async (productId: any): Promise<void> => {
  const approvedReviews = await Review.find({
    product: productId,
    isApproved: true,
    isVerifiedPurchase: true
  });
  const avg = approvedReviews.length > 0
    ? approvedReviews.reduce((sum, review) => sum + review.rating, 0) / approvedReviews.length
    : 0;

  await Product.findByIdAndUpdate(productId, {
    averageRating: Math.round(avg * 10) / 10,
    totalReviews: approvedReviews.length
  });
};

// GET /api/reviews/featured/list — Approved verified reviews across store for testimonials
router.get('/featured/list', async (_req: Request, res: Response): Promise<void> => {
  try {
    const reviews = await Review.find({
      isApproved: true,
      isVerifiedPurchase: true,
      rating: { $gte: 4 }
    })
      .populate('product', 'name slug')
      .sort({ createdAt: -1 })
      .limit(6);

    res.json({ success: true, data: reviews });
  } catch (error: any) {
    console.error('Featured reviews error:', error);
    res.status(500).json({ success: false, message: 'Unable to load reviews.' });
  }
});

// GET /api/reviews/:productId
router.get('/:productId', async (req: Request, res: Response): Promise<void> => {
  try {
    const reviews = await Review.find({
      product: req.params.productId,
      isApproved: true,
      isVerifiedPurchase: true
    }).sort({ createdAt: -1 });

    res.json({ success: true, data: reviews });
  } catch (error: any) {
    console.error('Product reviews error:', error);
    res.status(500).json({ success: false, message: 'Unable to load reviews.' });
  }
});

// POST /api/reviews — Customer submit review
router.post('/', publicFormLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const productId = typeof req.body.productId === 'string' ? req.body.productId.trim() : '';
    const customerName = typeof req.body.customerName === 'string' ? req.body.customerName.trim() : '';
    const customerMobile = typeof req.body.customerMobile === 'string' ? req.body.customerMobile.trim() : '';
    const orderId = typeof req.body.orderId === 'string' ? req.body.orderId.trim().toUpperCase() : '';
    const rating = Number(req.body.rating);
    const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
    const comment = typeof req.body.comment === 'string' ? req.body.comment.trim() : '';

    if (!mongoose.isValidObjectId(productId) || !customerName || !customerMobile || !orderId || !rating || !comment) {
      res.status(400).json({ success: false, message: 'Product, customer, delivered order, rating and comment are required' });
      return;
    }
    if (
      customerName.length > 80 ||
      customerMobile.length > 20 ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5 ||
      title.length > 120 ||
      comment.length > 2000
    ) {
      res.status(400).json({ success: false, message: 'Please check the rating and length of your review.' });
      return;
    }

    const verifiedOrder = await Order.findOne({
      orderId,
      'customer.mobile': customerMobile,
      orderStatus: 'delivered',
      'items.product': productId
    });
    if (!verifiedOrder) {
      res.status(403).json({ success: false, message: 'A delivered order for this product and phone number is required to submit a verified review' });
      return;
    }

    const duplicate = await Review.exists({
      order: verifiedOrder._id,
      product: productId
    });
    if (duplicate) {
      res.status(409).json({ success: false, message: 'You have already reviewed this product for this order.' });
      return;
    }

    const review = await Review.create({
      product: productId,
      order: verifiedOrder._id,
      customerName,
      customerMobile,
      rating,
      title: title || undefined,
      comment,
      isApproved: false,
      isVerifiedPurchase: true
    });

    res.status(201).json({
      success: true,
      message: 'Thank you for your feedback! Your review has been submitted for moderation.',
      data: review
    });
  } catch (error: any) {
    console.error('Review submission error:', error);
    res.status(400).json({ success: false, message: 'Unable to submit review. Please check your details and try again.' });
  }
});

// PATCH /api/reviews/:id/approve (Admin)
router.patch('/:id/approve', adminAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      res.status(404).json({ success: false, message: 'Review not found' });
      return;
    }
    if (!review.isVerifiedPurchase) {
      res.status(403).json({ success: false, message: 'Only verified-purchase reviews can be approved' });
      return;
    }
    review.isApproved = true;
    await review.save();

    await recalculateProductRating(review.product);

    res.json({ success: true, message: 'Review approved', data: review });
  } catch (error: any) {
    console.error('Approve review error:', error);
    res.status(500).json({ success: false, message: 'Unable to approve review.' });
  }
});

// DELETE /api/reviews/:id (Admin)
router.delete('/:id', adminAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) {
      res.status(404).json({ success: false, message: 'Review not found' });
      return;
    }

    await recalculateProductRating(review.product);

    res.json({ success: true, message: 'Review removed' });
  } catch (error: any) {
    console.error('Delete review error:', error);
    res.status(500).json({ success: false, message: 'Unable to remove review.' });
  }
});

export default router;
