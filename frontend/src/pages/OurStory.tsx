import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Leaf } from 'lucide-react';

export const OurStory: React.FC = () => {
  return (
    <div className="space-y-16 py-12">
      
      {/* Hero Header */}
      <section className="max-w-5xl mx-auto px-4 text-center space-y-4">
        <span className="text-xs font-bold uppercase tracking-widest text-gold bg-gold/15 px-3.5 py-1 rounded-full border border-gold/30">
          Our Brand Journey
        </span>
        <h1 className="font-serif text-3xl sm:text-5xl font-extrabold text-forest tracking-tight">
          The Story Behind Jeevan Shaili Ayurveda
        </h1>
        <p className="text-slate-600 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
          How Jeevan Shaili Ayurveda shares Dant Manjan from Banda, Uttar Pradesh, inspired by traditional oral-care practices.
        </p>
      </section>

      {/* Main Narrative Article */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="bg-white p-8 sm:p-14 rounded-3xl border border-cream-dark shadow-sm space-y-8 text-sm sm:text-base text-slate-700 leading-relaxed">
          <div className="space-y-4">
            <h2 className="font-serif text-2xl font-bold text-forest">Our approach</h2>
            <p>
              Jeevan Shaili Ayurveda is dedicated to presenting traditional Ayurvedic oral-care formulations
              inspired by natural herbs and traditional Indian practices.
            </p>
            <p>
              Our focus is to share product identity and ingredient information clearly, and to build customer
              trust through transparent communication. We do not make unsupported promises about treating
              dental or gum disease.
            </p>
          </div>

          <div className="p-6 bg-cream rounded-2xl border-l-4 border-gold space-y-2">
            <h3 className="font-serif font-bold text-forest text-lg">Product identity</h3>
            <p className="text-slate-700 text-sm">
              Jeevan Shaili Ayurveda Dant Manjan is a herbal tooth powder. Ingredient names and quantities are shown as
              supplied by the brand; the final formula and usage directions should be confirmed against the
              product packaging and manufacturing details.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="font-serif text-2xl font-bold text-forest">Transparent information</h2>
            <p>
              The supplied ingredient quantities currently total 102 g although the product is described as
              100 g. We preserve the listed quantities and ask the brand to confirm the final manufacturing
              formula before it is treated as a 100 g formula.
            </p>
          </div>

          <div className="pt-6 border-t border-cream-dark flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <p className="font-serif font-bold text-forest text-base">Explore Ayurvedic Dant Manjan</p>
              <p className="text-xs text-slate-500">From Jeevan Shaili Ayurveda, Banda, Uttar Pradesh</p>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 bg-forest hover:bg-forest-dark text-cream font-bold px-6 py-3 rounded-full text-xs uppercase tracking-wider transition shadow"
            >
              <span>Explore Products</span>
              <ArrowRight className="w-4 h-4 text-gold" />
            </Link>
          </div>

        </div>
      </section>

    </div>
  );
};
