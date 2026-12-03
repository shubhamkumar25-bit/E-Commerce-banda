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
  PackageCheck,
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
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    Promise.allSettled([
      api.getProducts({ featured: 'true', limit: '4' }),
      api.getProducts({ bestseller: 'true', limit: '4' }),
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

  // Build 6 equally sized desktop category/collection cards preserving live DB categories
  const curatedCollectionFallbacks = [
    {
      id: 'best-sellers',
      title: 'Best Sellers',
      subtitle: 'Most ordered herbal packs',
      to: '/shop?sort=popular',
      image: '',
      icon: Award
    },
    {
      id: 'featured-care',
      title: 'Featured Care',
      subtitle: 'Daily oral wellness picks',
      to: '/shop?featured=true',
      image: '',
      icon: Sparkles
    },
    {
      id: 'herbal-ingredients',
      title: '36 Botanicals',
      subtitle: 'Open ingredient guide',
      to: '/ingredients',
      image: '',
      icon: Leaf
    },
    {
      id: 'complete-catalog',
      title: 'All Products',
      subtitle: 'Explore full collection',
      to: '/shop',
      image: '',
      icon: PackageCheck
    }
  ];

  const categoryCards = [
    ...categories.map((cat) => {
      const hasGenericImage = cat.image?.includes('jeevan-shaili-dant-manjan.jpg');
      return {
        id: cat._id,
        title: cat.nameEnglish || cat.name,
        subtitle: cat.nameHindi || 'Ayurvedic collection',
        to: `/shop?category=${encodeURIComponent(cat.slug)}`,
        image: hasGenericImage ? SITE.productImage : resolveImageUrl(cat.image),
        icon: Leaf
      };
    }),
    ...curatedCollectionFallbacks
  ].slice(0, 6);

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
      {/* 1. Impactful Two-Column Botanical Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FAF8F0] via-[#EEF3E4] to-[#DCE7CD]">
        {/* Tasteful Botanical Surroundings */}
        <svg
          className="pointer-events-none absolute -left-8 top-8 h-48 w-48 text-[#829B78]/25"
          viewBox="0 0 180 180"
          fill="none"
          aria-hidden="true"
        >
          <path d="M10 30C62 28 102 58 124 110C72 104 32 76 10 30Z" fill="currentColor" />
          <path d="M4 96C46 88 80 104 98 140C58 140 24 126 4 96Z" fill="currentColor" opacity="0.7" />
        </svg>
        <svg
          className="pointer-events-none absolute -right-8 bottom-4 h-64 w-64 text-[#174D35]/10"
          viewBox="0 0 220 220"
          fill="none"
          aria-hidden="true"
        >
          <path d="M210 190C140 178 96 132 82 64C150 76 196 122 210 190Z" fill="currentColor" />
          <path d="M204 108C158 104 124 78 108 38C148 42 182 68 204 108Z" fill="currentColor" opacity="0.65" />
        </svg>

        <div className="relative mx-auto grid max-w-[1440px] items-center gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:gap-12 lg:px-10 lg:py-16">
          {/* Left Typography & CTAs */}
          <div className="space-y-5 sm:space-y-6 text-center lg:col-span-6 lg:text-left min-w-0">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#829B78]/40 bg-white/90 px-3.5 py-1.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.12em] text-[#174D35] shadow-sm">
              <Leaf className="h-3.5 w-3.5 text-[#829B78] shrink-0" />
              <span className="truncate">Crafted in Banda, UP • Traditional Ayurveda</span>
            </div>

            <h1
              className="font-devanagari-serif text-3xl font-bold leading-[1.28] text-[#174D35] sm:text-5xl xl:text-[54px]"
              lang="hi"
            >
              35+ प्राकृतिक जड़ी-बूटियों के मिश्रण से निर्मित
              <span className="mt-2 block text-[#235D3F]">शुद्ध आयुर्वेदिक दंत मंजन</span>
            </h1>

            <div className="space-y-2">
              <p className="font-devanagari-sans text-lg sm:text-xl font-semibold text-[#6B4E3D]" lang="hi">
                {SITE.tagline}
              </p>
              <p className="mx-auto max-w-xl text-sm sm:text-base leading-7 text-[#26352C]/85 lg:mx-0">
                Authentic herbal tooth powder blended with Babool, Neem, Mulethi, Triphala, Clove, and Bhimseni Camphor—crafted with full ingredient transparency for fresh, balanced daily oral care.
              </p>
            </div>

            {/* Primary & Secondary CTA Buttons */}
            <div className="flex flex-col justify-center gap-3.5 pt-2 sm:flex-row lg:justify-start">
              <Link
                to="/shop"
                className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#174D35] px-8 py-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#103A29]"
              >
                <ShoppingCart className="h-4 w-4 text-[#C5A45B]" />
                <span>Shop Ayurvedic Collection</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/ingredients"
                className="inline-flex items-center justify-center gap-2.5 rounded-full border-2 border-[#174D35]/40 bg-white/80 px-7 py-4 text-sm font-semibold text-[#174D35] transition hover:border-[#174D35] hover:bg-white"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#174D35] text-white">
                  <Play className="h-2.5 w-2.5 fill-current ml-0.5" />
                </span>
                <span>Explore 36 Herbs</span>
              </Link>
            </div>

            {/* Compact Hero Botanical Proof Strip */}
            <div className="flex flex-wrap items-center justify-center gap-6 pt-3 text-xs text-[#26352C]/85 lg:justify-start">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Leaf className="h-4 w-4 text-[#174D35]" /> 35+ Natural Botanicals
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <ShieldCheck className="h-4 w-4 text-[#174D35]" /> Sealed 100 g Jars
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <PackageCheck className="h-4 w-4 text-[#174D35]" /> Dispatched from Banda, UP
              </span>
            </div>
          </div>

          {/* Right Large Product Packaging Showcase */}
          <div className="relative mx-auto w-full max-w-[440px] sm:max-w-[500px] lg:col-span-6 min-w-0">
            <div className="relative rounded-3xl border border-[#E5DFD0] bg-white p-4 sm:p-7 shadow-luxury">
              {/* Botanical Halo & Seal */}
              <div className="absolute right-2 top-2 sm:-right-4 sm:-top-4 z-20 flex h-20 w-20 sm:h-28 sm:w-28 items-center justify-center rounded-full bg-[#174D35] text-center text-white shadow-lg border-4 border-[#FAF8F0]">
                <span className="font-serif text-[11px] sm:text-sm font-semibold leading-tight px-1.5">
                  Healthy
                  <br />
                  Smile
                  <br />
                  Naturally
                </span>
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-white p-2 sm:p-4">
                <SafeImage
                  src={SITE.productImage}
                  alt="Jeevan Shaili Ayurveda Dant Manjan 100g jar"
                  className="mx-auto w-full max-w-[420px] aspect-square object-contain"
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

      {/* 2. Horizontal 5-Pillar Benefits Bar */}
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

      {/* 3. Shop by Category — 6 Equal-Sized Cards on Desktop */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:py-16 xl:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#829B78]">
              Explore Collections
            </span>
            <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#174D35] mt-1">
              Shop by Category
            </h2>
          </div>
          <Link to="/shop" className="text-xs font-semibold text-[#174D35] hover:text-[#C5A45B] inline-flex items-center gap-1.5 transition">
            <span>View All Products</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
          {categoryCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.id}
                to={card.to}
                className="group flex flex-col justify-between rounded-2xl border border-[#E5DFD0] bg-white p-4 transition duration-300 hover:-translate-y-1 hover:border-[#829B78] hover:shadow-luxury"
              >
                <div className={`aspect-square w-full overflow-hidden rounded-xl border border-[#E5DFD0]/70 p-3 flex items-center justify-center relative ${card.image ? 'bg-white' : 'bg-gradient-to-br from-[#EEF3E4] to-[#FAF8F0]'}`}>
                  {card.image ? (
                    <SafeImage
                      src={card.image}
                      alt={card.title}
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#174D35] text-[#C5A45B] shadow-sm transition-transform duration-300 group-hover:scale-110 border-4 border-white">
                        <Icon className="h-9 w-9 stroke-[1.75]" />
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-widest text-[#5D7554]">
                        Collection
                      </span>
                    </div>
                  )}
                </div>
                <div className="pt-3.5 text-center space-y-1">
                  <h3 className="font-serif text-sm sm:text-[15px] font-semibold text-[#174D35] group-hover:text-[#6B4E3D] transition-colors line-clamp-1">
                    {card.title}
                  </h3>
                  <p className="text-[11px] text-[#4E5F54] line-clamp-1">{card.subtitle}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. Our Best Sellers */}
      <section className="border-y border-[#E5DFD0] bg-white py-14 lg:py-20">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 xl:px-10">
          <div className="mb-10 text-center space-y-2">
            <div className="mx-auto flex max-w-md items-center justify-center gap-4">
              <span className="h-px flex-1 bg-[#E5DFD0]" />
              <Leaf className="h-5 w-5 text-[#829B78]" />
              <span className="h-px flex-1 bg-[#E5DFD0]" />
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#174D35]">Our Best Sellers</h2>
            <p className="text-xs sm:text-sm text-[#4E5F54]">
              Trusted by households across India for authentic herbal oral care
            </p>
          </div>

          {loadingProducts ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-[460px] rounded-2xl border border-[#E5DFD0] bg-[#FAF8F0] animate-pulse" />
              ))}
            </div>
          ) : bestSellers.length > 0 ? (
            <div className={`grid grid-cols-1 sm:grid-cols-2 gap-6 ${bestSellers.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
              {bestSellers.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#E5DFD0] bg-[#FAF8F0] p-10 text-center">
              <Link to="/shop" className="text-xs font-semibold text-[#174D35] underline">
                Browse Full Catalog →
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 5. Featured Formulations */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:py-16 xl:px-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#829B78]">Daily Oral Rituals</span>
            <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#174D35] mt-1">Featured Ayurvedic Products</h2>
          </div>
          <Link to="/shop" className="text-xs font-semibold text-[#174D35] hover:text-[#C5A45B] inline-flex items-center gap-1.5 transition">
            <span>Explore All Products</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loadingProducts ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-[460px] rounded-2xl border border-[#E5DFD0] bg-white animate-pulse" />
            ))}
          </div>
        ) : featuredProducts.length > 0 ? (
          <div className={`grid grid-cols-1 sm:grid-cols-2 gap-6 ${featuredProducts.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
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
                className="self-start lg:self-auto inline-flex items-center gap-2 rounded-full bg-[#C5A45B] px-7 py-3 text-xs font-bold uppercase tracking-wider text-[#103A29] transition hover:bg-[#D6BC7D]"
              >
                Shop with Offer <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {offers.map((offer) => (
                <div
                  key={offer._id}
                  className="rounded-2xl border border-[#C5A45B]/35 bg-[#103A29]/70 p-5 flex flex-col justify-between gap-4"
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
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#829B78]">Botanical Transparency</span>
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
                className="inline-flex items-center gap-2 rounded-full bg-[#174D35] px-7 py-3.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#103A29]"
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
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#829B78]">Verified Feedback</span>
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
              className="shrink-0 rounded-full bg-[#174D35] px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-[#103A29] transition"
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
            <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#829B78]">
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
                className="inline-flex items-center gap-2 rounded-full bg-[#174D35] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#103A29]"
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
