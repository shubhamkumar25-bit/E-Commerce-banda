import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  ClipboardCheck,
  Copy,
  Facebook,
  Headphones,
  Instagram,
  Leaf,
  Play,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Tag,
  Truck,
  Youtube
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { SITE } from '../config/site';
import { ingredients, suppliedFormulaTotal } from '../data/ingredients';
import { api, resolveImageUrl } from '../services/api';
import { Category, Coupon, Product, Review } from '../types';
import { SafeImage } from '../components/common/SafeImage';
import { ProductCard } from '../components/common/ProductCard';
import { RatingStars } from '../components/common/RatingStars';
import { Newsletter } from '../components/common/Newsletter';

export const Home: React.FC = () => {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [offers, setOffers] = useState<Coupon[]>([]);
  const [testimonials, setTestimonials] = useState<Review[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    Promise.allSettled([
      api.getProducts({ featured: 'true', limit: '6' }),
      api.getProducts({ bestseller: 'true', limit: '6' }),
      api.getCategories(),
      api.getStoreOffers(),
      api.getFeaturedReviews()
    ]).then(([featRes, bestRes, catRes, offersRes, revRes]) => {
      if (!active) return;
      if (featRes.status === 'fulfilled') setFeaturedProducts(featRes.value?.products || []);
      if (bestRes.status === 'fulfilled') setBestSellers(bestRes.value?.products || []);
      if (catRes.status === 'fulfilled') setCategories(catRes.value || []);
      if (offersRes.status === 'fulfilled') setOffers(offersRes.value || []);
      if (revRes.status === 'fulfilled') setTestimonials(revRes.value || []);
      setLoadingProducts(false);
      setLoadingCategories(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const handleCopyCoupon = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const benefitsList = [
    { icon: Leaf, title: '100% Natural Ingredients', desc: '35+ classical botanicals' },
    { icon: ShieldCheck, title: 'Safe & Effective Formula', desc: 'Traditional Dinacharya care' },
    { icon: ClipboardCheck, title: 'Transparent Ingredients', desc: 'All 36 entries openly listed' },
    { icon: Truck, title: 'Fast & Reliable Delivery', desc: 'Dispatched from Banda, UP' },
    { icon: Headphones, title: 'Customer Support', desc: `Helpline ${SITE.phoneDisplay}` }
  ];

  const herbHighlights = [
    {
      nameHindi: 'बबूल की छाल',
      nameEnglish: 'Babool Bark',
      qty: '12 g',
      benefit: 'Traditional astringent botanical valued in classical Dant Manjan for clean gums and firm dental feel.'
    },
    {
      nameHindi: 'नीम',
      nameEnglish: 'Neem Leaves & Bark',
      qty: '10 g',
      benefit: 'Time-honored cleansing herb supporting fresh breath and daily oral hygiene.'
    },
    {
      nameHindi: 'मुलेठी',
      nameEnglish: 'Mulethi (Licorice)',
      qty: '5 g',
      benefit: 'Soothing botanical root that balances the herbal blend with a naturally mild finish.'
    },
    {
      nameHindi: 'त्रिफला (आंवला, बहेड़ा, हरड़)',
      nameEnglish: 'Triphala Trio',
      qty: '12 g',
      benefit: 'Classical three-fruit Ayurvedic rasayana blend traditionally paired for daily care.'
    },
    {
      nameHindi: 'लौंग एवं दालचीनी',
      nameEnglish: 'Clove & Cinnamon',
      qty: '4 g',
      benefit: 'Aromatic spices prized in Indian households for warming comfort and lasting freshness.'
    },
    {
      nameHindi: 'पुदीना एवं भीमसेनी कपूर',
      nameEnglish: 'Mint & Bhimseni Camphor',
      qty: '3 g',
      benefit: 'Natural cooling botanicals delivering crisp, refreshing breath after every rinse.'
    }
  ];

  return (
    <main className="bg-[#FAF8F0] text-[#26352C] overflow-x-hidden">
      {/* 1. Pale Sage-Green Reference Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FAF8F0] via-[#EDF2E2] to-[#DCE6CB] pt-8 pb-24 sm:pt-12 sm:pb-28 lg:pt-14 lg:pb-32">
        {/* Subtle Ambient Botanical Leaves on Edges */}
        <svg
          className="pointer-events-none absolute -left-10 bottom-6 h-52 w-52 text-[#829B78]/30"
          viewBox="0 0 200 200"
          fill="none"
          aria-hidden="true"
        >
          <path d="M12 165C55 110 102 86 164 82C136 142 84 176 12 165Z" fill="currentColor" />
          <path d="M4 98C48 74 90 74 128 96C88 122 44 126 4 98Z" fill="currentColor" opacity="0.65" />
        </svg>
        <svg
          className="pointer-events-none absolute -right-8 top-6 h-56 w-56 text-[#829B78]/20"
          viewBox="0 0 220 220"
          fill="none"
          aria-hidden="true"
        >
          <path d="M204 26C148 48 112 96 98 158C158 144 198 96 204 26Z" fill="currentColor" />
          <path d="M214 124C166 124 130 144 108 182C152 186 190 164 214 124Z" fill="currentColor" opacity="0.65" />
        </svg>
        <svg
          className="pointer-events-none absolute right-0 -bottom-6 h-56 w-56 text-[#5D7554]/20"
          viewBox="0 0 220 220"
          fill="none"
          aria-hidden="true"
        >
          <path d="M210 202C146 184 104 138 92 72C156 90 198 136 210 202Z" fill="currentColor" />
        </svg>

        <div className="relative mx-auto grid max-w-[1440px] items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 xl:px-10">
          {/* Left Side: Badge, Hindi Headline, Description, Dual CTAs, 3 Benefit Indicators */}
          <div className="space-y-5 sm:space-y-6 text-center lg:col-span-6 lg:text-left min-w-0">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#829B78]/55 bg-white/85 px-3.5 py-1.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.12em] text-[#174D35] shadow-sm">
              <Leaf className="h-3.5 w-3.5 text-[#5D7554] shrink-0" />
              <span className="truncate">Crafted in India, 100% Ayurvedic</span>
            </div>

            <h1
              className="font-devanagari-serif text-3xl font-bold leading-[1.24] text-[#174D35] sm:text-[42px] lg:text-[46px] xl:text-[54px]"
              lang="hi"
            >
              35+ प्राकृतिक जड़ी-बूटियों
              <span className="mt-1.5 block">के मिश्रण से निर्मित</span>
              <span className="mt-1.5 block text-[#103D2A]">शुद्ध आयुर्वेदिक दंत मंजन</span>
            </h1>

            <p
              className="mx-auto max-w-xl font-devanagari-sans text-base sm:text-lg leading-relaxed text-[#26352C]/90 lg:mx-0"
              lang="hi"
            >
              {SITE.tagline} — मज़बूत दाँत, ताज़ी सांस और स्वस्थ मुस्कान के लिए पारंपरिक हर्बल सूत्र।
            </p>

            {/* Primary & Secondary CTA Buttons */}
            <div className="flex flex-col justify-center gap-3.5 pt-1 sm:flex-row lg:justify-start">
              <Link
                to="/shop"
                className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#103D2A] px-7 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#174D35]"
              >
                <ShoppingCart className="h-4 w-4 text-[#C5A45B]" />
                <span>Shop Ayurvedic Collection</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/ingredients"
                className="inline-flex items-center justify-center gap-2.5 rounded-full border border-[#174D35]/40 bg-white/85 px-7 py-3.5 text-sm font-semibold text-[#174D35] transition hover:border-[#174D35] hover:bg-white"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#103D2A] text-white">
                  <Play className="h-2.5 w-2.5 fill-current ml-0.5" />
                </span>
                <span>Know More</span>
              </Link>
            </div>

            {/* Three Small Product-Benefit Indicators */}
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 pt-2 text-xs text-[#26352C]/85 lg:justify-start">
              <span className="inline-flex items-center gap-2 font-medium">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/80 border border-[#829B78]/40 text-[#174D35]">
                  <Leaf className="h-3.5 w-3.5" />
                </span>
                100% Natural Ingredients
              </span>
              <span className="inline-flex items-center gap-2 font-medium">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/80 border border-[#829B78]/40 text-[#174D35]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                </span>
                Safe &amp; Effective Formula
              </span>
              <span className="inline-flex items-center gap-2 font-medium">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/80 border border-[#829B78]/40 text-[#174D35]">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                No Harmful Chemicals
              </span>
            </div>
          </div>

          {/* Right Side: Prominent Product Jar in Clean White Container + Floating Seal Badge */}
          <div className="relative mx-auto w-full max-w-[440px] sm:max-w-[520px] lg:col-span-6 min-w-0">
            <div className="relative rounded-[28px] border border-white/90 bg-white/95 p-5 sm:p-7 shadow-[0_24px_60px_-16px_rgba(16,61,42,0.20)]">
              {/* Floating Circular Seal Badge */}
              <div className="absolute -right-2 -top-3 sm:-right-4 sm:-top-4 z-20 flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full bg-[#174D35] text-center text-white shadow-lg border-4 border-[#EDF2E2] ring-1 ring-[#C5A45B]/50">
                <span className="font-serif text-[12px] sm:text-sm font-semibold leading-tight px-2">
                  Healthy
                  <br />
                  Smile
                  <br />
                  Naturally
                </span>
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#FAF8F0]/60 to-white p-3 sm:p-5">
                <SafeImage
                  src={SITE.productImage}
                  alt="Jeevan Shaili Ayurveda Dant Manjan 100g jar"
                  className="mx-auto w-full max-w-[440px] aspect-square object-contain drop-shadow-[0_18px_28px_rgba(16,61,42,0.16)]"
                  fetchPriority="high"
                />
              </div>

              <div className="mt-3 pt-3 border-t border-[#E5DFD0] flex items-center justify-between gap-3 px-1">
                <div>
                  <p className="font-serif text-base font-bold text-[#174D35]">
                    Jeevan Shaili Ayurvedic Dant Manjan
                  </p>
                  <p className="text-xs text-[#4E5F54] mt-0.5">
                    36 Brand-Listed Botanical &amp; Mineral Ingredients
                  </p>
                </div>
                <span className="rounded-full bg-[#FAF8F0] border border-[#C5A45B]/60 px-3.5 py-1.5 text-xs font-bold text-[#174D35] shrink-0">
                  100 g Jar
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Floating White Horizontal Category Panel Overlapping Hero Bottom */}
      <section
        className="relative z-20 mx-auto max-w-[1380px] px-4 sm:px-6 xl:px-10 -mt-12 sm:-mt-14 lg:-mt-16"
        aria-label="Shop by Category"
      >
        <div className="rounded-2xl border border-[#E5DFD0] bg-white px-5 py-4 sm:px-7 sm:py-5 shadow-[0_18px_45px_-14px_rgba(23,77,53,0.16)]">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            {/* Heading */}
            <div className="flex items-center justify-between lg:block shrink-0 lg:pr-4">
              <h2 className="font-serif text-xl sm:text-2xl font-bold leading-tight text-[#174D35]">
                Shop by
                <span className="lg:block"> Category</span>
              </h2>
              <Link
                to="/shop"
                className="inline-flex lg:hidden items-center gap-1.5 rounded-full bg-[#103D2A] px-4 py-2 text-[11px] font-semibold text-white"
              >
                <span>View All</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {/* Live Categories with Circular Images & Vertical Separators */}
            {loadingCategories ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 rounded-xl bg-[#FAF8F0] animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 flex-1 items-stretch divide-y sm:divide-y-0 sm:divide-x divide-[#E5DFD0]">
                {categories.slice(0, 3).map((cat) => {
                  const hasGenericImage = cat.image?.includes('jeevan-shaili-dant-manjan.jpg');
                  const catImg = hasGenericImage ? SITE.productImage : resolveImageUrl(cat.image);
                  return (
                    <Link
                      key={cat._id}
                      to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                      className="group flex items-center gap-3.5 py-2.5 sm:py-1 sm:px-5 first:sm:pl-2 transition rounded-xl hover:bg-[#FAF8F0]/70"
                    >
                      <div className="h-14 w-14 rounded-full bg-[#FAF8F0] border border-[#E5DFD0] p-1.5 shrink-0 overflow-hidden flex items-center justify-center group-hover:border-[#829B78] transition">
                        <SafeImage
                          src={catImg}
                          alt={cat.nameEnglish || cat.name}
                          className="h-full w-full rounded-full object-contain group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-serif text-sm sm:text-[15px] font-semibold text-[#174D35] group-hover:text-[#103D2A] truncate">
                          {cat.nameEnglish || cat.name}
                        </h3>
                        <p className="font-devanagari-sans text-[11px] text-[#4E5F54] truncate" lang="hi">
                          {cat.nameHindi || 'Ayurvedic collection'}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}

            {/* Desktop View All Categories CTA */}
            <Link
              to="/shop"
              className="hidden lg:inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#103D2A] px-6 py-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#174D35] whitespace-nowrap"
            >
              <span>View All Categories</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#C5A45B]" />
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Our Best Sellers — 3-Column Desktop Grid */}
      <section className="mx-auto max-w-[1440px] px-4 pt-14 pb-16 sm:px-6 lg:pt-16 lg:pb-20 xl:px-10">
        <div className="mb-10 text-center space-y-2.5">
          <div className="mx-auto flex max-w-md items-center justify-center gap-4">
            <span className="h-px flex-1 bg-[#D8D1BE]" />
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EDF2E2] text-[#174D35] border border-[#829B78]/40">
              <Leaf className="h-4 w-4" />
            </span>
            <span className="h-px flex-1 bg-[#D8D1BE]" />
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#174D35]">Our Best Sellers</h2>
          <p className="text-xs sm:text-sm text-[#4E5F54]">
            Trusted by households across India for authentic herbal oral care
          </p>
        </div>

        {loadingProducts ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[460px] rounded-2xl border border-[#E5DFD0] bg-white animate-pulse" />
            ))}
          </div>
        ) : bestSellers.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {bestSellers.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E5DFD0] bg-white p-10 text-center">
            <Link to="/shop" className="text-xs font-semibold text-[#174D35] underline">
              Browse Full Catalog →
            </Link>
          </div>
        )}
      </section>

      {/* 4. Five-Pillar Brand Trust Strip */}
      <section className="border-y border-[#E5DFD0] bg-white" aria-label="Brand Benefits">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 xl:px-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:gap-px lg:divide-x divide-[#E5DFD0]">
            {benefitsList.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-center gap-3.5 py-5 px-3 lg:px-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#E5DFD0] bg-[#FAF8F0] text-[#174D35]">
                  <Icon className="h-5 w-5 text-[#174D35] stroke-[1.75]" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-[13px] font-semibold text-[#174D35] leading-snug">{title}</p>
                  <p className="text-[11px] text-[#4E5F54] mt-0.5 truncate">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Featured Ayurvedic Products */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:py-16 xl:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5D7554]">Daily Oral Rituals</span>
            <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#174D35] mt-1">Featured Ayurvedic Products</h2>
          </div>
          <Link to="/shop" className="text-xs font-semibold text-[#174D35] hover:text-[#C5A45B] inline-flex items-center gap-1.5 transition">
            <span>Explore All Products</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loadingProducts ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[460px] rounded-2xl border border-[#E5DFD0] bg-white animate-pulse" />
            ))}
          </div>
        ) : featuredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {featuredProducts.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </div>
        ) : null}
      </section>

      {/* 6. Special Offers & Discounts */}
      {offers.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 pb-14 sm:px-6 xl:px-10">
          <div className="rounded-3xl border border-[#174D35]/15 bg-[#174D35] text-white p-7 sm:p-11">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
              <div className="space-y-2 max-w-xl">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C5A45B]">
                  <Sparkles className="h-3.5 w-3.5" /> Special Store Offers
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white">
                  Save on Your Ayurvedic Oral Care Order
                </h2>
                <p className="text-xs sm:text-sm text-white/80">
                  Apply an active coupon code in your shopping cart at checkout.
                </p>
              </div>
              <Link
                to="/shop"
                className="self-start lg:self-auto inline-flex items-center gap-2 rounded-full bg-[#C5A45B] px-7 py-3 text-xs font-bold uppercase tracking-wider text-[#103D2A] transition hover:bg-[#D6BC7D]"
              >
                Shop with Offer <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {offers.map((offer) => (
                <div
                  key={offer._id}
                  className="rounded-2xl border border-[#C5A45B]/35 bg-[#103D2A]/70 p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#C5A45B]/15 px-3 py-1 font-mono text-sm font-bold text-[#C5A45B] border border-[#C5A45B]/35">
                        <Tag className="h-3.5 w-3.5" /> {offer.code}
                      </span>
                      <span className="text-xs font-semibold text-[#D6BC7D]">
                        {offer.type === 'percentage' ? `${offer.value}% OFF` : `₹${offer.value} OFF`}
                      </span>
                    </div>
                    <p className="mt-3 text-xs text-white/85 leading-relaxed">
                      {offer.description || `Valid on orders of ₹${offer.minOrderValue || 0} or more.`}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-white/10 text-[11px] text-white/75">
                    <span>Min order: ₹{offer.minOrderValue || 0}</span>
                    <button
                      type="button"
                      onClick={() => handleCopyCoupon(offer.code)}
                      className="inline-flex items-center gap-1 font-semibold text-[#C5A45B] hover:text-white transition"
                    >
                      {copiedCode === offer.code ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Copy Code
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. Ayurvedic Ingredients & Benefits */}
      <section className="border-t border-[#E5DFD0] bg-white py-14 lg:py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 xl:px-10">
          <div className="grid gap-10 lg:grid-cols-12 items-start">
            <div className="lg:col-span-5 space-y-5">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5D7554]">Botanical Transparency</span>
              <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#174D35] leading-tight">
                36 Listed Botanicals &amp; Natural Minerals
              </h2>
              <p className="text-sm leading-7 text-[#4E5F54]">
                Review the Hindi ingredient names and quantities supplied by the brand. Common English names are provided for clarity alongside traditional Ayurvedic context.
              </p>
              <div className="rounded-2xl border border-[#C5A45B]/45 bg-[#FAF8F0] p-4 text-xs leading-6 text-[#26352C]">
                <strong className="font-semibold text-[#174D35]">Formula transparency note:</strong> The 36 supplied quantities total <strong>{suppliedFormulaTotal} g</strong> and are preserved as provided alongside the 100 g jar declaration. Follow printed packaging directions.
              </div>
              <Link
                to="/ingredients"
                className="inline-flex items-center gap-2 rounded-full bg-[#103D2A] px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#174D35]"
              >
                <span>View All {ingredients.length} Ingredients</span>
                <ArrowRight className="h-4 w-4 text-[#C5A45B]" />
              </Link>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {herbHighlights.map((herb) => (
                <div key={herb.nameEnglish} className="rounded-2xl border border-[#E5DFD0] bg-[#FAF8F0] p-5 transition hover:border-[#829B78]">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5D7554]">
                      <Leaf className="h-3.5 w-3.5 stroke-[1.75]" /> {herb.nameEnglish}
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#174D35] border border-[#E5DFD0]">
                      {herb.qty}
                    </span>
                  </div>
                  <p className="font-devanagari-serif text-base font-semibold text-[#174D35]" lang="hi">
                    {herb.nameHindi}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#4E5F54]">{herb.benefit}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. Customer Testimonials */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:py-16 xl:px-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5D7554]">Verified Feedback</span>
            <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#174D35] mt-1">Customer Testimonials</h2>
          </div>
          <Link to="/shop" className="text-xs font-semibold text-[#174D35] hover:text-[#C5A45B] inline-flex items-center gap-1.5 transition">
            <span>Read Product Reviews</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {testimonials.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.slice(0, 3).map((review) => (
              <blockquote
                key={review._id}
                className="rounded-2xl border border-[#E5DFD0] bg-white p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <RatingStars rating={review.rating} size="sm" showCount={false} />
                  <p className="text-sm leading-relaxed text-[#26352C]">“{review.comment}”</p>
                </div>
                <footer className="pt-3 border-t border-[#E5DFD0] text-xs flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-[#174D35]">{review.customerName}</p>
                    <p className="text-[11px] text-[#5D7554] font-medium">Verified Purchase</p>
                  </div>
                  <span className="text-[11px] text-[#4E5F54]">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </span>
                </footer>
              </blockquote>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E5DFD0] bg-white p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#5D7554]">
                <Award className="h-4 w-4 text-[#C5A45B]" /> Verified Reviews Only
              </div>
              <h3 className="font-serif text-xl font-semibold text-[#174D35]">
                Authentic feedback from real, delivered orders
              </h3>
              <p className="text-xs sm:text-sm text-[#4E5F54] leading-relaxed">
                We only publish customer reviews linked to verified delivered orders. Ordered Jeevan Shaili Ayurvedic Dant Manjan? Share your experience on the product page.
              </p>
            </div>
            <Link
              to="/product/jeevan-shaili-ayurvedic-dant-manjan"
              className="shrink-0 rounded-full bg-[#103D2A] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#174D35] transition"
            >
              Write a Verified Review
            </Link>
          </div>
        )}
      </section>

      {/* Brand Video & Social Community */}
      <section className="mx-auto max-w-[1440px] px-4 pb-14 sm:px-6 xl:px-10">
        <div className="grid items-center gap-8 rounded-3xl border border-[#E5DFD0] bg-white p-6 sm:p-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#5D7554]">
              <Youtube className="h-4 w-4 text-[#6B4E3D]" /> Official Channel
            </span>
            <h2 className="font-serif text-2xl font-bold text-[#174D35] sm:text-3xl">
              Discover Jeevan Shaili Ayurveda
            </h2>
            <p className="text-sm leading-6 text-[#4E5F54]">
              Watch our introduction video from Banda, Uttar Pradesh and connect with our official channels for Ayurvedic oral wellness updates.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <a
                href={SITE.socialLinks.youtube}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#103D2A] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#174D35]"
              >
                <Youtube className="h-4 w-4 text-[#C5A45B]" /> YouTube
              </a>
              <a
                href={SITE.socialLinks.instagram}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[#E5DFD0] bg-[#FAF8F0] px-4 py-2.5 text-xs font-semibold text-[#174D35] transition hover:border-[#829B78]"
              >
                <Instagram className="h-4 w-4 text-[#6B4E3D]" /> Instagram
              </a>
              <a
                href={SITE.socialLinks.facebook}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[#E5DFD0] bg-[#FAF8F0] px-4 py-2.5 text-xs font-semibold text-[#174D35] transition hover:border-[#829B78]"
              >
                <Facebook className="h-4 w-4 text-[#174D35]" /> Facebook
              </a>
            </div>
          </div>
          <div className="aspect-video w-full overflow-hidden rounded-2xl border border-[#E5DFD0] bg-black">
            <iframe
              className="h-full w-full"
              src="https://www.youtube-nocookie.com/embed/Fd-WTqxF7K0"
              title="Jeevan Shaili Ayurveda video"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </div>
      </section>

      {/* 9. Newsletter Subscription */}
      <Newsletter />
    </main>
  );
};
