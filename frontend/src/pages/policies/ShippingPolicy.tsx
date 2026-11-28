import React from 'react';

export const ShippingPolicy: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-6">
      <h1 className="font-serif text-3xl font-extrabold text-forest">Shipping &amp; Delivery Policy</h1>
      <p className="text-xs text-slate-500">Shipping terms require confirmation by the store.</p>

      <div className="bg-white p-8 rounded-3xl border border-cream-dark text-slate-700 text-sm space-y-4 leading-relaxed">
        <p>
          Delivery coverage, dispatch estimates, shipping charges and tracking arrangements depend on current
          store configuration and have not been confirmed for publication. Please contact the brand for the
          applicable terms before placing an order.
        </p>
      </div>
    </div>
  );
};
