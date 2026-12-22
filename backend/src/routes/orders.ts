import { Router, Request, Response } from 'express';
import { Order } from '../models/Order';
import { Product } from '../models/Product';
import { Coupon } from '../models/Coupon';
import { Payment } from '../models/Payment';
import { Cart } from '../models/Cart';
import { WebsiteSettings } from '../models/WebsiteSettings';
import { generateOrderId } from '../utils/generateOrderId';
import { AuthRequest, customerAuth, optionalCustomerAuth } from '../middleware/auth';
import { isDatabaseConnected } from '../config/database';
import { orderLimiter } from '../middleware/rateLimit';
import { releaseOrderReservations } from '../services/orderReservations';
import Razorpay from 'razorpay';

const router = Router();

// POST /api/orders — Place Order (Guest or Authenticated Customer)
router.post('/', orderLimiter, optionalCustomerAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  const deductedItems: Array<{ productId: any; quantity: number }> = [];
  let cleanIdempotencyKey: string | undefined;
  let orderCreated = false;

  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ success: false, message: 'Database connection unavailable.' });
      return;
    }

    const { customer, shippingAddress, items, couponCode, paymentMethod, idempotencyKey, cartId } = req.body;

    // Duplicate order submission guard via idempotencyKey
    cleanIdempotencyKey = typeof idempotencyKey === 'string' && idempotencyKey.trim().length >= 8
      ? idempotencyKey.trim().slice(0, 100)
      : undefined;
    if (cleanIdempotencyKey) {
      const existingOrder = await Order.findOne({ idempotencyKey: cleanIdempotencyKey });
      if (existingOrder) {
        res.status(200).json({
          success: true,
          message: 'Order already processed',
          duplicate: true,
          data: {
            orderId: existingOrder.orderId,
            _id: existingOrder._id,
            total: existingOrder.pricing.total,
            paymentMethod: existingOrder.paymentMethod,
            razorpayOrderId: existingOrder.razorpayOrderId,
            razorpayKeyId: existingOrder.paymentMethod === 'razorpay' ? process.env.RAZORPAY_KEY_ID : undefined
          }
        });
        return;
      }
    }

    if (!customer?.name?.trim() || !customer?.mobile?.trim()) {
      res.status(400).json({ success: false, message: 'Customer name and mobile number are required' });
      return;
    }
    if (!/^\d{10}$/.test(customer.mobile.trim())) {
      res.status(400).json({ success: false, message: 'Please provide a valid 10-digit mobile number' });
      return;
    }

    if (!shippingAddress?.house?.trim() || !shippingAddress?.street?.trim() || !shippingAddress?.city?.trim() || !shippingAddress?.state?.trim() || !shippingAddress?.pincode?.trim()) {
      res.status(400).json({ success: false, message: 'Complete delivery address with PIN code is required' });
      return;
    }
    if (!/^\d{6}$/.test(shippingAddress.pincode.trim())) {
      res.status(400).json({ success: false, message: 'Please provide a valid 6-digit Indian PIN code' });
      return;
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ success: false, message: 'Shopping cart is empty' });
      return;
    }

    if (!['razorpay', 'cod'].includes(paymentMethod)) {
      res.status(400).json({ success: false, message: 'Invalid payment method selected' });
      return;
    }

    // Check COD configuration if COD chosen
    if (paymentMethod === 'cod') {
      const codSetting = await WebsiteSettings.findOne({ key: 'codEnabled' });
      if (!codSetting || codSetting.value !== true) {
        res.status(400).json({ success: false, message: 'Cash on Delivery is currently disabled by store admin' });
        return;
      }
    }

    // Merge duplicate productIds in items array
    const mergedItemMap = new Map<string, { name?: string; quantity: number }>();
    for (const item of items) {
      const pid = String(item.productId || item._id || '').trim();
      const qty = Number(item.quantity);
      if (!pid || !Number.isInteger(qty) || qty < 1) {
        res.status(400).json({ success: false, message: 'Invalid product or quantity in order items.' });
        return;
      }
      const prev = mergedItemMap.get(pid);
      mergedItemMap.set(pid, {
        name: item.name || prev?.name,
        quantity: (prev?.quantity || 0) + qty
      });
    }

    // Backend validation of items, prices, and atomic stock deduction
    let mrpTotal = 0;
    let subtotal = 0;
    const validatedItems: any[] = [];

    for (const [productId, reqItem] of mergedItemMap.entries()) {
      const product = await Product.findById(productId);
      if (!product || !product.isActive) {
        // Rollback any previously deducted stock
        for (const d of deductedItems) {
          await Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity, totalSold: -d.quantity } });
        }
        res.status(400).json({ success: false, message: `Product "${reqItem.name || 'Selected item'}" is unavailable or discontinued.` });
        return;
      }

      if (product.price <= 0) {
        for (const d of deductedItems) {
          await Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity, totalSold: -d.quantity } });
        }
        res.status(409).json({
          success: false,
          message: `Pricing has not been configured for "${product.name}". Please contact the store before ordering.`
        });
        return;
      }

      // Atomic stock check & decrement
      const reservedProduct = await Product.findOneAndUpdate(
        { _id: product._id, isActive: true, stock: { $gte: reqItem.quantity } },
        { $inc: { stock: -reqItem.quantity, totalSold: reqItem.quantity } },
        { new: true }
      );

      if (!reservedProduct) {
        for (const d of deductedItems) {
          await Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity, totalSold: -d.quantity } });
        }
        res.status(409).json({
          success: false,
          message: `Insufficient stock for "${product.name}". Only ${product.stock} units remaining.`
        });
        return;
      }

      deductedItems.push({ productId: product._id, quantity: reqItem.quantity });

      const currentPrice = (product.salePrice && product.salePrice > 0 && product.salePrice < product.price)
        ? product.salePrice
        : product.price;
      mrpTotal += product.price * reqItem.quantity;
      subtotal += currentPrice * reqItem.quantity;

      validatedItems.push({
        product: product._id,
        name: product.name,
        image: product.image || product.images?.[0] || '',
        price: product.price,
        salePrice: product.salePrice,
        quantity: reqItem.quantity,
        volume: product.volume || '100 g'
      });
    }

    const itemLevelDiscount = Math.max(0, mrpTotal - subtotal);

    // Validate Coupon
    let couponDiscount = 0;
    let appliedCoupon = null;
    if (couponCode && typeof couponCode === 'string' && couponCode.trim()) {
      appliedCoupon = await Coupon.findOne({ code: couponCode.trim().toUpperCase(), isActive: true });
      if (!appliedCoupon) {
        for (const d of deductedItems) {
          await Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity, totalSold: -d.quantity } });
        }
        res.status(400).json({ success: false, message: `Coupon "${couponCode.trim().toUpperCase()}" is invalid or inactive.` });
        return;
      }

      const now = new Date();
      const isExpired = appliedCoupon.expiryDate && new Date(appliedCoupon.expiryDate) < now;
      const isLimitReached = appliedCoupon.usageLimit && appliedCoupon.usedCount >= appliedCoupon.usageLimit;
      const isMinMet = subtotal >= (appliedCoupon.minOrderValue || 0);

      if (isExpired || isLimitReached || !isMinMet) {
        for (const d of deductedItems) {
          await Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity, totalSold: -d.quantity } });
        }
        const reason = isExpired
          ? 'This coupon has expired.'
          : isLimitReached
            ? 'This coupon has reached its usage limit.'
            : `This coupon requires a minimum order value of ₹${appliedCoupon.minOrderValue}.`;
        res.status(400).json({ success: false, message: reason });
        return;
      }

      if (appliedCoupon.type === 'percentage') {
        couponDiscount = Math.round((subtotal * appliedCoupon.value) / 100);
        if (appliedCoupon.maxDiscount && couponDiscount > appliedCoupon.maxDiscount) {
          couponDiscount = appliedCoupon.maxDiscount;
        }
      } else {
        couponDiscount = Math.min(appliedCoupon.value, subtotal);
      }
    }

    // Shipping calculations
    const [shippingSetting, freeShippingSetting] = await Promise.all([
      WebsiteSettings.findOne({ key: 'shippingCharge' }),
      WebsiteSettings.findOne({ key: 'freeShippingMinimum' })
    ]);
    if (!shippingSetting || !freeShippingSetting) {
      for (const d of deductedItems) {
        await Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity, totalSold: -d.quantity } });
      }
      res.status(503).json({ success: false, message: 'Shipping settings have not been configured by the store.' });
      return;
    }
    const standardShipping = Number(shippingSetting.value);
    const freeShippingMin = Number(freeShippingSetting.value);
    if (!Number.isFinite(standardShipping) || standardShipping < 0 || !Number.isFinite(freeShippingMin) || freeShippingMin < 0) {
      for (const d of deductedItems) {
        await Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity, totalSold: -d.quantity } });
      }
      res.status(503).json({ success: false, message: 'Store shipping settings are invalid. Please contact the store.' });
      return;
    }

    const finalShippingCharge = subtotal >= freeShippingMin ? 0 : standardShipping;
    const total = Math.max(0, subtotal - couponDiscount + finalShippingCharge);
    const orderId = generateOrderId();

    // Create Razorpay Order if Razorpay selected
    let razorpayOrderId: string | undefined = undefined;
    if (paymentMethod === 'razorpay') {
      const keyId = process.env.RAZORPAY_KEY_ID?.trim();
      const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

      if (!keyId || !keySecret || keyId.includes('placeholder') || keySecret.includes('placeholder')) {
        for (const d of deductedItems) {
          await Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity, totalSold: -d.quantity } });
        }
        res.status(503).json({ success: false, message: 'Online payments are not configured (set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env).' });
        return;
      }

      try {
        const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
        const rpOrder = await razorpay.orders.create({
          amount: Math.round(total * 100),
          currency: 'INR',
          receipt: orderId,
          notes: {
            orderId,
            customerName: customer.name.trim(),
            customerMobile: customer.mobile.trim()
          }
        });
        razorpayOrderId = rpOrder.id;
      } catch (rpErr: any) {
        for (const d of deductedItems) {
          await Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity, totalSold: -d.quantity } });
        }
        console.error('Razorpay order creation error:', rpErr);
        res.status(500).json({ success: false, message: 'Payment gateway initialization failed. Please contact support.' });
        return;
      }
    }

    const order = await Order.create({
      orderId,
      user: req.user?._id,
      idempotencyKey: cleanIdempotencyKey,
      customer: {
        name: String(customer.name).trim(),
        mobile: String(customer.mobile).trim(),
        email: typeof customer.email === 'string' && customer.email.trim()
          ? customer.email.trim().toLowerCase()
          : (req.user?.email || '').toLowerCase()
      },
      shippingAddress: {
        house: shippingAddress.house.trim(),
        street: shippingAddress.street.trim(),
        landmark: shippingAddress.landmark?.trim() || '',
        city: shippingAddress.city.trim(),
        state: shippingAddress.state.trim(),
        pincode: shippingAddress.pincode.trim(),
        deliveryInstructions: shippingAddress.deliveryInstructions?.trim() || ''
      },
      items: validatedItems,
      pricing: {
        subtotal,
        discount: itemLevelDiscount,
        couponDiscount,
        shippingCharge: finalShippingCharge,
        total
      },
      couponCode: appliedCoupon ? appliedCoupon.code : undefined,
      cartId: typeof cartId === 'string' && cartId.trim() ? cartId.trim().slice(0, 64) : undefined,
      paymentMethod,
      paymentStatus: 'pending',
      razorpayOrderId,
      orderStatus: 'placed',
      statusHistory: [
        {
          status: 'placed',
          timestamp: new Date(),
          note: paymentMethod === 'cod'
            ? 'Order placed via Cash on Delivery (payment pending until delivery)'
            : 'Order placed, awaiting Razorpay payment confirmation'
        }
      ],
    });

    orderCreated = true;

    await Payment.create({
      order: order._id,
      orderId: order.orderId,
      user: req.user?._id,
      method: paymentMethod,
      status: 'pending',
      amount: total,
      currency: 'INR',
      razorpayOrderId
    });

    if (appliedCoupon && couponDiscount > 0) {
      await Coupon.findByIdAndUpdate(appliedCoupon._id, { $inc: { usedCount: 1 } });
    }

    if (paymentMethod === 'cod' && order.cartId) {
      await Cart.findOneAndUpdate({ cartId: order.cartId }, { $set: { items: [] }, $unset: { couponCode: 1 } });
    }

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: {
        orderId: order.orderId,
        _id: order._id,
        total: order.pricing.total,
        paymentMethod: order.paymentMethod,
        razorpayOrderId: order.razorpayOrderId,
        razorpayKeyId: paymentMethod === 'razorpay' ? process.env.RAZORPAY_KEY_ID : undefined
      }
    });
  } catch (error: any) {
    if (orderCreated) {
      // The order was saved, so keep its inventory reservation. Stale unpaid
      // orders are cleaned up by the scheduled cleanup job.
      console.error('Post-order processing error:', error);
      res.status(500).json({ success: false, message: 'Order was created, but finalizing it failed. Please contact support before paying again.' });
      return;
    }

    if (error?.code === 11000 && cleanIdempotencyKey) {
      // Another request created the order with the same idempotency key first.
      const existingOrder = await Order.findOne({ idempotencyKey: cleanIdempotencyKey }).catch(() => null);
      if (existingOrder) {
        res.status(200).json({
          success: true,
          message: 'Order already processed',
          duplicate: true,
          data: {
            orderId: existingOrder.orderId,
            _id: existingOrder._id,
            total: existingOrder.pricing.total,
            paymentMethod: existingOrder.paymentMethod,
            razorpayOrderId: existingOrder.razorpayOrderId,
            razorpayKeyId: existingOrder.paymentMethod === 'razorpay' ? process.env.RAZORPAY_KEY_ID : undefined
          }
        });
        return;
      }
    }

    for (const d of deductedItems) {
      await Product.findByIdAndUpdate(d.productId, { $inc: { stock: d.quantity, totalSold: -d.quantity } }).catch(() => {});
    }
    console.error('Order creation error:', error);
    res.status(500).json({ success: false, message: 'Unable to create your order right now. Please try again.' });
  }
});

// GET /api/orders/my-orders — Authenticated Customer Order History
router.get('/my-orders', customerAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Only orders explicitly linked to this account are returned. Guest orders
    // are never attached by matching an unverified email address.
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: orders });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Unable to load your orders.' });
  }
});

// POST /api/orders/track — Secure Track My Order
router.post('/track', orderLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    if (!isDatabaseConnected()) {
      res.status(503).json({ success: false, message: 'Database connection unavailable.' });
      return;
    }

    const { orderId, mobile } = req.body;
    if (typeof orderId !== 'string' || typeof mobile !== 'string' || !orderId.trim() || !mobile.trim()) {
      res.status(400).json({ success: false, message: 'Please provide both Order ID and registered Mobile Number' });
      return;
    }

    const order = await Order.findOne({
      orderId: orderId.trim().slice(0, 64).toUpperCase(),
      'customer.mobile': mobile.trim().slice(0, 20)
    });

    if (!order) {
      res.status(404).json({
        success: false,
        message: 'No order found matching this Order ID and Mobile number combination. Please double check your details.'
      });
      return;
    }

    res.json({
      success: true,
      data: order
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
});

const isOrderOwner = (order: any, user: any, mobile: unknown): boolean => {
  const isOwner = Boolean(user && order.user?.toString() === user._id.toString());
  const matchesMobile = Boolean(mobile && String(mobile).trim() && String(mobile).trim() === order.customer.mobile);
  return isOwner || matchesMobile;
};

// POST /api/orders/:orderId/cancel — Customer cancels eligible order
router.post('/:orderId/cancel', orderLimiter, optionalCustomerAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { mobile, reason } = req.body;
    const order = await Order.findOne({ orderId: req.params.orderId.toUpperCase() });
    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    if (!isOrderOwner(order, req.user, mobile)) {
      res.status(403).json({ success: false, message: 'Unauthorized to cancel this order' });
      return;
    }

    if (order.paymentStatus === 'paid' || order.paymentStatus === 'refunded') {
      res.status(400).json({
        success: false,
        message: order.paymentStatus === 'refunded'
          ? 'This order has already been refunded.'
          : 'Paid orders cannot be cancelled online because the payment must be refunded. Please contact support to request a refund.'
      });
      return;
    }

    if (!['placed', 'confirmed', 'processing', 'packed'].includes(order.orderStatus)) {
      res.status(400).json({ success: false, message: `Orders in "${order.orderStatus.replace(/_/g, ' ')}" status cannot be cancelled online. Please contact support.` });
      return;
    }

    await releaseOrderReservations(order);
    order.orderStatus = 'cancelled';
    order.cancellationReason = typeof reason === 'string' && reason.trim() ? reason.trim().slice(0, 300) : 'Cancelled by customer';
    order.statusHistory.push({
      status: 'cancelled',
      timestamp: new Date(),
      note: order.cancellationReason || 'Cancelled by customer'
    });
    await order.save();

    res.json({ success: true, message: 'Order cancelled and inventory restored.', data: order });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Unable to cancel order' });
  }
});

// POST /api/orders/:orderId/return — Customer requests return for delivered order
router.post('/:orderId/return', orderLimiter, optionalCustomerAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { mobile, reason } = req.body;
    const order = await Order.findOne({ orderId: req.params.orderId.toUpperCase() });
    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    if (!isOrderOwner(order, req.user, mobile)) {
      res.status(403).json({ success: false, message: 'Unauthorized to request return for this order' });
      return;
    }

    if (order.orderStatus !== 'delivered') {
      res.status(400).json({ success: false, message: 'Only delivered orders are eligible for return requests.' });
      return;
    }

    order.orderStatus = 'return_requested';
    order.returnReason = typeof reason === 'string' && reason.trim() ? reason.trim().slice(0, 500) : 'Return requested by customer';
    order.statusHistory.push({
      status: 'return_requested',
      timestamp: new Date(),
      note: order.returnReason
    });
    await order.save();

    res.json({ success: true, message: 'Return request submitted for admin review.', data: order });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Unable to submit return request' });
  }
});

// GET /api/orders/:orderId (protected by owner session or registered mobile)
router.get('/:orderId', orderLimiter, optionalCustomerAuth, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { mobile } = req.query;
    const order = await Order.findOne({ orderId: req.params.orderId.toUpperCase() });
    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    if (!isOrderOwner(order, req.user, mobile)) {
      res.status(403).json({ success: false, message: 'Provide the registered mobile number or sign in to view this order.' });
      return;
    }

    res.json({ success: true, data: order });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
});

export default router;
