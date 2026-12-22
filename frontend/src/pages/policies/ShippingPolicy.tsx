import React from 'react';
import { Link } from 'react-router-dom';
import { SITE } from '../../config/site';

export const ShippingPolicy: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-6">
      <h1 className="font-serif text-3xl font-extrabold text-forest">Shipping &amp; Delivery Policy</h1>
      <p className="text-xs text-slate-500">Last updated: 22 December 2026</p>

      <div className="bg-white p-8 rounded-3xl border border-cream-dark text-slate-700 text-sm space-y-4 leading-relaxed">
        <h2 className="font-serif font-bold text-lg text-forest">1. Dispatch &amp; Delivery Coverage</h2>
        <p>
          We dispatch orders pan-India from our Banda, Uttar Pradesh facility. Orders are prepared for dispatch
          after payment confirmation for prepaid (Razorpay) orders, or after order confirmation for Cash on
          Delivery (COD) orders where COD is enabled at checkout. Orders are generally processed on business
          days, excluding Sundays and public holidays.
        </p>

        <h2 className="font-serif font-bold text-lg text-forest">2. Shipping Charges &amp; Free Shipping</h2>
        <p>
          Standard shipping charges, if applicable, are calculated and displayed at checkout before you complete
          payment. Orders whose eligible product subtotal meets the free-shipping threshold configured by the
          store may qualify for free standard shipping. Any promotional coupon discount is applied according to
          the coupon terms shown at checkout.
        </p>

        <h2 className="font-serif font-bold text-lg text-forest">3. Payment Options</h2>
        <p>
          Prepaid orders are accepted through Razorpay (UPI, cards, net banking and other methods supported by
          Razorpay). Cash on Delivery is available only when enabled in the store's settings and only within
          serviceable PIN codes. Please keep the exact order amount ready at the time of delivery.
        </p>

        <h2 className="font-serif font-bold text-lg text-forest">4. Order Tracking</h2>
        <p>
          Once your order is dispatched, courier and tracking details are added to the order timeline as they
          become available. You can check the latest status any time on our{' '}
          <Link to="/track-order" className="text-forest font-bold underline">
            Track Order
          </Link>{' '}
          page using your Order ID and the registered mobile number.
        </p>

        <h2 className="font-serif font-bold text-lg text-forest">5. Delivery Estimates &amp; Delays</h2>
        <p>
          Any delivery estimate shown during checkout or after dispatch is indicative and depends on the courier
          partner, destination PIN code, weather, local restrictions and other operational factors. We are not
          liable for delays caused by courier partners or events beyond our reasonable control.
        </p>
        <p>
          Please provide a complete, accurate delivery address and an active mobile number. If a delivery attempt
          fails or a parcel is returned to us because of an incorrect address, repeated unavailability, or
          refusal to accept a COD parcel, please contact our support team to arrange re-dispatch or resolution.
        </p>

        <h2 className="font-serif font-bold text-lg text-forest">6. Contact Us</h2>
        <p>
          For shipping or delivery questions, please contact:<br />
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
