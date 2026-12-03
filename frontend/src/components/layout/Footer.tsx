import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Facebook, Instagram, Youtube, ShieldCheck } from 'lucide-react';
import { SITE } from '../../config/site';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#103A29] text-[#FAF8F0] pt-16 pb-10 border-t-2 border-[#C5A45B]/60">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 xl:px-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-cream/15">
          {/* Column 1: Brand Info */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-3">
              <img src="/jeevan-shaili-logo.png" alt="Jeevan Shaili Ayurveda logo" className="w-11 h-11 object-contain" />
              <div>
                <span className="font-serif text-lg font-semibold tracking-wide text-white">
                  Jeevan Shaili Ayurveda
                </span>
                <p className="text-[10px] font-semibold tracking-[0.2em] text-gold uppercase">
                  Ayurvedic Oral Care
                </p>
              </div>
            </Link>

            <p className="text-cream/80 text-xs sm:text-sm leading-relaxed font-devanagari-sans" lang="hi">
              {SITE.tagline}
            </p>

            <div className="pt-2">
              <h5 className="text-[11px] uppercase tracking-widest text-gold font-semibold mb-3">Connect With Us</h5>
              <div className="flex flex-col gap-2">
                <a
                  href={SITE.socialLinks.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs text-cream/80 transition hover:text-gold"
                >
                  <Facebook className="w-4 h-4 stroke-[1.75]" /> Follow on Facebook
                </a>
                <a
                  href={SITE.socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs text-cream/80 transition hover:text-gold"
                >
                  <Instagram className="w-4 h-4 stroke-[1.75]" /> Follow on Instagram
                </a>
                <a
                  href={SITE.socialLinks.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs text-cream/80 transition hover:text-gold"
                >
                  <Youtube className="w-4 h-4 stroke-[1.75]" /> Subscribe on YouTube
                </a>
              </div>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="space-y-4">
            <h4 className="font-serif text-base font-semibold text-white tracking-wide border-b border-gold/40 pb-2 inline-block">
              Explore
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-cream/80">
              <li><Link to="/" className="hover:text-gold transition">Home</Link></li>
              <li><Link to="/shop" className="hover:text-gold transition">Shop All Products</Link></li>
              <li><Link to="/shop?category=ayurvedic-oral-care" className="hover:text-gold transition">Ayurvedic Dant Manjan</Link></li>
              <li><Link to="/ingredients" className="hover:text-gold transition">36 Ingredients</Link></li>
              <li><Link to="/about-us" className="hover:text-gold transition">About Us</Link></li>
              <li><Link to="/our-story" className="hover:text-gold transition">Our Story &amp; Vision</Link></li>
              <li><Link to="/blog" className="hover:text-gold transition">Ayurvedic Journal</Link></li>
              <li><Link to="/contact" className="hover:text-gold transition">Contact Us</Link></li>
            </ul>
          </div>

          {/* Column 3: Customer Support */}
          <div className="space-y-4">
            <h4 className="font-serif text-base font-semibold text-white tracking-wide border-b border-gold/40 pb-2 inline-block">
              Customer Care
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-cream/80">
              <li><Link to="/track-order" className="hover:text-gold font-semibold text-white transition">Track My Order</Link></li>
              <li><Link to="/account" className="hover:text-gold transition">My Account &amp; Orders</Link></li>
              <li><Link to="/account?tab=wishlist" className="hover:text-gold transition">Saved Wishlist</Link></li>
              <li><Link to="/policies/shipping" className="hover:text-gold transition">Shipping &amp; Delivery Policy</Link></li>
              <li><Link to="/policies/refund" className="hover:text-gold transition">Return &amp; Refund Policy</Link></li>
              <li><Link to="/policies/privacy" className="hover:text-gold transition">Privacy Policy</Link></li>
              <li><Link to="/policies/terms" className="hover:text-gold transition">Terms &amp; Conditions</Link></li>
              <li><Link to="/faq" className="hover:text-gold transition">FAQ</Link></li>
            </ul>
          </div>

          {/* Column 4: Contact Information */}
          <div className="space-y-4">
            <h4 className="font-serif text-base font-semibold text-white tracking-wide border-b border-gold/40 pb-2 inline-block">
              Contact Us
            </h4>
            <div className="space-y-3.5 text-xs sm:text-sm text-cream/90">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-gold shrink-0 mt-1 stroke-[1.75]" />
                <div>
                  <p className="font-semibold text-white">{SITE.companyName}</p>
                  <p className="text-cream/75 text-xs leading-relaxed mt-0.5">{SITE.location}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-gold shrink-0 stroke-[1.75]" />
                <div>
                  <p className="text-[11px] text-cream/60">Phone Support</p>
                  <a href={`tel:${SITE.phone}`} className="font-semibold text-white hover:text-gold transition">
                    {SITE.phoneDisplay}
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-gold shrink-0 stroke-[1.75]" />
                <div>
                  <p className="text-[11px] text-cream/60">Email Inquiries</p>
                  <a href={`mailto:${SITE.email}`} className="font-semibold text-white hover:text-gold transition break-all">
                    {SITE.email}
                  </a>
                </div>
              </div>

              <div className="pt-2">
                <div className="inline-flex items-center gap-2 bg-forest px-3.5 py-1.5 rounded-full text-[11px] text-cream/90 border border-gold/30">
                  <ShieldCheck className="w-3.5 h-3.5 text-gold" />
                  <span>Traditional herbal oral care</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-cream/70">
          <span>© 2026 {SITE.companyName} All Rights Reserved.</span>
          <span>Founded by Pushpendra Kumar Rajpoot • Developed by {SITE.developer}</span>
        </div>
      </div>
    </footer>
  );
};
