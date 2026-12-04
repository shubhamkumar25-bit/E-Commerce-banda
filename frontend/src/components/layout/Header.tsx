import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Heart, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { SITE } from '../../config/site';
import { api } from '../../services/api';
import { Category } from '../../types';

const labels = {
  en: {
    home: 'Home',
    shop: 'Shop All',
    categories: 'Categories',
    story: 'Our Story',
    about: 'About Us',
    ingredients: 'Ingredients',
    blog: 'Ayurveda Blog',
    track: 'Track Order',
    contact: 'Contact',
    search: 'Search products...',
    searchBtn: 'Search',
    cart: 'Cart',
    wishlist: 'Wishlist',
    account: 'Account',
    loading: 'Loading categories…',
    unavailable: 'Categories unavailable'
  },
  hi: {
    home: 'होम',
    shop: 'सभी उत्पाद',
    categories: 'श्रेणियाँ',
    story: 'हमारी कहानी',
    about: 'हमारे बारे में',
    ingredients: 'सामग्री',
    blog: 'आयुर्वेद ब्लॉग',
    track: 'ऑर्डर ट्रैक',
    contact: 'संपर्क',
    search: 'उत्पाद खोजें…',
    searchBtn: 'खोजें',
    cart: 'कार्ट',
    wishlist: 'विशलिस्ट',
    account: 'मेरा खाता',
    loading: 'श्रेणियाँ लोड हो रही हैं…',
    unavailable: 'श्रेणियाँ उपलब्ध नहीं हैं'
  }
} as const;

export const Header: React.FC = () => {
  const { totalItems } = useCart();
  const { customer, wishlistIds } = useAuth();
  const { language, setLanguage } = useLanguage();
  const text = labels[language];
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const categoriesRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    api.getCategories()
      .then((data) => {
        const unique = (data || []).filter((category: Category, index: number, list: Category[]) =>
          category.slug && list.findIndex((item) => item.slug === category.slug) === index
        );
        setCategories(unique);
        setCategoriesError(false);
      })
      .catch(() => setCategoriesError(true))
      .finally(() => setCategoriesLoading(false));
  }, []);

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (categoriesRef.current && !categoriesRef.current.contains(event.target as Node)) setCategoriesOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, []);

  const navLinks = [
    { key: 'home', path: '/' },
    { key: 'shop', path: '/shop' },
    { key: 'story', path: '/our-story' },
    { key: 'about', path: '/about-us' },
    { key: 'ingredients', path: '/ingredients' },
    { key: 'blog', path: '/blog' },
    { key: 'track', path: '/track-order' },
    { key: 'contact', path: '/contact' }
  ] as const;

  const categoryName = (category: Category) => language === 'hi'
    ? category.nameHindi || category.nameEnglish || category.name
    : category.nameEnglish || category.name;

  const goToCategory = (slug: string) => {
    navigate(`/shop?category=${encodeURIComponent(slug)}`);
    setCategoriesOpen(false);
    setMobileMenuOpen(false);
  };

  const handleSearchSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    setSearchQuery('');
    setMobileSearchOpen(false);
    setMobileMenuOpen(false);
  };

  const isActive = (path: string) => path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);
  const firstName = customer?.name?.split(' ')[0];

  const categoryMenu = (mobile = false) => (
    <div className={mobile ? 'mt-1 space-y-0.5 rounded-xl border-l-2 border-[#829B78]/40 pl-3' : 'absolute left-0 top-full mt-2 w-60 rounded-2xl border border-[#E5DFD0] bg-white p-2 shadow-luxury z-50'}>
      {categoriesLoading && <p className="px-4 py-3 text-xs text-charcoal-muted">{text.loading}</p>}
      {!categoriesLoading && categoriesError && <p className="px-4 py-3 text-xs text-red-600">{text.unavailable}</p>}
      {!categoriesLoading && !categoriesError && categories.length === 0 && <p className="px-4 py-3 text-xs text-charcoal-muted">{text.unavailable}</p>}
      {!categoriesLoading && !categoriesError && categories.map((category) => (
        <button
          key={category._id}
          type="button"
          onClick={() => goToCategory(category.slug)}
          className="block w-full rounded-xl px-4 py-2.5 text-left text-xs font-semibold text-[#26352C] transition hover:bg-[#FAF8F0] hover:text-[#174D35]"
        >
          {categoryName(category)}
        </button>
      ))}
    </div>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-[#E5DFD0] bg-white/95 backdrop-blur-md shadow-sm">
      {/* Single-Row Reference Header: Brand (Left) | Navigation (Center) | Search & Action Icons (Right) */}
      <div className="mx-auto max-w-[1440px] px-3 sm:px-5 xl:px-7">
        <div className="flex items-center justify-between gap-2 sm:gap-3 xl:gap-4 h-16 sm:h-[72px]">
          {/* Left: Hamburger (<xl) + Brand Logo */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="rounded-xl p-1.5 sm:p-2 text-[#174D35] xl:hidden hover:bg-[#FAF8F0] transition shrink-0"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link to="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0" onClick={() => setMobileMenuOpen(false)}>
              <img
                src="/jeevan-shaili-logo.png"
                alt="Jeevan Shaili Ayurveda logo"
                className="h-8 w-8 object-contain sm:h-10 sm:w-10 shrink-0"
              />
              <div className="leading-none min-w-0">
                <span className="block font-serif text-[13px] sm:text-[15px] font-bold uppercase tracking-[0.02em] text-[#174D35] sm:whitespace-nowrap">
                  <span className="sm:hidden">Jeevan Shaili</span>
                  <span className="hidden sm:inline">Jeevan Shaili Ayurveda</span>
                </span>
                <span className="mt-0.5 block text-[9px] sm:text-[10.5px] italic text-[#4E5F54] tracking-wide sm:whitespace-nowrap">
                  <span className="sm:hidden font-normal not-italic uppercase tracking-[0.14em] text-[#5D7554]">Ayurveda</span>
                  <span className="hidden sm:inline">Live Healthy… Naturally…</span>
                </span>
              </div>
            </Link>
          </div>

          {/* Center: Navigation Links (Desktop >= 1280px, non-overlapping single row) */}
          <nav
            className="hidden xl:flex items-center justify-center gap-3 2xl:gap-4 shrink-0"
            aria-label="Primary navigation"
          >
            {navLinks.slice(0, 2).map((link) => (
              <Link
                key={link.key}
                to={link.path}
                className={`whitespace-nowrap border-b-2 py-1.5 text-[12.5px] font-medium transition shrink-0 ${
                  isActive(link.path)
                    ? 'border-[#174D35] text-[#174D35] font-semibold'
                    : 'border-transparent text-[#26352C] hover:text-[#174D35]'
                }`}
              >
                {text[link.key]}
              </Link>
            ))}

            <div ref={categoriesRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setCategoriesOpen((open) => !open)}
                className="flex items-center gap-0.5 whitespace-nowrap border-b-2 border-transparent py-1.5 text-[12.5px] font-medium text-[#26352C] hover:text-[#174D35] transition"
                aria-expanded={categoriesOpen}
              >
                <span>{text.categories}</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${categoriesOpen ? 'rotate-180' : ''}`} />
              </button>
              {categoriesOpen && categoryMenu()}
            </div>

            {navLinks.slice(2).map((link) => (
              <Link
                key={link.key}
                to={link.path}
                className={`whitespace-nowrap border-b-2 py-1.5 text-[12.5px] font-medium transition shrink-0 ${
                  isActive(link.path)
                    ? 'border-[#174D35] text-[#174D35] font-semibold'
                    : 'border-transparent text-[#26352C] hover:text-[#174D35]'
                }`}
              >
                {text[link.key]}
              </Link>
            ))}
          </nav>

          {/* Right: Compact Search Bar + Action Icons */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <form onSubmit={handleSearchSubmit} className="relative hidden md:flex items-center">
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={text.search}
                aria-label={text.searchBtn}
                className="w-40 lg:w-44 xl:w-40 2xl:w-44 rounded-full border border-[#DFD8C8] bg-[#FAF8F0] py-1.5 pl-3.5 pr-8 text-xs text-[#26352C] placeholder:text-[#4E5F54]/70 outline-none transition focus:border-[#174D35] focus:bg-white"
              />
              <button
                type="submit"
                aria-label={text.searchBtn}
                className="absolute right-2 flex h-5 w-5 items-center justify-center text-[#4E5F54] hover:text-[#174D35] transition"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
            </form>

            <button
              type="button"
              onClick={() => setMobileSearchOpen((open) => !open)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5DFD0] bg-[#FAF8F0] text-[#174D35] md:hidden transition"
              aria-label={text.searchBtn}
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
              className="h-8 rounded-full border border-[#DFD8C8] bg-[#FAF8F0] px-2.5 text-[10px] sm:text-[11px] font-semibold text-[#174D35] hover:border-[#174D35] transition whitespace-nowrap"
              aria-label="Change language"
            >
              {language === 'en' ? 'हिंदी' : 'EN'}
            </button>

            <Link
              to="/account?tab=wishlist"
              className="relative hidden sm:flex h-8 w-8 items-center justify-center rounded-full border border-[#E5DFD0] bg-[#FAF8F0] text-[#174D35] hover:border-[#829B78] hover:bg-white transition"
              aria-label={text.wishlist}
              title={text.wishlist}
            >
              <Heart className="h-3.5 w-3.5 stroke-[1.8]" />
              {wishlistIds.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C5A45B] px-1 text-[9px] font-bold text-[#103D2A]">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <Link
              to="/account"
              className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full border border-[#E5DFD0] bg-[#FAF8F0] text-[#174D35] hover:border-[#829B78] hover:bg-white transition"
              aria-label={text.account}
              title={firstName ? firstName : text.account}
            >
              <UserRound className="h-3.5 w-3.5 stroke-[1.8] shrink-0" />
            </Link>

            <Link
              to="/cart"
              className="relative flex h-8 sm:h-9 items-center gap-1.5 rounded-full bg-[#103D2A] px-2.5 sm:px-3 text-white hover:bg-[#174D35] transition"
              aria-label={text.cart}
            >
              <ShoppingBag className="h-4 w-4 text-[#C5A45B] stroke-[1.8]" />
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C5A45B] px-1 text-[10px] font-bold text-[#103D2A]">
                {totalItems}
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Expandable Search */}
      {mobileSearchOpen && (
        <div className="border-t border-[#E5DFD0] bg-[#FAF8F0] px-4 py-3 md:hidden">
          <form onSubmit={handleSearchSubmit} className="mx-auto flex max-w-xl gap-2">
            <input
              autoFocus
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={text.search}
              className="min-w-0 flex-1 rounded-full border border-[#DFD8C8] bg-white px-4 py-2 text-xs text-[#26352C] outline-none focus:border-[#174D35]"
            />
            <button type="submit" className="rounded-full bg-[#103D2A] px-5 py-2 text-xs font-semibold text-white">
              {text.searchBtn}
            </button>
          </form>
        </div>
      )}

      {/* Tablet / Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#E5DFD0] bg-white px-5 py-4 shadow-luxury xl:hidden max-h-[82vh] overflow-y-auto">
          <div className="mb-3 border-b border-[#E5DFD0] pb-3 text-xs text-[#4E5F54] flex items-center justify-between gap-2">
            <span>{SITE.phoneDisplay}</span>
            <Link to="/admin/login" onClick={() => setMobileMenuOpen(false)} className="font-semibold text-[#174D35] hover:underline">
              Admin Portal
            </Link>
          </div>
          <div className="space-y-1">
            {navLinks.slice(0, 2).map((link) => (
              <Link
                key={link.key}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`block rounded-xl px-3 py-2.5 text-sm font-medium ${isActive(link.path) ? 'bg-[#FAF8F0] text-[#174D35] font-semibold' : 'text-[#26352C] hover:bg-[#FAF8F0]'}`}
              >
                {text[link.key]}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => setCategoriesOpen((open) => !open)}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#26352C] hover:bg-[#FAF8F0]"
            >
              {text.categories}
              <ChevronDown className={`h-4 w-4 transition-transform ${categoriesOpen ? 'rotate-180' : ''}`} />
            </button>
            {categoriesOpen && categoryMenu(true)}
            {navLinks.slice(2).map((link) => (
              <Link
                key={link.key}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`block rounded-xl px-3 py-2.5 text-sm font-medium ${isActive(link.path) ? 'bg-[#FAF8F0] text-[#174D35] font-semibold' : 'text-[#26352C] hover:bg-[#FAF8F0]'}`}
              >
                {text[link.key]}
              </Link>
            ))}
            <div className="pt-3 mt-2 border-t border-[#E5DFD0] grid grid-cols-2 gap-2">
              <Link
                to="/account"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#FAF8F0] px-3 py-2.5 text-xs font-semibold text-[#174D35]"
              >
                <UserRound className="h-4 w-4" />
                {firstName ? firstName : text.account}
              </Link>
              <Link
                to="/account?tab=wishlist"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#FAF8F0] px-3 py-2.5 text-xs font-semibold text-[#174D35]"
              >
                <Heart className="h-4 w-4" />
                {text.wishlist} ({wishlistIds.length})
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
