import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { LeadershipSection } from '../components/common/LeadershipSection';
import { SITE } from '../config/site';
import { LeadershipProfile } from '../types';

const OUR_STORY_FOUNDER: LeadershipProfile = {
  _id: 'pushpend-rajput',
  name: SITE.founder,
  designation: 'Founder',
  profileType: 'founder',
  biography: 'Founder of Jeevan Shaili Ayurveda.',
  image: '/images/people/Pushpend%20rajput.jpeg',
  isFeatured: true,
  displayOrder: 0,
  isActive: true,
  createdAt: '',
  updatedAt: ''
};

const OUR_STORY_TECHNOLOGY_PARTNER: LeadershipProfile = {
  _id: 'shubham-kumar-yadav',
  name: SITE.developer,
  designation: 'Technology Partner',
  profileType: 'partner',
  biography: 'Technology partner for Jeevan Shaili Ayurveda.',
  phone: '8840091758',
  image: '/images/people/shubham%20yadav.png',
  isFeatured: false,
  displayOrder: 1,
  isActive: true,
  createdAt: '',
  updatedAt: ''
};

export const OurStory: React.FC = () => {
  return (
    <div className="bg-[#FAF8F0] pt-12 space-y-16">
      {/* Hero Header */}
      <section className="max-w-5xl mx-auto px-4 text-center space-y-4">
        <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#174D35] bg-white px-4 py-1.5 rounded-full border border-[#C5A45B]/50">
          Our Brand Journey
        </span>
        <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#174D35] tracking-tight">
          The Story Behind Jeevan Shaili Ayurveda
        </h1>
        <p className="text-[#4E5F54] text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
          How Jeevan Shaili Ayurveda shares Dant Manjan from Banda, Uttar Pradesh, inspired by traditional oral-care practices.
        </p>
      </section>

      {/* Main Narrative Article */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="bg-white p-8 sm:p-14 rounded-3xl border border-[#E5DFD0] shadow-sm space-y-8 text-sm sm:text-base text-[#26352C] leading-relaxed">
          <div className="space-y-4">
            <h2 className="font-serif text-2xl font-bold text-[#174D35]">Our approach</h2>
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

          <div className="p-6 bg-[#FAF8F0] rounded-2xl border-l-4 border-[#C5A45B] space-y-2">
            <h3 className="font-serif font-bold text-[#174D35] text-lg">Product identity</h3>
            <p className="text-[#4E5F54] text-sm">
              Jeevan Shaili Ayurveda Dant Manjan is a herbal tooth powder. Ingredient names and quantities are shown as
              supplied by the brand; the final formula and usage directions should be confirmed against the
              product packaging and manufacturing details.
            </p>
          </div>

          <div className="space-y-4">
            <h2 className="font-serif text-2xl font-bold text-[#174D35]">Transparent information</h2>
            <p>
              The supplied ingredient quantities currently total 102 g although the product is described as
              100 g. We preserve the listed quantities and ask the brand to confirm the final manufacturing
              formula before it is treated as a 100 g formula.
            </p>
          </div>

          <div className="pt-6 border-t border-[#E5DFD0] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <p className="font-serif font-bold text-[#174D35] text-base">Explore Ayurvedic Dant Manjan</p>
              <p className="text-xs text-[#4E5F54]">From Jeevan Shaili Ayurveda, Banda, Uttar Pradesh</p>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 bg-[#174D35] hover:bg-[#103D2A] text-white font-bold px-6 py-3 rounded-full text-xs uppercase tracking-wider transition shadow"
            >
              <span>Explore Products</span>
              <ArrowRight className="w-4 h-4 text-[#C5A45B]" />
            </Link>
          </div>
        </div>
      </section>

      {/* Dedicated Our Leadership & Partners Gallery */}
      <LeadershipSection
        variant="full"
        featuredFounder={OUR_STORY_FOUNDER}
        featuredPartner={OUR_STORY_TECHNOLOGY_PARTNER}
      />
    </div>
  );
};
