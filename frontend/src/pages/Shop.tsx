import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, SlidersHorizontal, ArrowUpDown, X, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { api } from '../services/api';
import { Product, Category } from '../types';
import { ProductCard } from '../components/common/ProductCard';

export const Shop: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const currentCategory = searchParams.get('category') || 'all';
  const currentSearch = searchParams.get('search') || '';
  const currentSort = searchParams.get('sort') || 'newest';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const currentPage = Math.max(1, Number(searchParams.get('page') || 1));

  const [searchInput, setSearchInput] = useState(currentSearch);

  useEffect(() => {
    setSearchInput(currentSearch);
  }, [currentSearch]);

  useEffect(() => {
    setLoading(true);
    const params: Record<string, string> = {
      page: String(currentPage),
      limit: '9'
    };
    if (currentCategory && currentCategory !== 'all') params.category = currentCategory;
    if (currentSearch) params.search = currentSearch;
    if (currentSort) params.sort = currentSort;
    if (minPrice) params.minPrice = minPrice;
    if (maxPrice) params.maxPrice = maxPrice;

    Promise.all([
      api.getProducts(params),
      api.getCategories()
    ]).then(([prodRes, catRes]) => {
      setProducts(prodRes.products || []);
      setTotal(prodRes.total || 0);
      setTotalPages(Math.max(1, prodRes.pages || 1));
      setCategories(catRes || []);
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });
  }, [searchParams, currentCategory, currentSearch, currentSort, minPrice, maxPrice, currentPage]);

  const updateFilter = (key: string, value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (!value || value === 'all') {
      newParams.delete(key);
    } else {
      newParams.set(key, value);
    }
    if (key !== 'page') {
      newParams.delete('page');
    }
    setSearchParams(newParams);
  };

  const clearFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilter('search', searchInput.trim());
  };

  const FilterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-beige-dark">
        <h3 className="font-serif font-bold text-base text-forest flex items-center gap-2">
          <Filter className="w-4 h-4 text-earth" /> Filters
        </h3>
        {(currentCategory !== 'all' || currentSearch || minPrice || maxPrice) && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs text-red-600 hover:underline font-semibold"
          >
            Reset All
          </button>
        )}
      </div>

      {/* Keyword Search */}
      <form onSubmit={handleSearchSubmit}>
        <label className="block text-xs font-bold text-forest uppercase tracking-wider mb-2">Search Products</label>
        <div className="relative flex gap-1.5">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                if (!e.target.value) updateFilter('search', '');
              }}
              placeholder="Dant Manjan, Family Pack..."
              className="w-full pl-3 pr-8 py-2 text-xs bg-beige-light rounded-xl border border-beige-dark focus:outline-none focus:border-forest font-medium"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  updateFilter('search', '');
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            aria-label="Apply search"
            className="px-3 py-2 bg-forest text-cream rounded-xl text-xs font-bold hover:bg-forest-dark transition"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
        </div>
      </form>

      {/* Price Filter */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-forest uppercase tracking-wider">Price Range (₹)</label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => updateFilter('minPrice', e.target.value)}
            placeholder="Min ₹"
            aria-label="Minimum price"
            className="w-full rounded-xl border border-beige-dark bg-beige-light px-3 py-2 text-xs font-bold text-forest focus:outline-none focus:border-forest"
          />
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => updateFilter('maxPrice', e.target.value)}
            placeholder="Max ₹"
            aria-label="Maximum price"
            className="w-full rounded-xl border border-beige-dark bg-beige-light px-3 py-2 text-xs font-bold text-forest focus:outline-none focus:border-forest"
          />
        </div>
      </div>

      {/* Category List */}
      <div className="space-y-2">
        <label className="block text-xs font-bold text-forest uppercase tracking-wider">Categories</label>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              updateFilter('category', 'all');
              setMobileFilterOpen(false);
            }}
            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition ${
              currentCategory === 'all' ? 'bg-forest text-cream' : 'text-slate-600 hover:bg-beige-light'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => {
                updateFilter('category', cat.slug);
                setMobileFilterOpen(false);
              }}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition ${
                currentCategory === cat.slug ? 'bg-forest text-cream' : 'text-slate-600 hover:bg-beige-light'
              }`}
            >
              {cat.nameEnglish || cat.name}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 bg-sage-light rounded-xl border border-sage/20 text-xs text-forest space-y-1.5">
        <p className="font-bold">Authentic Banda Formulation</p>
        <p className="text-[11px] leading-relaxed text-slate-600">
          All prices, discounts, and inventory are verified live from our Banda catalog.
        </p>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      {/* Page Header */}
      <div className="bg-forest text-cream p-8 sm:p-12 rounded-3xl border border-forest-dark relative overflow-hidden">
        <div className="relative z-10 space-y-3 max-w-2xl">
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">Ayurvedic Oral Formulations</span>
          <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-white tracking-tight">
            Shop Jeevan Shaili Collection
          </h1>
          <p className="text-cream/85 text-sm sm:text-base leading-relaxed">
            Discover Jeevan Shaili Ayurvedic Dant Manjan packs crafted with 35+ natural botanicals in Banda, Uttar Pradesh.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar Strip */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-beige-dark shadow-sm">
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-none">
          <button
            type="button"
            onClick={() => updateFilter('category', 'all')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition whitespace-nowrap ${
              currentCategory === 'all'
                ? 'bg-forest text-cream shadow-sm'
                : 'bg-beige-light text-forest hover:bg-beige'
            }`}
          >
            All Products ({total})
          </button>
          {categories.map((cat) => (
            <button
              key={cat._id}
              type="button"
              onClick={() => updateFilter('category', cat.slug)}
              className={`px-4 py-2 rounded-full text-xs font-bold transition whitespace-nowrap ${
                currentCategory === cat.slug
                  ? 'bg-forest text-cream shadow-sm'
                  : 'bg-beige-light text-forest hover:bg-beige'
              }`}
            >
              {cat.nameEnglish || cat.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden flex items-center gap-1.5 px-3.5 py-2 bg-beige-light text-forest text-xs font-bold rounded-xl border border-beige-dark"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-earth" /> Filters
          </button>

          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <ArrowUpDown className="w-4 h-4 text-earth shrink-0" />
            <select
              value={currentSort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              aria-label="Sort products"
              className="bg-beige-light border border-beige-dark text-forest text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:border-forest"
            >
              <option value="newest">New Arrivals</option>
              <option value="popular">Best Sellers</option>
              <option value="rating">Highest Rated</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div
          className="fixed inset-0 z-50 bg-forest-dark/50 backdrop-blur-sm lg:hidden flex justify-end"
          onClick={() => setMobileFilterOpen(false)}
        >
          <div
            className="w-full max-w-xs bg-white h-full p-6 overflow-y-auto shadow-2xl space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-serif font-bold text-forest text-lg">Refine Collection</span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Close filters"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-beige-light"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}

      {/* Main Grid & Sidebar Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <aside className="hidden lg:block">
          <div className="bg-white p-6 rounded-2xl border border-beige-dark shadow-sm sticky top-28">
            {FilterPanel}
          </div>
        </aside>

        <div className="lg:col-span-3 space-y-8">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-[430px] bg-white rounded-2xl animate-pulse border border-beige-dark" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-beige-dark space-y-4">
              <h3 className="font-serif text-xl font-bold text-forest">No Products Found</h3>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                We couldn&apos;t find any items matching your selected filters. Try clearing filters or searching with different keywords.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="bg-forest text-cream px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider hover:bg-forest-dark transition"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <nav className="flex items-center justify-center gap-2 pt-4" aria-label="Product pagination">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => updateFilter('page', String(currentPage - 1))}
                    className="inline-flex items-center gap-1 rounded-xl border border-beige-dark bg-white px-3.5 py-2 text-xs font-bold text-forest disabled:opacity-40 hover:bg-beige-light transition"
                  >
                    <ChevronLeft className="w-4 h-4" /> Prev
                  </button>
                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => updateFilter('page', String(pageNum))}
                      className={`h-9 w-9 rounded-xl text-xs font-bold transition ${
                        pageNum === currentPage
                          ? 'bg-forest text-cream shadow-sm'
                          : 'border border-beige-dark bg-white text-forest hover:bg-beige-light'
                      }`}
                    >
                      {pageNum}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => updateFilter('page', String(currentPage + 1))}
                    className="inline-flex items-center gap-1 rounded-xl border border-beige-dark bg-white px-3.5 py-2 text-xs font-bold text-forest disabled:opacity-40 hover:bg-beige-light transition"
                  >
                    Next <ChevronRight className="w-4 h-4" />
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
