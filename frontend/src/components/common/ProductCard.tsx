import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Zap, Check, Eye, Heart, RotateCw, X, ShieldCheck, Leaf } from 'lucide-react';
import { Product } from '../../types';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { SafeImage } from './SafeImage';
import { RatingStars } from './RatingStars';
import { resolveImageUrl, resolveProductImage } from '../../services/api';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useAuth();
  const navigate = useNavigate();

  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [quickViewImageIdx, setQuickViewImageIdx] = useState(0);

  const wishlisted = isInWishlist(product._id);

  const hasDiscount = Boolean(product.salePrice && product.salePrice > 0 && product.salePrice < product.price);
  const displayPrice = hasDiscount ? product.salePrice! : product.price;
  const originalPrice = product.price;
  const discountPercent = hasDiscount
    ? Math.round(((originalPrice - displayPrice) / originalPrice) * 100)
    : 0;

  const isPriceConfigured = product.price > 0;
  const isOutOfStock = product.stock <= 0 || !isPriceConfigured;
  const isJeevanShailiManjan =
    product.slug === 'jeevan-shaili-ayurvedic-dant-manjan'
    || product.name.toLowerCase().includes('jeevan shaili');
  const productImage = resolveProductImage(product.slug, product.images, product.name, product.image);
  const galleryImages = product.images?.length > 0 ? product.images : [productImage];
  const categoryName = typeof product.category === 'object'
    ? product.category.name
    : 'Ayurvedic Oral Care';

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    addToCart(product, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const handleBuyNow = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    addToCart(product, quantity);
    navigate('/checkout');
  };

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await toggleWishlist(product);
    } catch {
      // handled gracefully
    }
  };

  return (
    <>
      <article className="group bg-white rounded-2xl overflow-hidden border border-[#E5DFD0] hover:border-[#829B78] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-luxury flex flex-col h-full relative">
        {/* Dedicated Non-Overlapping Top Badge & Action Row */}
        <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-1 bg-white">
          <div className="flex items-center gap-1.5 flex-wrap">
            {hasDiscount && (
              <span className="bg-[#C5A45B] text-[#103A29] font-bold text-[10px] tracking-wide uppercase px-2.5 py-1 rounded-full">
                {discountPercent}% OFF
              </span>
            )}
            {product.isBestSeller && (
              <span className="bg-[#174D35] text-white font-semibold text-[10px] px-2.5 py-1 rounded-full uppercase tracking-wider">
                Best Seller
              </span>
            )}
            {product.isFeatured && !product.isBestSeller && (
              <span className="bg-[#EEF2EC] text-[#174D35] border border-[#829B78]/40 font-semibold text-[10px] px-2.5 py-1 rounded-full uppercase tracking-wider">
                Featured
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="bg-[#FAF8F0] text-[#174D35] font-semibold text-[10px] px-2 py-1 rounded-lg border border-[#E5DFD0]">
              {product.volume || '100 g'}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setFlipped((prev) => !prev);
              }}
              aria-label={flipped ? 'Show product image' : 'Show herbal formulation summary'}
              title="Toggle formulation details"
              className={`p-1.5 rounded-lg border transition ${
                flipped
                  ? 'bg-[#174D35] text-[#C5A45B] border-[#174D35]'
                  : 'bg-[#FAF8F0] text-[#4E5F54] border-[#E5DFD0] hover:text-[#174D35] hover:border-[#829B78]'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5 stroke-[1.75]" />
            </button>
            <button
              type="button"
              onClick={handleWishlist}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              title={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              className={`p-1.5 rounded-lg border transition ${
                wishlisted
                  ? 'bg-red-50 text-red-600 border-red-200'
                  : 'bg-[#FAF8F0] text-[#4E5F54] border-[#E5DFD0] hover:text-red-500 hover:border-red-200'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 stroke-[1.75] ${wishlisted ? 'fill-red-500 text-red-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* Seamless White Product Image Well (No Box Edges, No Overlapping Badges) */}
        <div className="relative aspect-[4/3] sm:aspect-square overflow-hidden bg-white border-b border-[#E5DFD0]/70">
          {!flipped ? (
            <Link to={`/product/${product.slug}`} className="block w-full h-full p-4">
              <SafeImage
                src={productImage}
                alt={product.name}
                className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
            </Link>
          ) : (
            <div className="w-full h-full p-5 bg-[#103A29] text-[#FAF8F0] flex flex-col justify-between animate-fadeIn">
              <div className="space-y-2.5 overflow-y-auto pr-1">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#C5A45B]">
                  <Leaf className="w-3.5 h-3.5" /> Botanical Highlights
                </div>
                {product.ingredients && product.ingredients.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-white/90">
                    {product.ingredients.slice(0, 4).map((ing, idx) => (
                      <li key={idx} className="leading-snug border-b border-white/10 pb-1 last:border-b-0">
                        <span className="font-semibold text-white">{ing.name}</span>
                        {ing.description && <span className="block text-[10px] text-white/70">{ing.description}</span>}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-white/85 leading-relaxed">
                    Crafted with 35+ traditional Ayurvedic herbs including Babool, Neem, Mulethi, Triphala &amp; Clove in Banda, UP.
                  </p>
                )}
              </div>
              <div className="pt-2 border-t border-white/15 flex items-center justify-between text-[10px] text-[#C5A45B]">
                <span>SKU: {product.sku || 'JS-AYU'}</span>
                <Link to={`/product/${product.slug}`} className="underline font-semibold hover:text-white">
                  Full Details →
                </Link>
              </div>
            </div>
          )}

          {!flipped && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setQuickViewImageIdx(0);
                setQuickViewOpen(true);
              }}
              className="absolute bottom-3 left-1/2 -translate-x-1/2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all bg-white/95 hover:bg-[#174D35] hover:text-white text-[#174D35] text-[11px] font-semibold px-3.5 py-1.5 rounded-full border border-[#E5DFD0] flex items-center gap-1.5 whitespace-nowrap shadow-sm"
            >
              <Eye className="w-3.5 h-3.5 stroke-[1.75]" /> Quick View
            </button>
          )}
        </div>

        {/* Product Content Details */}
        <div className="p-5 flex-1 flex flex-col justify-between bg-white">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5D7554]">
              {categoryName}
            </p>

            <Link to={`/product/${product.slug}`}>
              <h3 className="mt-1.5 font-serif font-semibold text-[17px] text-[#174D35] group-hover:text-[#6B4E3D] transition-colors line-clamp-2 leading-snug min-h-[46px]">
                {product.name}
              </h3>
            </Link>

            <div className="mt-2 flex items-center gap-2">
              <RatingStars
                rating={product.totalReviews > 0 ? product.averageRating : 0}
                totalReviews={product.totalReviews || 0}
                size="sm"
              />
              {product.totalReviews === 0 && (
                <span className="text-[11px] text-[#4E5F54]">No reviews yet</span>
              )}
            </div>

            {isJeevanShailiManjan && (
              <p className="mt-1.5 text-[11px] font-semibold text-[#6B4E3D]">35+ Traditional Ayurvedic Herbs</p>
            )}

            <p className="text-[#4E5F54] text-xs mt-1.5 line-clamp-2 leading-relaxed min-h-[38px]">
              {product.shortDescription}
            </p>
          </div>

          {/* Pricing, Availability & Prominent Add to Cart CTA */}
          <div className="mt-4 pt-3.5 border-t border-[#E5DFD0]">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 mb-3.5">
              <span className="text-2xl font-bold text-[#174D35]">
                {isPriceConfigured ? `₹${displayPrice}` : 'Price pending'}
              </span>
              {hasDiscount && (
                <span className="text-sm text-[#4E5F54]/70 line-through font-medium">
                  ₹{originalPrice}
                </span>
              )}
              <span className="ml-auto text-[11px] font-semibold text-right">
                {!isPriceConfigured ? (
                  <span className="text-amber-700">Price not set</span>
                ) : isOutOfStock ? (
                  <span className="text-red-600">Out of Stock</span>
                ) : product.stock <= 10 ? (
                  <span className="text-amber-700">Only {product.stock} left</span>
                ) : (
                  <span className="text-[#5D7554]">In Stock</span>
                )}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="flex items-center border border-[#E5DFD0] rounded-xl bg-[#FAF8F0] px-2.5 py-2 shrink-0">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-5 h-5 flex items-center justify-center text-[#4E5F54] hover:text-[#174D35] font-bold disabled:opacity-40"
                    disabled={quantity <= 1 || isOutOfStock}
                  >
                    -
                  </button>
                  <span className="w-6 text-center text-xs font-bold text-[#174D35]">{quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity(Math.min(product.stock || 99, quantity + 1))}
                    className="w-5 h-5 flex items-center justify-center text-[#4E5F54] hover:text-[#174D35] font-bold disabled:opacity-40"
                    disabled={quantity >= product.stock || isOutOfStock}
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={isOutOfStock}
                  className={`flex-1 py-3 px-4 rounded-xl font-semibold text-xs tracking-wider uppercase flex items-center justify-center gap-1.5 transition shadow-sm ${
                    added
                      ? 'bg-[#5D7554] text-white'
                      : isOutOfStock
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'bg-[#103D2A] hover:bg-[#174D35] text-white'
                  }`}
                >
                  {added ? (
                    <>
                      <Check className="w-4 h-4" /> Added
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4 text-[#C5A45B]" /> Add to Cart
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={handleBuyNow}
                disabled={isOutOfStock}
                className={`w-full py-2.5 px-3 rounded-xl font-semibold text-xs tracking-wider uppercase flex items-center justify-center gap-1.5 transition ${
                  isOutOfStock
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-[#FAF8F0] hover:bg-[#F2EDE0] text-[#174D35] border border-[#174D35]/30'
                }`}
              >
                <Zap className="w-3.5 h-3.5 text-[#C5A45B] fill-[#C5A45B]" /> Buy Now
              </button>
            </div>
          </div>
        </div>
      </article>

      {/* Product Quick-View Modal */}
      {quickViewOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#103A29]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={`Quick view: ${product.name}`}
          onClick={() => setQuickViewOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-[#E5DFD0] animate-fadeIn my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E5DFD0] bg-[#FAF8F0]">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#5D7554]">{categoryName}</span>
              <button
                type="button"
                onClick={() => setQuickViewOpen(false)}
                aria-label="Close quick view"
                className="p-1.5 rounded-full text-[#4E5F54] hover:bg-white hover:text-[#174D35] transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 sm:p-8">
              <div className="space-y-3">
                <div className="aspect-square rounded-2xl bg-white border border-[#E5DFD0] p-4 flex items-center justify-center relative">
                  {hasDiscount && (
                    <span className="absolute top-3 left-3 bg-[#C5A45B] text-[#103A29] text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                      {discountPercent}% OFF
                    </span>
                  )}
                  <SafeImage
                    src={resolveImageUrl(galleryImages[quickViewImageIdx])}
                    alt={product.name}
                    className="w-full h-full object-contain"
                  />
                </div>
                {galleryImages.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto">
                    {galleryImages.map((img, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setQuickViewImageIdx(i)}
                        className={`w-14 h-14 rounded-xl border-2 p-1 bg-white shrink-0 ${
                          quickViewImageIdx === i ? 'border-[#174D35]' : 'border-[#E5DFD0]'
                        }`}
                      >
                        <SafeImage src={resolveImageUrl(img)} alt="" className="w-full h-full object-contain" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#174D35] leading-snug">
                    {product.name}
                  </h2>

                  <div className="flex items-center gap-3">
                    <RatingStars
                      rating={product.totalReviews > 0 ? product.averageRating : 0}
                      totalReviews={product.totalReviews || 0}
                      size="sm"
                    />
                    <span className="text-xs text-[#4E5F54]">•</span>
                    <span className="text-xs font-semibold text-[#174D35]">{product.volume || '100 g'}</span>
                  </div>

                  <div className="flex items-baseline gap-2.5 bg-[#FAF8F0] p-3.5 rounded-xl border border-[#E5DFD0]">
                    <span className="text-2xl font-bold text-[#174D35]">
                      {isPriceConfigured ? `₹${displayPrice}` : 'Price pending'}
                    </span>
                    {hasDiscount && (
                      <>
                        <span className="text-sm text-[#4E5F54]/70 line-through">₹{originalPrice}</span>
                        <span className="text-xs font-semibold text-[#5D7554] ml-auto">Save ₹{originalPrice - displayPrice}</span>
                      </>
                    )}
                  </div>

                  <p className="text-xs text-[#4E5F54] leading-relaxed">{product.shortDescription}</p>

                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <ShieldCheck className="w-4 h-4 text-[#5D7554]" />
                    {isOutOfStock ? (
                      <span className="text-red-600">Currently Out of Stock</span>
                    ) : (
                      <span className="text-[#5D7554]">In Stock ({product.stock} available)</span>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-[#E5DFD0]">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center border border-[#E5DFD0] rounded-xl bg-[#FAF8F0] px-3 py-2">
                      <button
                        type="button"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        disabled={quantity <= 1 || isOutOfStock}
                        className="w-5 font-bold text-[#174D35]"
                      >
                        -
                      </button>
                      <span className="w-7 text-center text-xs font-semibold text-[#174D35]">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity(Math.min(product.stock || 99, quantity + 1))}
                        disabled={quantity >= product.stock || isOutOfStock}
                        className="w-5 font-bold text-[#174D35]"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      disabled={isOutOfStock}
                      className="flex-1 py-3 px-4 rounded-xl bg-[#103D2A] hover:bg-[#174D35] text-white font-semibold text-xs uppercase tracking-wider transition disabled:opacity-50"
                    >
                      {added ? 'Added to Cart!' : 'Add to Cart'}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleBuyNow}
                    disabled={isOutOfStock}
                    className="w-full py-3 px-4 rounded-xl bg-[#FAF8F0] hover:bg-[#F2EDE0] text-[#174D35] border border-[#174D35]/35 font-semibold text-xs uppercase tracking-wider transition disabled:opacity-50"
                  >
                    Buy Now (Instant Checkout)
                  </button>

                  <Link
                    to={`/product/${product.slug}`}
                    onClick={() => setQuickViewOpen(false)}
                    className="block text-center text-xs font-semibold text-[#5D7554] hover:text-[#174D35] pt-1"
                  >
                    View Full Product Details &amp; Reviews →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
