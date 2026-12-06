import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { CartItem, Product, Coupon } from '../types';
import { api, resolveProductImage } from '../services/api';

interface CartContextType {
  cartId: string | null;
  items: CartItem[];
  cartReady: boolean;
  cartSaving: boolean;
  cartSyncError: string | null;
  cartWarning: string | null;
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
  shippingCharge: number;
  freeShippingThreshold: number;
  shippingSettingsReady: boolean;
  shippingSettingsError: string | null;
  codEnabled: boolean;
  razorpayEnabled: boolean;
  appliedCoupon: Coupon | null;
  couponDiscount: number;
  total: number;
  applyCoupon: (code: string) => Promise<{ success: boolean; message: string }>;
  removeCoupon: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'jeevan_shaili_guest_cart';
const COUPON_STORAGE_KEY = 'jeevan_shaili_applied_coupon';
const CART_ID_STORAGE_KEY = 'jeevan_shaili_cart_id';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [cartId, setCartId] = useState<string | null>(null);
  const [cartReady, setCartReady] = useState(false);
  const [cartCanSync, setCartCanSync] = useState(false);
  const [cartSaving, setCartSaving] = useState(false);
  const [cartSyncError, setCartSyncError] = useState<string | null>(null);
  const [cartWarning, setCartWarning] = useState<string | null>(null);
  const cartWriteQueue = useRef<Promise<unknown>>(Promise.resolve());
  const cartWriteVersion = useRef(0);
  const [couponDiscount, setCouponDiscount] = useState<number>(0);
  const [storeSettings, setStoreSettings] = useState<{
    shippingCharge: number;
    freeShippingMinimum: number;
    codEnabled: boolean;
    razorpayEnabled: boolean;
  } | null>(null);
  const [shippingSettingsError, setShippingSettingsError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadCart = async () => {
      try {
        let savedCartId = localStorage.getItem(CART_ID_STORAGE_KEY);
        if (!savedCartId) {
          savedCartId = crypto.randomUUID();
          localStorage.setItem(CART_ID_STORAGE_KEY, savedCartId);
        }
        setCartId(savedCartId);

        const savedCart = await api.getCart(savedCartId);
        let cartItems = savedCart.items;
        let couponCode = savedCart.couponCode;
        let legacyCartWarning: string | null = null;

        if (!savedCart.exists) {
          const legacyCart = localStorage.getItem(CART_STORAGE_KEY);
          let legacyItems: Array<{ productId: string; quantity: number }> = [];
          if (legacyCart) {
            try {
              const parsedLegacyCart: unknown = JSON.parse(legacyCart);
              if (Array.isArray(parsedLegacyCart)) {
                legacyItems = parsedLegacyCart
                  .filter((item): item is CartItem =>
                    Boolean(item?.productId) && Number.isInteger(Number(item.quantity)) && Number(item.quantity) > 0
                  )
                  .map((item) => ({ productId: item.productId, quantity: Number(item.quantity) }));
              }
            } catch {
              legacyCartWarning = 'Your previous browser cart could not be migrated.';
            }
          }
          const legacyCoupon = localStorage.getItem(COUPON_STORAGE_KEY);
          if (legacyCoupon) {
            try {
              couponCode = JSON.parse(legacyCoupon)?.code || null;
            } catch {
              couponCode = null;
            }
          }
          if (legacyItems.length > 0 || couponCode) {
            const migratedCart = await api.saveCart(savedCartId, legacyItems, couponCode);
            cartItems = migratedCart.items;
            couponCode = migratedCart.couponCode;
          }
        }

        let restoredCoupon: Coupon | null = null;
        let couponWarning: string | null = null;
        if (couponCode) {
          const subtotal = cartItems.reduce((sum, item) => sum + (item.salePrice || item.price) * item.quantity, 0);
          try {
            const result = await api.validateCoupon(couponCode, subtotal);
            restoredCoupon = result.data?.coupon || null;
            if (!restoredCoupon) couponWarning = 'Your saved coupon could not be restored. Please apply it again.';
          } catch {
            couponWarning = 'Your saved coupon is no longer valid. Please apply another coupon.';
          }
        }

        localStorage.removeItem(CART_STORAGE_KEY);
        localStorage.removeItem(COUPON_STORAGE_KEY);
        if (active) {
          setItems(cartItems);
          setAppliedCoupon(restoredCoupon);
          setCartWarning([legacyCartWarning, couponWarning, savedCart.warning].filter(Boolean).join(' ') || null);
          setCartCanSync(true);
          setCartReady(true);
        }
      } catch (error: unknown) {
        if (active) {
          setCartSyncError(error instanceof Error ? error.message : 'Unable to load your cart from the database.');
          setCartReady(true);
        }
      }
    };

    void loadCart();
    api.getStoreSettings()
      .then((settings) => { if (active) setStoreSettings(settings); })
      .catch((error: unknown) => {
        if (active) setShippingSettingsError(error instanceof Error ? error.message : 'Store shipping settings are unavailable.');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!cartCanSync || !cartId) return;

    const version = ++cartWriteVersion.current;
    setCartSaving(true);
    setCartSyncError(null);
    const cartItems = items.map(({ productId, quantity }) => ({ productId, quantity }));
    const couponCode = appliedCoupon?.code || null;
    cartWriteQueue.current = cartWriteQueue.current
      .catch(() => undefined)
      .then(() => api.saveCart(cartId, cartItems, couponCode));
    cartWriteQueue.current
      .then(() => {
        if (version === cartWriteVersion.current) setCartSaving(false);
      })
      .catch((error: unknown) => {
        if (version === cartWriteVersion.current) {
          setCartSaving(false);
          setCartSyncError(error instanceof Error ? error.message : 'Unable to save your cart to the database.');
        }
      });
  }, [items, appliedCoupon, cartCanSync, cartId]);

  const addToCart = (product: Product, quantity = 1) => {
    if (product.stock <= 0) return;
    setItems((prevItems) => {
      const existing = prevItems.find((item) => item.productId === product._id);
      if (existing) {
        return prevItems.map((item) =>
          item.productId === product._id
            ? { ...item, quantity: Math.min(item.quantity + quantity, product.stock || 99) }
            : item
        );
      } else {
        const itemPrice = (product.salePrice && product.salePrice > 0) ? product.salePrice : product.price;
        return [
          ...prevItems,
          {
            productId: product._id,
            name: product.name,
            slug: product.slug,
            price: product.price,
            salePrice: product.salePrice,
            image: resolveProductImage(product.slug, product.images, product.name, product.image),
            volume: product.volume || '100 g',
            quantity: Math.min(quantity, product.stock || 99),
            maxStock: product.stock || 99
          }
        ];
      }
    });
  };

  const removeFromCart = (productId: string) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.productId === productId
          ? { ...item, quantity: Math.min(quantity, item.maxStock) }
          : item
      )
    );
  };

  const clearCart = () => {
    setItems([]);
    setAppliedCoupon(null);
    setCouponDiscount(0);
  };

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  const subtotal = items.reduce((sum, item) => {
    const price = item.salePrice || item.price;
    return sum + price * item.quantity;
  }, 0);

  const freeShippingThreshold = storeSettings?.freeShippingMinimum ?? 0;
  const shippingSettingsReady = storeSettings !== null;
  const shippingCharge = storeSettings
    ? subtotal >= freeShippingThreshold ? 0 : storeSettings.shippingCharge
    : 0;
  const codEnabled = storeSettings?.codEnabled ?? false;
  const razorpayEnabled = storeSettings?.razorpayEnabled ?? false;

  // Recalculate coupon discount whenever subtotal changes
  useEffect(() => {
    if (!appliedCoupon || subtotal === 0) {
      setCouponDiscount(0);
      return;
    }

    if (appliedCoupon.minOrderValue && subtotal < appliedCoupon.minOrderValue) {
      setCouponDiscount(0);
      return;
    }

    let discount = 0;
    if (appliedCoupon.type === 'percentage') {
      discount = Math.round((subtotal * appliedCoupon.value) / 100);
      if (appliedCoupon.maxDiscount && discount > appliedCoupon.maxDiscount) {
        discount = appliedCoupon.maxDiscount;
      }
    } else {
      discount = Math.min(appliedCoupon.value, subtotal);
    }
    setCouponDiscount(discount);
  }, [appliedCoupon, subtotal]);

  const applyCoupon = async (code: string): Promise<{ success: boolean; message: string }> => {
    try {
      const res = await api.validateCoupon(code, subtotal);
      if (res.success && res.data) {
        setAppliedCoupon(res.data.coupon);
        setCouponDiscount(res.data.discount);
        return { success: true, message: res.message || 'Coupon applied successfully!' };
      }
      return { success: false, message: 'Invalid coupon' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Failed to apply coupon' };
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponDiscount(0);
  };

  const total = Math.max(0, subtotal - couponDiscount + shippingCharge);

  return (
    <CartContext.Provider
      value={{
        cartId,
        items,
        cartReady,
        cartSaving,
        cartSyncError,
        cartWarning,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        subtotal,
        shippingCharge,
        freeShippingThreshold,
        shippingSettingsReady,
        shippingSettingsError,
        codEnabled,
        razorpayEnabled,
        appliedCoupon,
        couponDiscount,
        total,
        applyCoupon,
        removeCoupon
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
