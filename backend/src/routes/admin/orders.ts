import { Router, Request, Response } from 'express';
import { Order } from '../../models/Order';
import { Product } from '../../models/Product';
import { Category } from '../../models/Category';
import { User } from '../../models/User';
import { Payment } from '../../models/Payment';
import { parsePagination } from '../../utils/pagination';
import { escapeRegex, parseSearchTerm } from '../../utils/safeRegex';
import { releaseOrderReservations } from '../../services/orderReservations';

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

/**
 * Allowed forward transitions for the order lifecycle.
 * Terminal states (cancelled / refunded) cannot transition further.
 * `refunded` is intentionally only set by the refund service.
 */
const ORDER_STATUS_TRANSITIONS: Record<string, string[]> = {
  placed: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['out_for_delivery', 'delivered'],
  out_for_delivery: ['delivered'],
  delivered: ['return_requested'],
  return_requested: ['returned', 'delivered'],
  returned: [],
  cancelled: [],
  refunded: []
};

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

    const searchTerm = parseSearchTerm(search);
    if (searchTerm) {
      const pattern = escapeRegex(searchTerm);
      query.$or = [
        { orderId: { $regex: pattern, $options: 'i' } },
        { 'customer.name': { $regex: pattern, $options: 'i' } },
        { 'customer.mobile': { $regex: pattern, $options: 'i' } }
      ];
    }

    const { page: pageNum, limit: limitNum, skip } = parsePagination(page, limit, 20, 100);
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
    res.status(500).json({ success: false, message: 'Unable to load orders.' });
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
    res.status(500).json({ success: false, message: 'Unable to load dashboard statistics.' });
  }
});

// GET /api/admin/orders/:id
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const order = await Order.findById(req.params.id).populate('items.product', 'name images image volume');
    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }
    res.json({ success: true, data: order });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Unable to load order.' });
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
    } = req.body || {};

    const order = await Order.findById(req.params.id);
    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    if (paymentStatus !== undefined) {
      if (typeof paymentStatus !== 'string' || !ALLOWED_PAYMENT_STATUSES.includes(paymentStatus)) {
        res.status(400).json({ success: false, message: 'Invalid payment status' });
        return;
      }

      if (paymentStatus !== order.paymentStatus) {
        if (order.paymentStatus === 'refunded') {
          res.status(400).json({ success: false, message: 'A refunded order cannot be changed back to another payment status.' });
          return;
        }
        if (paymentStatus === 'refunded') {
          res.status(400).json({ success: false, message: 'Use the Process Refund action to record a refund.' });
          return;
        }
        if (order.paymentMethod === 'razorpay') {
          res.status(400).json({
            success: false,
            message: 'Online payment status is managed automatically by Razorpay verification/webhooks and cannot be edited manually.'
          });
          return;
        }
        if (!['pending', 'paid'].includes(paymentStatus)) {
          res.status(400).json({ success: false, message: 'For Cash on Delivery orders, payment status can only be Pending or Paid.' });
          return;
        }

        order.paymentStatus = paymentStatus as typeof order.paymentStatus;
        if (paymentStatus === 'paid') {
          order.statusHistory.push({
            status: order.orderStatus,
            timestamp: new Date(),
            note: 'Cash on Delivery payment marked as collected'
          });
        }
      }
    }

    if (orderStatus !== undefined) {
      if (typeof orderStatus !== 'string' || !ALLOWED_ORDER_STATUSES.includes(orderStatus)) {
        res.status(400).json({ success: false, message: 'Invalid order status' });
        return;
      }

      if (orderStatus !== order.orderStatus) {
        if (orderStatus === 'refunded') {
          res.status(400).json({ success: false, message: 'Use the Process Refund action to refund and close this order.' });
          return;
        }
        if (order.paymentStatus === 'refunded') {
          res.status(400).json({ success: false, message: 'This order has already been refunded.' });
          return;
        }

        const allowedNext = ORDER_STATUS_TRANSITIONS[order.orderStatus] || [];
        if (!allowedNext.includes(orderStatus)) {
          res.status(400).json({
            success: false,
            message: `Order cannot move from "${order.orderStatus.replace(/_/g, ' ')}" to "${orderStatus.replace(/_/g, ' ')}".`
          });
          return;
        }

        if (orderStatus === 'cancelled' && order.paymentStatus === 'paid') {
          res.status(400).json({
            success: false,
            message: 'This order is already paid. Process a refund instead of cancelling it without returning the money.'
          });
          return;
        }

        if (orderStatus === 'cancelled' || orderStatus === 'returned') {
          await releaseOrderReservations(order);
        }

        order.orderStatus = orderStatus as typeof order.orderStatus;
        order.statusHistory.push({
          status: orderStatus,
          timestamp: new Date(),
          note: typeof note === 'string' && note.trim()
            ? note.trim().slice(0, 300)
            : `Status updated to ${orderStatus.replace(/_/g, ' ')}`
        });
      }
    }

    if (trackingNumber !== undefined) {
      if (typeof trackingNumber !== 'string' || trackingNumber.trim().length > 80) {
        res.status(400).json({ success: false, message: 'Tracking number must be at most 80 characters.' });
        return;
      }
      order.trackingNumber = trackingNumber.trim();
    }

    if (courierName !== undefined) {
      if (typeof courierName !== 'string' || courierName.trim().length > 80) {
        res.status(400).json({ success: false, message: 'Courier name must be at most 80 characters.' });
        return;
      }
      order.courierName = courierName.trim();
    }

    if (estimatedDelivery !== undefined) {
      if (estimatedDelivery === null || estimatedDelivery === '') {
        order.estimatedDelivery = undefined;
      } else {
        const parsedDate = new Date(estimatedDelivery);
        if (Number.isNaN(parsedDate.getTime())) {
          res.status(400).json({ success: false, message: 'Estimated delivery date is invalid.' });
          return;
        }
        order.estimatedDelivery = parsedDate;
      }
    }

    await order.save();

    if (paymentStatus !== undefined) {
      await Payment.findOneAndUpdate(
        { orderId: order.orderId, status: { $ne: 'refunded' } },
        { status: order.paymentStatus }
      );
    }

    res.json({
      success: true,
      message: 'Order status and details updated successfully',
      data: order
    });
  } catch (error: any) {
    console.error('Update admin order error:', error);
    res.status(500).json({ success: false, message: 'Unable to update order right now.' });
  }
});

export default router;
