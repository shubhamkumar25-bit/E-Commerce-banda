import React from 'react';

export const ReturnPolicy: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-6">
      <h1 className="font-serif text-3xl font-extrabold text-forest">Return &amp; Refund Policy</h1>
      <p className="text-xs text-slate-500">Return terms require confirmation by the store.</p>

      <div className="bg-white p-8 rounded-3xl border border-cream-dark text-slate-700 text-sm space-y-4 leading-relaxed">
        <p>
          Eligibility, timelines, refund methods and replacement conditions have not been confirmed for
          publication. Please contact the brand for the current return and refund terms before ordering.
        </p>
      </div>
    </div>
  );
};
