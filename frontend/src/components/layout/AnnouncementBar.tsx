import React from 'react';
import { Sparkles } from 'lucide-react';

export const AnnouncementBar: React.FC = () => {
  return (
    <div className="bg-forest-dark text-cream py-2 px-4 text-xs font-medium border-b border-gold/20">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
        <div className="flex items-center gap-2 justify-center">
          <Sparkles className="w-3.5 h-3.5 text-gold animate-pulse" />
          <span>
            🌿 Jeevan Shaili Ayurveda Dant Manjan from <strong className="text-gold">Banda, UP</strong>
          </span>
        </div>
        <div className="hidden md:block text-cream/80 text-[11px]">
          आयुर्वेद का वरदान, सम्पूर्ण दाँतों का समाधान
        </div>
      </div>
    </div>
  );
};
