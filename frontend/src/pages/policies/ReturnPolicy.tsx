import React from 'react';
import { Link } from 'react-router-dom';
import { SITE } from '../../config/site';

export const ReturnPolicy: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-6">
      <h1 className="font-serif text-3xl font-extrabold text-forest">Return &amp; Refund Policy</h1>
      <p className="text-xs text-slate-500">Last updated: 22 December 2026</p>

      <div className="bg-white p-8 rounded-3xl border border-cream-dark text-slate-700 text-sm space-y-4 leading-relaxed">
        <h2 className="font-serif font-bold text-lg text-forest">1. Order Cancellation</h2>
        <p>
          You can cancel an unpaid order online while it is in <strong>Placed</strong>, <strong>Confirmed</strong>,{' '}
          <strong>Processing</strong> or <strong>Packed</strong> status from the{' '}
          <Link to="/track-order" className="text-forest font-bold underline">
            Track Order
          </Link>{' '}
          page, or by contacting our support team. Paid orders cannot be cancelled online because the payment
          must be refunded; please contact support to request cancellation and refund. Once an order is shipped,
          it cannot be cancelled online. Cancelled orders release any reserved stock and coupon usage.
        </p>

        <h2 className="font-serif font-bold text-lg text-forest">2. Return Eligibility</h2>
        <p>
          Because Jeevan Shaili Ayurvedic Dant Manjan is a personal oral-care product, returns are accepted only
          for delivered orders and only where the product is unused, unopened, and in its original packaging, or
          where you received a damaged, defective, expired or incorrect item. Return requests must be submitted
          after delivery from the Track Order page or by contacting support with your Order ID and reason.
        </p>
        <p>
          If you receive a damaged, leaked, expired or wrong product, please report it within 48 hours of
          delivery with clear photographs of the outer packaging, label and product so we can review the issue
          promptly.
        </p>

        <h2 className="font-serif font-bold text-lg text-forest">3. Return Review &amp; Approval</h2>
        <p>
          Every return request is reviewed by our team. Submitting a request does not guarantee a return; we may
          ask for additional details or photographs. After review, approved returns will be confirmed with return
          instructions. Returned items should be sent back only after receiving instructions from our support
          team. Orders found to be used, tampered with, or damaged after delivery will not be eligible for a
          refund.
        </p>

        <h2 className="font-serif font-bold text-lg text-forest">4. Refund Process</h2>
        <p>
          Approved refunds are processed to the original payment method. For prepaid Razorpay orders, the refund
          is initiated through Razorpay to the original payment instrument; it may take 5–7 business days to
          reflect, depending on your bank or payment provider. For Cash on Delivery orders, refunds are arranged
          manually by our team after the returned product is received and verified. Refunds are calculated on
          the amount actually paid for the returned product; shipping charges are refundable only where the
          return is due to our error (damaged, defective, expired or wrong item).
        </p>

        <h2 className="font-serif font-bold text-lg text-forest">5. Contact Us</h2>
        <p>
          To raise a cancellation, return or refund request, contact:<br />
          Email:{' '}
          <a href={`mailto:${SITE.email}`} className="text-forest font-bold">
            {SITE.email}
          </a>
          <br />
          Phone / WhatsApp:{' '}
          <a href={`tel:${SITE.phone}`} className="text-forest font-bold">
            {SITE.phoneDisplay}
          </a>
          <br />
          {SITE.location}
        </p>
      </div>
    </div>
  );
};
