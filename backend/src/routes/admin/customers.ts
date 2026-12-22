import { Router, Request, Response } from 'express';
import { Order } from '../../models/Order';
import { User } from '../../models/User';
import { parsePagination } from '../../utils/pagination';
import { escapeRegex, parseSearchTerm } from '../../utils/safeRegex';

const router = Router();

// GET /api/admin/customers — Combine order customers and registered users
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const matchStage: any = {};
    const userMatch: any = { isGuest: false };

    const searchTerm = parseSearchTerm(search);
    if (searchTerm) {
      const regex = { $regex: escapeRegex(searchTerm), $options: 'i' };
      matchStage.$or = [
        { 'customer.name': regex },
        { 'customer.mobile': regex },
        { 'customer.email': regex }
      ];
      userMatch.$or = [{ name: regex }, { mobile: regex }, { email: regex }];
    }

    const [orderCustomers, registeredUsers] = await Promise.all([
      Order.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: '$customer.mobile',
            name: { $first: '$customer.name' },
            email: { $first: '$customer.email' },
            mobile: { $first: '$customer.mobile' },
            totalOrders: { $sum: 1 },
            totalSpent: { $sum: '$pricing.total' },
            city: { $first: '$shippingAddress.city' },
            state: { $first: '$shippingAddress.state' },
            lastOrderDate: { $max: '$createdAt' }
          }
        },
        { $sort: { lastOrderDate: -1 } }
      ]),
      User.find(userMatch).select('name email mobile addresses createdAt').sort({ createdAt: -1 })
    ]);

    const mergedMap = new Map<string, any>();
    for (const oc of orderCustomers) {
      mergedMap.set(oc.mobile, {
        ...oc,
        isRegistered: false
      });
    }
    for (const u of registeredUsers) {
      const existing = mergedMap.get(u.mobile);
      const defaultAddr = u.addresses?.find((a) => a.isDefault) || u.addresses?.[0];
      if (existing) {
        existing.isRegistered = true;
        existing.email = existing.email || u.email;
        existing.registeredAt = u.createdAt;
      } else {
        mergedMap.set(u.mobile, {
          _id: u._id,
          name: u.name,
          email: u.email,
          mobile: u.mobile,
          totalOrders: 0,
          totalSpent: 0,
          city: defaultAddr?.city || '—',
          state: defaultAddr?.state || '',
          lastOrderDate: u.createdAt,
          isRegistered: true,
          registeredAt: u.createdAt
        });
      }
    }

    const allCustomers = Array.from(mergedMap.values());
    const { page: pageNum, limit: limitNum, skip } = parsePagination(page, limit, 20, 100);

    res.json({
      success: true,
      data: {
        customers: allCustomers.slice(skip, skip + limitNum),
        total: allCustomers.length,
        page: pageNum,
        pages: Math.ceil(allCustomers.length / limitNum)
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
});

// GET /api/admin/customers/:mobile/orders
router.get('/:mobile/orders', async (req: Request, res: Response): Promise<void> => {
  try {
    const orders = await Order.find({ 'customer.mobile': req.params.mobile })
      .sort({ createdAt: -1 });

    res.json({ success: true, data: orders });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
});

export default router;
