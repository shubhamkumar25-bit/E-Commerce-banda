import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import { Order } from '../models/Order';
import { Payment } from '../models/Payment';
import { Cart } from '../models/Cart';
import { adminAuth } from '../middleware/auth';

const router = Router();

// POST /api/payments/verify — Server-side signature verification
router.post('/verify', async (req: Request, res: Response): Promise<void> => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId, cartId } = req.body;

    if (!orderId) {
      res.status(400).json({ success: false, message: 'Order ID is required' });
      return;
    }

    const order = await Order.findOne({ orderId });
    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    if (order.paymentStatus === 'paid') {
      res.json({
        success: true,
        message: 'Order is already verified and marked as paid',
        data: { orderId: order.orderId }
      });
      return;
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!keySecret || keySecret.includes('placeholder')) {
      res.status(503).json({ success: false, message: 'Payment verification is not configured.' });
      return;
    }
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      res.status(400).json({ success: false, message: 'Missing Razorpay verification parameters' });
      return;
    }
    if (order.paymentMethod !== 'razorpay' || order.razorpayOrderId !== razorpay_order_id) {
      res.status(400).json({ success: false, message: 'Payment order does not match this order.' });
      return;
    }

    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest();
    const receivedSignature = Buffer.from(String(razorpay_signature), 'hex');
    if (receivedSignature.length !== expectedSignature.length || !crypto.timingSafeEqual(receivedSignature, expectedSignature)) {
      await Order.findOneAndUpdate(
        { orderId },
        {
          paymentStatus: 'failed',
          $push: { statusHistory: { status: 'failed', timestamp: new Date(), note: 'Payment signature mismatch' } }
        }
      );
      await Payment.findOneAndUpdate(
        { orderId },
        { status: 'failed', failureReason: 'Payment signature mismatch' }
      );
      res.status(400).json({ success: false, message: 'Payment verification failed: Invalid signature' });
      return;
    }

    order.paymentStatus = 'paid';
    order.razorpayPaymentId = razorpay_payment_id;
    order.orderStatus = 'confirmed';
    order.statusHistory.push({
      status: 'confirmed',
      timestamp: new Date(),
      note: `Payment confirmed via Razorpay (Payment ID: ${razorpay_payment_id})`
    });

    await order.save();

    await Payment.findOneAndUpdate(
      { orderId },
      {
        status: 'paid',
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignatureVerified: true
      }
    );

    if (typeof cartId === 'string' && cartId.trim()) {
      await Cart.findOneAndUpdate({ cartId: cartId.trim() }, { $set: { items: [] }, $unset: { couponCode: 1 } });
    }

    res.json({
      success: true,
      message: 'Payment verified and order confirmed successfully',
      data: {
        orderId: order.orderId,
        paymentId: order.razorpayPaymentId
      }
    });
  } catch (error: any) {
    console.error('Payment verification error:', error);
    res.status(500).json({ success: false, message: error.message || 'Payment verification failed' });
  }
});

// POST /api/payments/webhook — Razorpay Webhook listener
router.post('/webhook', async (req: Request, res: Response): Promise<void> => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
    const signature = req.headers['x-razorpay-signature'] as string;

    if (!webhookSecret || webhookSecret.includes('placeholder')) {
      res.status(503).json({ success: false, message: 'Payment webhook is not configured.' });
      return;
    }
    if (!signature) {
      res.status(400).json({ success: false, message: 'Webhook signature is required.' });
      return;
    }

    const rawBody = Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body));
    const expectedSignature = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest();
    const receivedSignature = Buffer.from(signature, 'hex');
    if (receivedSignature.length !== expectedSignature.length || !crypto.timingSafeEqual(receivedSignature, expectedSignature)) {
      res.status(400).json({ success: false, message: 'Invalid webhook signature' });
      return;
    }

    const payload = Buffer.isBuffer(req.body)
      ? JSON.parse(req.body.toString('utf8'))
      : typeof req.body === 'string'
        ? JSON.parse(req.body)
        : req.body;
    const event = payload.event;

    if (event === 'payment.captured') {
      const payment = payload.payload?.payment?.entity;
      if (payment?.order_id) {
        const order = await Order.findOne({ razorpayOrderId: payment.order_id });
        if (order && order.paymentStatus !== 'paid') {
          order.paymentStatus = 'paid';
          order.razorpayPaymentId = payment.id;
          if (order.orderStatus === 'placed') {
            order.orderStatus = 'confirmed';
            order.statusHistory.push({
              status: 'confirmed',
              timestamp: new Date(),
              note: `Payment captured via Razorpay webhook (Payment ID: ${payment.id})`
            });
          }
          await order.save();
        }
        await Payment.findOneAndUpdate(
          { razorpayOrderId: payment.order_id },
          {
            status: 'paid',
            razorpayPaymentId: payment.id,
            razorpaySignatureVerified: true,
            $push: { webhookEvents: { event, receivedAt: new Date(), payloadSummary: payment.id } }
          }
        );
      }
    } else if (event === 'payment.failed') {
      const payment = payload.payload?.payment?.entity;
      if (payment?.order_id) {
        await Order.findOneAndUpdate(
          { razorpayOrderId: payment.order_id, paymentStatus: { $ne: 'paid' } },
          {
            paymentStatus: 'failed',
            $push: {
              statusHistory: {
                status: 'payment_failed',
                timestamp: new Date(),
                note: payment.error_description || 'Razorpay payment failed'
              }
            }
          }
        );
        await Payment.findOneAndUpdate(
          { razorpayOrderId: payment.order_id },
          {
            status: 'failed',
            failureReason: payment.error_description || 'Razorpay payment failed',
            $push: { webhookEvents: { event, receivedAt: new Date(), payloadSummary: payment.error_description || '' } }
          }
        );
      }
    }

    res.json({ status: 'ok' });
  } catch (error: any) {
    console.error('Webhook error:', error);
    res.status(500).json({ success: false });
  }
});

// POST /api/payments/refund/:orderId (Admin)
router.post('/refund/:orderId', adminAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });
    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    if (order.paymentStatus !== 'paid') {
      res.status(400).json({ success: false, message: 'Only paid orders can be refunded' });
      return;
    }

    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    let refundId: string | undefined;

    if (order.paymentMethod === 'razorpay' && order.razorpayPaymentId && keyId && keySecret && !keyId.includes('placeholder')) {
      const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
      const rpRefund = await razorpay.payments.refund(order.razorpayPaymentId, {
        amount: Math.round(order.pricing.total * 100),
        notes: { reason: req.body.reason || 'Admin initiated refund' }
      });
      refundId = rpRefund.id;
    }

    order.paymentStatus = 'refunded';
    order.orderStatus = 'refunded';
    order.statusHistory.push({
      status: 'refunded',
      timestamp: new Date(),
      note: req.body.reason ? `Refund processed: ${req.body.reason}` : 'Refund processed by Admin'
    });

    await order.save();

    await Payment.findOneAndUpdate(
      { orderId: order.orderId },
      {
        status: 'refunded',
        refundId,
        refundAmount: order.pricing.total,
        refundReason: req.body.reason || 'Admin initiated refund'
      }
    );

    res.json({
      success: true,
      message: 'Refund recorded and order updated successfully',
      data: order
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Refund failed' });
  }
});

export default router;
