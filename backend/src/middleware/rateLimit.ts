import rateLimit from 'express-rate-limit';

const limiter = (windowMs: number, limit: number, message: string) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message }
  });

/** Checkout / order creation and order lookups. */
export const orderLimiter = limiter(
  10 * 60 * 1000,
  40,
  'Too many order requests. Please wait a few minutes and try again.'
);

/** Public forms (contact, newsletter, reviews). */
export const publicFormLimiter = limiter(
  10 * 60 * 1000,
  20,
  'Too many submissions. Please wait a few minutes and try again.'
);

/** Coupon validation / guessing protection. */
export const couponLimiter = limiter(
  10 * 60 * 1000,
  30,
  'Too many coupon attempts. Please wait a few minutes and try again.'
);

/** Payment verification calls. */
export const paymentLimiter = limiter(
  10 * 60 * 1000,
  40,
  'Too many payment requests. Please wait a few minutes and try again.'
);
