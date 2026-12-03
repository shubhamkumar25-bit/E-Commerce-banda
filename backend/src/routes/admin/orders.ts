import { Router, Request, Response } from 'express';
import { Order } from '../../models/Order';
import { Product } from '../../models/Product';
import { Category } from '../../models/Category';
import { User } from '../../models/User';
import { Payment } from '../../models/Payment';

const router = Router();

const ALLOWED_ORDER_STATUSES = [
  'placed',
  'confirmed',
  'processing',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'return_requested',
  'returned',
  'refunded'
];

const ALLOWED_PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded'];

// GET /api/admin/orders — List & filter orders
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = 1, limit = 20, status, paymentStatus, search } = req.query;
    const query: any = {};

    if (status && status !== 'all') {
      query.orderStatus = status;
    }

    if (paymentStatus && paymentStatus !== 'all') {
      query.paymentStatus = paymentStatus;
    }

    if (search) {
      query.$or = [
        { orderId: { $regex: search as string, $options: 'i' } },
        { 'customer.name': { $regex: search as string, $options: 'i' } },
        { 'customer.mobile': { $regex: search as string, $options: 'i' } }
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;
    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json({
      success: true,
      data: {
        orders,
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
});

// GET /api/admin/orders/stats — Comprehensive Admin Dashboard KPIs
router.get('/stats', async (_req: Request, res: Response): Promise<void> => {
  try {
    const [
      totalOrders,
      totalProducts,
      totalCategories,
      lowStockProducts,
      pendingOrders,
      processingOrders,
      packedOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      returnRequestedOrders,
      returnedOrders,
      registeredUsersCount,
      orderMobiles
    ] = await Promise.all([
      Order.countDocuments(),
      Product.countDocuments(),
      Category.countDocuments(),
      Product.countDocuments({ stock: { $lte: 10 } }),
      Order.countDocuments({ orderStatus: 'placed' }),
      Order.countDocuments({ orderStatus: { $in: ['confirmed', 'processing'] } }),
      Order.countDocuments({ orderStatus: 'packed' }),
      Order.countDocuments({ orderStatus: { $in: ['shipped', 'out_for_delivery'] } }),
      Order.countDocuments({ orderStatus: 'delivered' }),
      Order.countDocuments({ orderStatus: 'cancelled' }),
      Order.countDocuments({ orderStatus: 'return_requested' }),
      Order.countDocuments({ orderStatus: 'returned' }),
      User.countDocuments({ isGuest: false }),
      Order.distinct('customer.mobile')
    ]);

    const totalCustomers = Math.max(registeredUsersCount, orderMobiles.length);

    const revenueResult = await Order.aggregate([
      { $match: { paymentStatus: 'paid', orderStatus: { $nin: ['cancelled', 'refunded'] } } },
      { $group: { _id: null, total: { $sum: '$pricing.total' } } }
    ]);
    const totalRevenue = revenueResult[0]?.total || 0;

    const recentOrders = await Order.find().sort({ createdAt: -1 }).limit(10);

    const monthlyStats = await Order.aggregate([
      { $match: { paymentStatus: 'paid', orderStatus: { $nin: ['cancelled', 'refunded'] } } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          sales: { $sum: '$pricing.total' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 6 },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    res.json({
      success: true,
      data: {
        totalOrders,
        totalProducts,
        totalCategories,
        totalCustomers,
        registeredUsersCount,
        lowStockProducts,
        pendingOrders,
        processingOrders,
        packedOrders,
        shippedOrders,
        deliveredOrders,
        cancelledOrders,
        returnRequestedOrders,
        returnedOrders,
        totalRevenue,
        recentOrders,
        monthlyStats
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
});

// GET /api/admin/orders/:id
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const order = await Order.findById(req.params.id).populate('items.product', 'name images volume');
    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }
    res.json({ success: true, data: order });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
});

// PUT /api/admin/orders/:id/status — Update order status, tracking, courier, stock restoration
router.put('/:id/status', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      orderStatus,
      paymentStatus,
      trackingNumber,
      courierName,
      note,
      estimatedDelivery
    } = req.body;

    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    if (orderStatus !== undefined) {
      if (!ALLOWED_ORDER_STATUSES.includes(orderStatus)) {
        res.status(400).json({ success: false, message: 'Invalid order status' });
        return;
      }

      if (orderStatus !== order.orderStatus) {
        if ((orderStatus === 'cancelled' || orderStatus === 'returned') && !order.stockRestored) {
          for (const item of order.items) {
            if (item.product) {
              await Product.findByIdAndUpdate(item.product, {
                $inc: { stock: item.quantity, totalSold: -item.quantity }
              });
            }
          }
          order.stockRestored = true;
        }

        order.orderStatus = orderStatus;
        order.statusHistory.push({
          status: orderStatus,
          timestamp: new Date(),
          note: note?.trim() || `Status updated to ${orderStatus.replace(/_/g, ' ')}`
        });
      }
    }

    if (paymentStatus !== undefined) {
      if (!ALLOWED_PAYMENT_STATUSES.includes(paymentStatus)) {
        res.status(400).json({ success: false, message: 'Invalid payment status' });
        return;
      }
      order.paymentStatus = paymentStatus;
      await Payment.findOneAndUpdate({ orderId: order.orderId }, { status: paymentStatus });
    }

    if (trackingNumber !== undefined) {
      order.trackingNumber = trackingNumber.trim();
    }

    if (courierName !== undefined) {
      order.courierName = courierName.trim();
    }

    if (estimatedDelivery !== undefined) {
      order.estimatedDelivery = estimatedDelivery ? new Date(estimatedDelivery) : undefined;
    }

    await order.save();

    res.json({
      success: true,
      message: 'Order status and details updated successfully',
      data: order
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
});

export default router;
