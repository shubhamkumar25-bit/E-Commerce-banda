import { Router, Request, Response } from 'express';
import { WebsiteSettings } from '../../models/WebsiteSettings';
import { isCloudinaryConfigured } from '../../config/cloudinary';

const router = Router();

const STRING_SETTINGS: Record<string, number> = {
  brandName: 120,
  companyName: 120,
  tagline: 240,
  phone: 40,
  email: 120,
  location: 240
};

const NUMERIC_SETTINGS = new Set(['shippingCharge', 'freeShippingMinimum']);
const BOOLEAN_SETTINGS = new Set(['codEnabled']);

const normalizeSettingValue = (
  key: string,
  rawValue: unknown
): { ok: true; value: string | number | boolean } | { ok: false; message: string } => {
  if (Object.prototype.hasOwnProperty.call(STRING_SETTINGS, key)) {
    if (typeof rawValue !== 'string') {
      return { ok: false, message: `${key} must be text.` };
    }
    const value = rawValue.trim();
    if (!value || value.length > STRING_SETTINGS[key]) {
      return { ok: false, message: `${key} is required and must be at most ${STRING_SETTINGS[key]} characters.` };
    }
    if (key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return { ok: false, message: 'Enter a valid email address.' };
    }
    return { ok: true, value };
  }

  if (NUMERIC_SETTINGS.has(key)) {
    if (typeof rawValue !== 'number' && typeof rawValue !== 'string') {
      return { ok: false, message: `${key} must be a number.` };
    }
    if (typeof rawValue === 'string' && rawValue.trim() === '') {
      return { ok: false, message: `${key} cannot be empty.` };
    }
    const value = Number(rawValue);
    if (!Number.isFinite(value) || value < 0 || value > 10_000_000) {
      return { ok: false, message: `${key} must be a valid number of zero or more.` };
    }
    return { ok: true, value };
  }

  if (BOOLEAN_SETTINGS.has(key)) {
    if (rawValue === true || rawValue === 'true') return { ok: true, value: true };
    if (rawValue === false || rawValue === 'false') return { ok: true, value: false };
    return { ok: false, message: `${key} must be true or false.` };
  }

  return { ok: false, message: `Unknown setting "${key}".` };
};

// GET /api/admin/settings/integrations — Safe boolean readiness flags (never exposes secrets)
router.get('/integrations', (_req: Request, res: Response): void => {
  const rpId = process.env.RAZORPAY_KEY_ID?.trim() || '';
  const rpSecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
  const rpWebhook = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || '';
  res.json({
    success: true,
    data: {
      razorpayConfigured: Boolean(rpId && rpSecret && !rpId.includes('placeholder') && !rpSecret.includes('placeholder')),
      razorpayWebhookConfigured: Boolean(rpWebhook && !rpWebhook.includes('placeholder')),
      cloudinaryConfigured: isCloudinaryConfigured(),
      emailResetConfigured: Boolean(process.env.RESEND_API_KEY?.trim())
    }
  });
});

// GET /api/admin/settings
router.get('/', async (_req: Request, res: Response): Promise<void> => {
  try {
    const settings = await WebsiteSettings.find();
    const settingsMap: Record<string, any> = {};
    settings.forEach((s) => {
      settingsMap[s.key] = s.value;
    });
    res.json({ success: true, data: settingsMap });
  } catch (error: any) {
    console.error('Load settings error:', error);
    res.status(500).json({ success: false, message: 'Unable to load settings.' });
  }
});

// POST /api/admin/settings
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { key, value } = req.body || {};
    if (typeof key !== 'string' || !key.trim()) {
      res.status(400).json({ success: false, message: 'Setting key is required.' });
      return;
    }

    const normalized = normalizeSettingValue(key.trim(), value);
    if (!normalized.ok) {
      res.status(400).json({ success: false, message: (normalized as { message: string }).message });
      return;
    }

    const updated = await WebsiteSettings.findOneAndUpdate(
      { key: key.trim() },
      { value: normalized.value },
      { upsert: true, new: true }
    );

    res.json({ success: true, message: 'Setting saved successfully', data: updated });
  } catch (error: any) {
    console.error('Save setting error:', error);
    res.status(500).json({ success: false, message: 'Unable to save setting.' });
  }
});

// POST /api/admin/settings/bulk
router.post('/bulk', async (req: Request, res: Response): Promise<void> => {
  try {
    const settings = req.body;
    if (!settings || typeof settings !== 'object' || Array.isArray(settings)) {
      res.status(400).json({ success: false, message: 'Settings payload must be an object.' });
      return;
    }

    const entries = Object.entries(settings);
    if (entries.length === 0) {
      res.status(400).json({ success: false, message: 'No settings provided.' });
      return;
    }

    const validated: Array<{ key: string; value: string | number | boolean }> = [];
    for (const [key, value] of entries) {
      const normalized = normalizeSettingValue(key, value);
      if (!normalized.ok) {
        res.status(400).json({ success: false, message: (normalized as { message: string }).message });
        return;
      }
      validated.push({ key, value: normalized.value });
    }

    const bulkOps = validated.map(({ key, value }) => ({
      updateOne: {
        filter: { key },
        update: { value },
        upsert: true
      }
    }));

    await WebsiteSettings.bulkWrite(bulkOps);
    res.json({ success: true, message: 'Settings saved successfully' });
  } catch (error: any) {
    console.error('Bulk save settings error:', error);
    res.status(500).json({ success: false, message: 'Unable to save settings.' });
  }
});

export default router;
