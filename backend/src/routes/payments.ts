import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { Order } from '../models/Order';
import { Payment } from '../models/Payment';
import { Cart } from '../models/Cart';
import { adminAuth } from '../middleware/auth';
import { paymentLimiter } from '../middleware/rateLimit';
import { findOrderForRefund, processOrderRefund } from '../services/refundService';

const router = Router();

// POST /api/payments/verify — Server-side signature verification
router.post('/verify', paymentLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId, cartId } = req.body;

    if (typeof orderId !== 'string' || !orderId.trim()) {
      res.status(400).json({ success: false, message: 'Order ID is required' });
      return;
    }

    const normalizedOrderId = orderId.trim().toUpperCase();
    const order = await Order.findOne({ orderId: normalizedOrderId });
    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    if (order.paymentStatus === 'refunded') {
      res.status(409).json({ success: false, message: 'This order has already been refunded and cannot be verified as paid.' });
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
        { orderId: normalizedOrderId, paymentStatus: { $nin: ['paid', 'refunded'] } },
        {
          paymentStatus: 'failed',
          $push: { statusHistory: { status: 'failed', timestamp: new Date(), note: 'Payment signature mismatch' } }
        }
      );
      await Payment.findOneAndUpdate(
        { orderId: normalizedOrderId, status: { $nin: ['paid', 'refunded'] } },
        { status: 'failed', failureReason: 'Payment signature mismatch' }
      );
      res.status(400).json({ success: false, message: 'Payment verification failed: Invalid signature' });
      return;
    }

    order.paymentStatus = 'paid';
    order.razorpayPaymentId = razorpay_payment_id;
    if (order.orderStatus === 'placed') {
      order.orderStatus = 'confirmed';
      order.statusHistory.push({
        status: 'confirmed',
        timestamp: new Date(),
        note: `Payment confirmed via Razorpay (Payment ID: ${razorpay_payment_id})`
      });
    } else if (order.orderStatus === 'cancelled') {
      order.statusHistory.push({
        status: 'payment_received',
        timestamp: new Date(),
        note: `Payment received for a cancelled order (Payment ID: ${razorpay_payment_id}). Review for refund.`
      });
    } else {
      order.statusHistory.push({
        status: order.orderStatus,
        timestamp: new Date(),
        note: `Payment confirmed via Razorpay (Payment ID: ${razorpay_payment_id})`
      });
    }

    await order.save();

    await Payment.findOneAndUpdate(
      { orderId: normalizedOrderId },
      {
        status: 'paid',
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignatureVerified: true
      }
    );

    const cartToClear = order.cartId || (typeof cartId === 'string' ? cartId.trim() : '');
    if (cartToClear) {
      await Cart.findOneAndUpdate({ cartId: cartToClear }, { $set: { items: [] }, $unset: { couponCode: 1 } });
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
    res.status(500).json({ success: false, message: 'Payment verification failed. Please contact support.' });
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
        if (order) {
          const expectedAmount = Math.round(order.pricing.total * 100);
          const currency = String(payment.currency || 'INR').toUpperCase();
          if (Number(payment.amount) !== expectedAmount || currency !== 'INR') {
            console.error(
              `Webhook amount mismatch for order ${order.orderId}: expected ${expectedAmount} INR, got ${payment.amount} ${currency}`
            );
            res.json({ status: 'ok' });
            return;
          }

          if (order.paymentStatus !== 'paid' && order.paymentStatus !== 'refunded') {
            const orderUpdate: Record<string, any> = {
              paymentStatus: 'paid',
              razorpayPaymentId: payment.id
            };
            let historyNote = `Payment captured via Razorpay webhook (Payment ID: ${payment.id})`;
            if (order.orderStatus === 'placed') {
              orderUpdate.orderStatus = 'confirmed';
            } else if (order.orderStatus === 'cancelled') {
              historyNote = `Payment captured for a cancelled order via Razorpay webhook (Payment ID: ${payment.id}). Review for refund.`;
            } else {
              orderUpdate.orderStatus = order.orderStatus;
            }

            await Order.findOneAndUpdate(
              { _id: order._id, paymentStatus: { $nin: ['paid', 'refunded'] } },
              {
                $set: orderUpdate,
                $push: {
                  statusHistory: order.orderStatus === 'placed'
                    ? { status: 'confirmed', timestamp: new Date(), note: historyNote }
                    : { status: order.orderStatus, timestamp: new Date(), note: historyNote }
                }
              }
            );
          }

          await Payment.findOneAndUpdate(
            { razorpayOrderId: payment.order_id, status: { $ne: 'refunded' } },
            {
              status: 'paid',
              razorpayPaymentId: payment.id,
              razorpaySignatureVerified: true,
              $push: { webhookEvents: { event, receivedAt: new Date(), payloadSummary: payment.id } }
            }
          );
        }
      }
    } else if (event === 'payment.failed') {
      const payment = payload.payload?.payment?.entity;
      if (payment?.order_id) {
        await Order.findOneAndUpdate(
          { razorpayOrderId: payment.order_id, paymentStatus: { $nin: ['paid', 'refunded'] } },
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
          { razorpayOrderId: payment.order_id, status: { $nin: ['paid', 'refunded'] } },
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
    const order = await findOrderForRefund(req.params.orderId.trim().toUpperCase());
    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 300) : undefined;
    const result = await processOrderRefund(order, reason, {
      confirmManualCodRefund: req.body?.confirmManualCodRefund === true
    });

    res.json({
      success: true,
      message: result.alreadyRefunded
        ? 'Order was already refunded'
        : 'Refund processed and order updated successfully',
      data: order
    });
  } catch (error: any) {
    const status = typeof error?.status === 'number' ? error.status : 500;
    if (status >= 500) console.error('Refund error:', error);
    res.status(status).json({ success: false, message: error?.message || 'Refund failed' });
  }
});

export default router;
