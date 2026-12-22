import Razorpay from 'razorpay';
import { Order } from '../models/Order';
import { Payment } from '../models/Payment';
import { releaseOrderReservations } from './orderReservations';

export const isRazorpayConfigured = (): boolean => {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  return Boolean(
    keyId &&
    keySecret &&
    !keyId.includes('placeholder') &&
    !keySecret.includes('placeholder')
  );
};

/**
 * Process a refund for a paid order.
 *
 * - Razorpay orders must have a captured payment and configured gateway keys;
 *   the gateway refund must succeed before the order is marked refunded.
 * - COD orders have no gateway payment, so the admin must explicitly confirm
 *   that cash was returned to the customer. Without confirmation the refund is
 *   rejected instead of silently marking the order refunded.
 *
 * Stock and coupon usage are restored once, and repeated refunds are blocked.
 */
export const processOrderRefund = async (
  order: any,
  reason?: string,
  options: { confirmManualCodRefund?: boolean } = {}
): Promise<{ refundId?: string; alreadyRefunded: boolean }> => {
  if (!order) throw new Error('Order not found');
  if (order.paymentStatus === 'refunded') {
    return { alreadyRefunded: true };
  }
  if (order.paymentStatus !== 'paid') {
    const error: any = new Error('Only paid orders can be refunded.');
    error.status = 400;
    throw error;
  }

  let refundId: string | undefined;

  if (order.paymentMethod === 'razorpay') {
    if (!isRazorpayConfigured() || !order.razorpayPaymentId) {
      const error: any = new Error(
        'Online refunds require configured Razorpay keys and a captured payment ID. No refund was processed.'
      );
      error.status = 503;
      throw error;
    }

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!.trim(),
      key_secret: process.env.RAZORPAY_KEY_SECRET!.trim()
    });

    const gatewayRefund = await razorpay.payments.refund(order.razorpayPaymentId, {
      amount: Math.round(order.pricing.total * 100),
      notes: { reason: reason || 'Admin initiated refund' }
    });
    refundId = gatewayRefund.id;
  } else if (order.paymentMethod === 'cod' && !options.confirmManualCodRefund) {
    const error: any = new Error(
      'Cash on Delivery refunds are not automatic. Return the cash to the customer first, then confirm the manual refund to record it.'
    );
    error.status = 400;
    throw error;
  }

  order.paymentStatus = 'refunded';
  order.orderStatus = 'refunded';
  order.refundId = refundId;
  order.statusHistory = order.statusHistory || [];
  order.statusHistory.push({
    status: 'refunded',
    timestamp: new Date(),
    note: order.paymentMethod === 'cod'
      ? (reason ? `Manual COD refund recorded: ${reason}` : 'Manual COD refund recorded by Admin')
      : (reason ? `Refund processed: ${reason}` : 'Refund processed by Admin')
  });

  await releaseOrderReservations(order);
  await order.save();

  await Payment.findOneAndUpdate(
    { orderId: order.orderId },
    {
      status: 'refunded',
      refundId,
      refundAmount: order.pricing.total,
      refundReason: reason || 'Admin initiated refund'
    }
  );

  return { refundId, alreadyRefunded: false };
};

export const findOrderForRefund = (orderId: string) => Order.findOne({ orderId });
