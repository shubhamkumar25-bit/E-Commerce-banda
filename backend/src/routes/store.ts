import { Router, Request, Response } from 'express';
import { WebsiteSettings } from '../models/WebsiteSettings';
import { isDatabaseConnected } from '../config/database';

const router = Router();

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
        codEnabled: values.get('codEnabled') === true
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error instanceof Error ? error.message : 'Unable to load store settings.' });
  }
});

export default router;
