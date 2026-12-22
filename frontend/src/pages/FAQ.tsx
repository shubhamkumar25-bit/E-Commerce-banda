import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Mail, Phone } from 'lucide-react';
import { SITE } from '../config/site';

export const FAQ: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    { q: 'What is Jeevan Shaili Ayurveda Dant Manjan?', a: 'It is a herbal tooth powder presented as a traditional Ayurvedic oral-care product.' },
    { q: 'What is the net weight?', a: 'The product is described by the brand as 100 g. Please check the product packaging for the declared net quantity.' },
    { q: 'How many ingredients are included?', a: 'The brand has supplied a list of 36 ingredients. The listed quantities total 102 g, so the final formula needs confirmation against the 100 g product.' },
    { q: 'What are the ingredients?', a: 'See the complete brand-supplied ingredient names and quantities on the Ingredients page. The quantities are shown as supplied and are not independently validated.' },
    { q: 'How should I use the product?', a: 'Usage instructions have not been confirmed here. Follow the directions printed on the product packaging and consult a qualified dental professional if you have questions.' },
    { q: 'How can I place an order?', a: 'Visit the product page to see current availability and configured pricing. Checkout options depend on the store configuration.' },
    { q: 'What are the shipping and return policies?', a: `We dispatch pan-India from Banda, Uttar Pradesh. Shipping charges and free-shipping eligibility are shown at checkout, and Cash on Delivery is available only when enabled. See the Shipping & Delivery Policy and Return & Refund Policy pages for full details, or contact us at ${SITE.email} / ${SITE.phoneDisplay}.` }
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="text-center space-y-2">
        <span className="text-xs font-bold uppercase tracking-widest text-gold bg-gold/15 px-3 py-1 rounded-full border border-gold/30">
          Got Questions?
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-extrabold text-forest">
          Frequently Asked Questions
        </h1>
        <p className="text-slate-600 text-xs sm:text-sm">
          Product details and answers based on information currently confirmed by the brand.
        </p>
      </div>

      <div className="space-y-3">
        {faqs.map((faq, idx) => (
          <div
            key={idx}
            className="bg-white rounded-2xl border border-cream-dark overflow-hidden transition"
          >
            <button
              onClick={() => setOpenIndex(openIndex === idx ? null : idx)}
              className="w-full p-5 text-left flex items-center justify-between gap-4 font-serif font-bold text-forest text-sm sm:text-base hover:text-gold-dark transition"
            >
              <span>{faq.q}</span>
              <ChevronDown
                className={`w-4 h-4 text-gold shrink-0 transition-transform duration-300 ${
                  openIndex === idx ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openIndex === idx && (
              <div className="px-5 pb-5 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-cream-light pt-3">
                {faq.a}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-cream-dark p-5 text-xs sm:text-sm text-slate-600 space-y-2">
        <p className="font-serif font-bold text-forest">Still have a question?</p>
        <p>
          Read our{' '}
          <Link to="/policies/shipping" className="text-forest font-bold underline">Shipping &amp; Delivery Policy</Link>
          {' '}and{' '}
          <Link to="/policies/refund" className="text-forest font-bold underline">Return &amp; Refund Policy</Link>,
          or reach our Banda, Uttar Pradesh team:
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1">
          <a href={`tel:${SITE.phone}`} className="flex items-center gap-1.5 font-semibold text-forest hover:text-gold transition">
            <Phone className="w-3.5 h-3.5 text-gold" /> {SITE.phoneDisplay}
          </a>
          <a href={`mailto:${SITE.email}`} className="flex items-center gap-1.5 font-semibold text-forest hover:text-gold transition">
            <Mail className="w-3.5 h-3.5 text-gold" /> {SITE.email}
          </a>
        </div>
      </div>
    </div>
  );
};
