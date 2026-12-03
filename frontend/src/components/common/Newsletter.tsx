import React, { useState } from 'react';
import { Mail, Leaf, Check } from 'lucide-react';
import { api } from '../../services/api';

export const Newsletter: React.FC = () => {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<{ loading: boolean; success: boolean; message: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) return;

    setStatus({ loading: true, success: false, message: '' });
    try {
      const res = await api.subscribeNewsletter(email);
      setStatus({
        loading: false,
        success: true,
        message: res.message || 'Thank you for subscribing to Jeevan Shaili Ayurveda updates!'
      });
      setEmail('');
    } catch (err: any) {
      setStatus({
        loading: false,
        success: false,
        message: err.message || 'Subscription failed. Please try again.'
      });
    }
  };

  return (
    <section className="bg-forest text-cream py-16 lg:py-20 px-4 border-t border-gold/25">
      <div className="max-w-3xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 bg-forest-dark/70 text-gold px-4 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-[0.18em] mb-4 border border-gold/30">
          <Leaf className="w-3.5 h-3.5" /> Ayurvedic Wellness Circle
        </div>

        <h2 className="font-serif text-2xl sm:text-4xl font-semibold tracking-tight text-white mb-3">
          Join the Jeevan Shaili Ayurveda Community
        </h2>

        <p className="text-cream/80 text-xs sm:text-sm max-w-xl mx-auto mb-8 leading-relaxed">
          Receive traditional Dinacharya guides, botanical insights from Banda, and early access to seasonal store offers.
        </p>

        <form onSubmit={handleSubmit} className="max-w-md mx-auto flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-sage-dark" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              required
              className="w-full pl-10 pr-4 py-3 bg-[#FAF8F0] text-charcoal text-xs sm:text-sm rounded-full border border-gold/40 focus:outline-none focus:ring-2 focus:ring-gold"
            />
          </div>
          <button
            type="submit"
            disabled={status?.loading}
            className="bg-gold hover:bg-gold-light text-forest-dark font-bold text-xs tracking-wider uppercase px-7 py-3 rounded-full transition flex items-center justify-center gap-1.5 shrink-0"
          >
            {status?.loading ? 'Subscribing…' : 'Subscribe'}
          </button>
        </form>

        {status?.message && (
          <div className={`mt-4 text-xs font-medium max-w-md mx-auto p-3 rounded-xl flex items-center justify-center gap-2 ${
            status.success ? 'bg-forest-dark text-gold-light border border-gold/30' : 'bg-red-900/60 text-red-100 border border-red-400/40'
          }`}>
            {status.success && <Check className="w-4 h-4 text-gold" />}
            <span>{status.message}</span>
          </div>
        )}
      </div>
    </section>
  );
};
