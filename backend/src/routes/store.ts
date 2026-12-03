import { Router, Request, Response } from 'express';
import { WebsiteSettings } from '../models/WebsiteSettings';
import { Coupon } from '../models/Coupon';
import { isDatabaseConnected } from '../config/database';

const router = Router();

const isRazorpayConfigured = (): boolean => {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  return Boolean(keyId && keySecret && !keyId.includes('placeholder') && !keySecret.includes('placeholder'));
};

router.get('/settings', async (_req: Request, res: Response): Promise<void> => {
  if (!isDatabaseConnected()) {
    res.status(503).json({ success: false, message: 'Store settings are unavailable because the database is disconnected.' });
    return;
  }

  try {
    const settings = await WebsiteSettings.find({
      key: { $in: ['shippingCharge', 'freeShippingMinimum', 'codEnabled'] }
    }).select('key value');
    const values = new Map(settings.map((setting) => [setting.key, setting.value]));
    const shippingCharge = Number(values.get('shippingCharge'));
    const freeShippingMinimum = Number(values.get('freeShippingMinimum'));

    if (
      !values.has('shippingCharge') ||
      !values.has('freeShippingMinimum') ||
      !Number.isFinite(shippingCharge) ||
      shippingCharge < 0 ||
      !Number.isFinite(freeShippingMinimum) ||
      freeShippingMinimum < 0
    ) {
      res.status(503).json({ success: false, message: 'Shipping settings have not been configured by the store.' });
      return;
    }

    res.json({
      success: true,
      data: {
        shippingCharge,
        freeShippingMinimum,
        codEnabled: values.get('codEnabled') === true,
        razorpayEnabled: isRazorpayConfigured()
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error instanceof Error ? error.message : 'Unable to load store settings.' });
  }
});

// GET /api/store/offers — Active promotional coupons for storefront offers banner
router.get('/offers', async (_req: Request, res: Response): Promise<void> => {
  if (!isDatabaseConnected()) {
    res.status(503).json({ success: false, message: 'Database connection unavailable.' });
    return;
  }

  try {
    const now = new Date();
    const coupons = await Coupon.find({
      isActive: true,
      $or: [{ expiryDate: { $exists: false } }, { expiryDate: null }, { expiryDate: { $gt: now } }]
    })
      .select('code type value minOrderValue maxDiscount expiryDate description')
      .sort({ createdAt: -1 })
      .limit(6);

    res.json({ success: true, data: coupons });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Unable to load offers.' });
  }
});

export default router;
