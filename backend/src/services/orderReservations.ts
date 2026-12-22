import { Coupon } from '../models/Coupon';
import { Product } from '../models/Product';

/**
 * Restore inventory reserved by an order exactly once.
 * Uses an aggregation pipeline so `totalSold` can never go negative.
 */
export const restoreOrderStock = async (order: any): Promise<void> => {
  if (!order || order.stockRestored) return;

  for (const item of order.items || []) {
    if (!item.product) continue;
    await Product.findByIdAndUpdate(item.product, [
      {
        $set: {
          stock: { $add: [{ $ifNull: ['$stock', 0] }, item.quantity] },
          totalSold: {
            $max: [0, { $subtract: [{ $ifNull: ['$totalSold', 0] }, item.quantity] }]
          }
        }
      }
    ]);
  }

  order.stockRestored = true;
};

/** Give a coupon usage slot back when an order is cancelled/refunded/failed. */
export const releaseCouponUsage = async (order: any): Promise<void> => {
  if (!order || order.couponRestored) return;
  if (!order.couponCode || !order.pricing?.couponDiscount) return;

  await Coupon.findOneAndUpdate({ code: order.couponCode }, [
    {
      $set: {
        usedCount: {
          $max: [0, { $subtract: [{ $ifNull: ['$usedCount', 0] }, 1] }]
        }
      }
    }
  ]);

  order.couponRestored = true;
};

/** Restore both stock and coupon usage. Caller is responsible for saving the order. */
export const releaseOrderReservations = async (order: any): Promise<void> => {
  await restoreOrderStock(order);
  await releaseCouponUsage(order);
};
