import React from 'react';
import { Link } from 'react-router-dom';
import { Leaf, MapPin, Shield, Sparkles, UserRound } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';

export const AnnouncementBar: React.FC = () => {
  const { freeShippingThreshold, shippingSettingsReady } = useCart();
  const { customer } = useAuth();
  const firstName = customer?.name?.split(' ')[0];

  return (
    <div className="bg-[#174D35] text-white py-2 px-4 sm:px-6 xl:px-10 text-[11px] sm:text-xs font-medium border-b border-white/10">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
        {/* Left Trust Highlights */}
        <div className="flex items-center gap-5 min-w-0">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <Leaf className="w-3.5 h-3.5 text-[#C5A45B] shrink-0" />
            <span>100% Natural &amp; Ayurvedic Products</span>
          </span>
          <span className="hidden md:flex items-center gap-1.5 whitespace-nowrap text-white/90">
            <Sparkles className="w-3.5 h-3.5 text-[#C5A45B] shrink-0" />
            <span>
              {shippingSettingsReady && freeShippingThreshold > 0
                ? `Free Shipping on Orders Above ₹${freeShippingThreshold}`
                : 'Pan-India Dispatch from Banda, Uttar Pradesh'}
            </span>
          </span>
        </div>

        {/* Right Quick Utility Links */}
        <div className="hidden sm:flex items-center gap-4 shrink-0 text-white/90">
          <Link to="/track-order" className="flex items-center gap-1.5 hover:text-[#C5A45B] transition whitespace-nowrap">
            <MapPin className="w-3.5 h-3.5 text-[#C5A45B]" />
            <span>Track Order</span>
          </Link>
          <span className="text-white/25">|</span>
          <Link to="/account" className="flex items-center gap-1.5 hover:text-[#C5A45B] transition whitespace-nowrap">
            <UserRound className="w-3.5 h-3.5 text-[#C5A45B]" />
            <span>{firstName ? firstName : 'My Account'}</span>
          </Link>
          <span className="text-white/25 hidden lg:inline">|</span>
          <Link to="/admin/login" className="hidden lg:flex items-center gap-1.5 hover:text-[#C5A45B] transition whitespace-nowrap">
            <Shield className="w-3.5 h-3.5 text-[#C5A45B]" />
            <span>Admin</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
