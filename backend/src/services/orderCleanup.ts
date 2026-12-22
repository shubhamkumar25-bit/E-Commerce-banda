import { Order } from '../models/Order';
import { Payment } from '../models/Payment';
import { releaseOrderReservations } from './orderReservations';

const DEFAULT_TIMEOUT_MINUTES = 60;
const BATCH_SIZE = 50;

/**
 * Cancel stale unpaid Razorpay orders and release the stock/coupon they hold.
 * Without this, an abandoned payment keeps inventory reserved forever.
 */
export const releaseStaleUnpaidOrders = async (): Promise<number> => {
  const timeoutMinutes = Math.max(
    15,
    Number(process.env.ORDER_PAYMENT_TIMEOUT_MINUTES) || DEFAULT_TIMEOUT_MINUTES
  );
  const cutoff = new Date(Date.now() - timeoutMinutes * 60 * 1000);

  const staleOrders = await Order.find({
    paymentMethod: 'razorpay',
    paymentStatus: { $in: ['pending', 'failed'] },
    orderStatus: 'placed',
    stockRestored: { $ne: true },
    createdAt: { $lt: cutoff }
  }).limit(BATCH_SIZE);

  let released = 0;

  for (const order of staleOrders) {
    try {
      await releaseOrderReservations(order);
      order.orderStatus = 'cancelled';
      order.cancellationReason = `Payment not completed within ${timeoutMinutes} minutes`;
      order.statusHistory.push({
        status: 'cancelled',
        timestamp: new Date(),
        note: `Automatically cancelled after ${timeoutMinutes} minutes without payment`
      });
      await order.save();

      await Payment.findOneAndUpdate(
        { orderId: order.orderId },
        {
          status: 'failed',
          failureReason: `Payment not completed within ${timeoutMinutes} minutes`
        }
      );

      released += 1;
    } catch (error) {
      console.error(`Failed to release stale order ${order.orderId}:`, error);
    }
  }

  return released;
};

export const startOrderCleanup = (): NodeJS.Timeout => {
  const run = () => {
    releaseStaleUnpaidOrders()
      .then((count) => {
        if (count > 0) console.log(`Released ${count} stale unpaid order(s).`);
      })
      .catch((error) => console.error('Order cleanup error:', error));
  };

  // Run shortly after startup, then every 15 minutes.
  const startupTimer = setTimeout(run, 30 * 1000);
  startupTimer.unref?.();

  const timer = setInterval(run, 15 * 60 * 1000);
  timer.unref?.();
  return timer;
};
