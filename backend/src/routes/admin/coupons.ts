import { Router, Request, Response } from 'express';
import { Coupon } from '../../models/Coupon';

const router = Router();

const CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{1,29}$/;

interface CouponInput {
  code?: string;
  type?: 'percentage' | 'fixed';
  value?: number;
  minOrderValue?: number;
  maxDiscount?: number | null;
  usageLimit?: number | null;
  expiryDate?: Date | null;
  isActive?: boolean;
  description?: string;
}

const parseOptionalNumber = (
  raw: unknown,
  field: string,
  min: number
): { ok: true; value: number | null | undefined } | { ok: false; message: string } => {
  if (raw === undefined) return { ok: true, value: undefined };
  if (raw === null || raw === '') return { ok: true, value: null };
  const value = Number(raw);
  if (!Number.isFinite(value) || value < min) {
    return { ok: false, message: `${field} must be a number of ${min} or more.` };
  }
  return { ok: true, value };
};

const parseCouponInput = (
  body: any,
  isUpdate: boolean
): { ok: true; data: CouponInput } | { ok: false; message: string } => {
  if (!body || typeof body !== 'object') {
    return { ok: false, message: 'Invalid coupon payload.' };
  }

  const data: CouponInput = {};

  if (body.code !== undefined || !isUpdate) {
    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    if (!CODE_PATTERN.test(code)) {
      return { ok: false, message: 'Coupon code must be 2–30 characters using letters, numbers, hyphens or underscores.' };
    }
    data.code = code;
  }

  if (body.type !== undefined || !isUpdate) {
    if (body.type !== 'percentage' && body.type !== 'fixed') {
      return { ok: false, message: 'Coupon type must be percentage or fixed.' };
    }
    data.type = body.type;
  }

  if (body.value !== undefined || !isUpdate) {
    const value = Number(body.value);
    if (!Number.isFinite(value) || value <= 0) {
      return { ok: false, message: 'Discount value must be a positive number.' };
    }
    data.value = value;
  }

  if (body.minOrderValue !== undefined) {
    const parsed = parseOptionalNumber(body.minOrderValue, 'Minimum order value', 0);
    if (!parsed.ok) return { ok: false, message: (parsed as { message: string }).message };
    data.minOrderValue = parsed.value === null ? 0 : parsed.value;
  }

  if (body.maxDiscount !== undefined) {
    const parsed = parseOptionalNumber(body.maxDiscount, 'Maximum discount', 0);
    if (!parsed.ok) return { ok: false, message: (parsed as { message: string }).message };
    data.maxDiscount = parsed.value ?? null;
  }

  if (body.usageLimit !== undefined) {
    const parsed = parseOptionalNumber(body.usageLimit, 'Usage limit', 1);
    if (!parsed.ok) return { ok: false, message: (parsed as { message: string }).message };
    if (parsed.value !== null && parsed.value !== undefined && !Number.isInteger(parsed.value)) {
      return { ok: false, message: 'Usage limit must be a whole number.' };
    }
    data.usageLimit = parsed.value ?? null;
  }

  if (body.expiryDate !== undefined) {
    if (body.expiryDate === null || body.expiryDate === '') {
      data.expiryDate = null;
    } else {
      const date = new Date(body.expiryDate);
      if (Number.isNaN(date.getTime())) {
        return { ok: false, message: 'Expiry date is invalid.' };
      }
      data.expiryDate = date;
    }
  }

  if (body.isActive !== undefined) {
    data.isActive = body.isActive === true || body.isActive === 'true';
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string' || body.description.length > 200) {
      return { ok: false, message: 'Description must be at most 200 characters.' };
    }
    data.description = body.description.trim();
  }

  if (data.type === 'percentage' && data.value !== undefined && data.value > 100) {
    return { ok: false, message: 'Percentage discount cannot exceed 100%.' };
  }

  return { ok: true, data };
};

// GET /api/admin/coupons
router.get('/', async (_req: Request, res: Response): Promise<void> => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ success: true, data: coupons });
  } catch (error: any) {
    console.error('Load coupons error:', error);
    res.status(500).json({ success: false, message: 'Unable to load coupons.' });
  }
});

// POST /api/admin/coupons
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = parseCouponInput(req.body, false);
    if (!parsed.ok) {
      res.status(400).json({ success: false, message: (parsed as { message: string }).message });
      return;
    }

    const coupon = await Coupon.create({
      code: parsed.data.code,
      type: parsed.data.type,
      value: parsed.data.value,
      minOrderValue: parsed.data.minOrderValue ?? 0,
      maxDiscount: parsed.data.maxDiscount ?? undefined,
      usageLimit: parsed.data.usageLimit ?? undefined,
      expiryDate: parsed.data.expiryDate ?? undefined,
      isActive: parsed.data.isActive === undefined ? true : parsed.data.isActive,
      description: parsed.data.description ?? ''
    });
    res.status(201).json({ success: true, message: 'Coupon created successfully', data: coupon });
  } catch (error: any) {
    if (error?.code === 11000) {
      res.status(409).json({ success: false, message: 'A coupon with this code already exists.' });
      return;
    }
    console.error('Create coupon error:', error);
    res.status(400).json({ success: false, message: 'Unable to create coupon. Check the entered values.' });
  }
});

// PUT /api/admin/coupons/:id
router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const existing = await Coupon.findById(req.params.id);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Coupon not found' });
      return;
    }

    const parsed = parseCouponInput(req.body, true);
    if (!parsed.ok) {
      res.status(400).json({ success: false, message: (parsed as { message: string }).message });
      return;
    }

    const updateData: Record<string, any> = { ...parsed.data };
    if (updateData.maxDiscount === null) updateData.maxDiscount = undefined;
    if (updateData.usageLimit === null) updateData.usageLimit = undefined;
    if (updateData.expiryDate === null) updateData.expiryDate = undefined;

    const effectiveType = updateData.type ?? existing.type;
    const effectiveValue = updateData.value ?? existing.value;
    if (effectiveType === 'percentage' && effectiveValue > 100) {
      res.status(400).json({ success: false, message: 'Percentage discount cannot exceed 100%.' });
      return;
    }

    const coupon = await Coupon.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true
    });
    res.json({ success: true, message: 'Coupon updated successfully', data: coupon });
  } catch (error: any) {
    if (error?.code === 11000) {
      res.status(409).json({ success: false, message: 'A coupon with this code already exists.' });
      return;
    }
    console.error('Update coupon error:', error);
    res.status(400).json({ success: false, message: 'Unable to update coupon. Check the entered values.' });
  }
});

// DELETE /api/admin/coupons/:id
router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) {
      res.status(404).json({ success: false, message: 'Coupon not found' });
      return;
    }
    res.json({ success: true, message: 'Coupon deleted successfully' });
  } catch (error: any) {
    console.error('Delete coupon error:', error);
    res.status(500).json({ success: false, message: 'Unable to delete coupon.' });
  }
});

export default router;
