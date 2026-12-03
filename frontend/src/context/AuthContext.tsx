import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AdminUser, CustomerUser, Product } from '../types';
import { ADMIN_TOKEN_KEY, CUSTOMER_SESSION_KEY, api } from '../services/api';

const GUEST_WISHLIST_KEY = 'jeevan_shaili_guest_wishlist';

interface AuthContextType {
  // Admin Auth
  admin: AdminUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, adminUser: AdminUser) => void;
  logout: () => void;

  // Customer Auth & Wishlist
  customer: CustomerUser | null;
  isCustomerAuthenticated: boolean;
  customerLoading: boolean;
  wishlistIds: string[];
  wishlistProducts: Product[];
  customerLogin: (token: string, user: CustomerUser) => Promise<void>;
  customerLogout: () => void;
  refreshCustomer: () => Promise<void>;
  toggleWishlist: (product: Product) => Promise<{ added: boolean }>;
  isInWishlist: (productId: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const readGuestWishlist = (): Product[] => {
  try {
    const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
    return raw ? (JSON.parse(raw) as Product[]) : [];
  } catch {
    return [];
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [customer, setCustomer] = useState<CustomerUser | null>(null);
  const [customerLoading, setCustomerLoading] = useState(true);
  const [wishlistProducts, setWishlistProducts] = useState<Product[]>(readGuestWishlist);

  const syncWishlistFromUser = useCallback((user: CustomerUser | null) => {
    if (!user) {
      setWishlistProducts(readGuestWishlist());
      return;
    }
    const items = Array.isArray(user.wishlist)
      ? user.wishlist.filter((w): w is Product => typeof w === 'object' && w !== null && '_id' in w)
      : [];
    setWishlistProducts(items);
  }, []);

  const refreshCustomer = useCallback(async () => {
    try {
      const rawSession = localStorage.getItem(CUSTOMER_SESSION_KEY);
      if (!rawSession) {
        setCustomer(null);
        setWishlistProducts(readGuestWishlist());
        return;
      }
      const userData = await api.getCustomerMe();
      setCustomer(userData);
      syncWishlistFromUser(userData);
      const parsed = JSON.parse(rawSession);
      localStorage.setItem(CUSTOMER_SESSION_KEY, JSON.stringify({ token: parsed.token, user: userData }));
    } catch {
      localStorage.removeItem(CUSTOMER_SESSION_KEY);
      setCustomer(null);
      setWishlistProducts(readGuestWishlist());
    }
  }, [syncWishlistFromUser]);

  useEffect(() => {
    const token = localStorage.getItem(ADMIN_TOKEN_KEY);
    if (token) {
      api.getAdminMe()
        .then((data) => setAdmin(data))
        .catch(() => {
          localStorage.removeItem(ADMIN_TOKEN_KEY);
          setAdmin(null);
        })
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }

    const customerSession = localStorage.getItem(CUSTOMER_SESSION_KEY);
    if (customerSession) {
      refreshCustomer().finally(() => setCustomerLoading(false));
    } else {
      setCustomerLoading(false);
    }
  }, [refreshCustomer]);

  const login = (token: string, adminUser: AdminUser) => {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
    setAdmin(adminUser);
  };

  const logout = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdmin(null);
  };

  const customerLogin = async (token: string, user: CustomerUser) => {
    localStorage.setItem(CUSTOMER_SESSION_KEY, JSON.stringify({ token, user }));
    // Merge guest wishlist items into customer's server wishlist
    const guestItems = readGuestWishlist();
    if (guestItems.length > 0) {
      for (const p of guestItems) {
        try {
          await api.addToWishlist(p._id);
        } catch {
          // ignore unavailable items
        }
      }
      localStorage.removeItem(GUEST_WISHLIST_KEY);
    }
    await refreshCustomer();
  };

  const customerLogout = () => {
    localStorage.removeItem(CUSTOMER_SESSION_KEY);
    setCustomer(null);
    setWishlistProducts(readGuestWishlist());
  };

  const isInWishlist = useCallback(
    (productId: string) => wishlistProducts.some((p) => p._id === productId),
    [wishlistProducts]
  );

  const toggleWishlist = async (product: Product): Promise<{ added: boolean }> => {
    const exists = isInWishlist(product._id);
    if (customer) {
      const updatedList = exists
        ? await api.removeFromWishlist(product._id)
        : await api.addToWishlist(product._id);
      setWishlistProducts(updatedList || []);
      return { added: !exists };
    }

    const next = exists
      ? wishlistProducts.filter((p) => p._id !== product._id)
      : [product, ...wishlistProducts];
    setWishlistProducts(next);
    localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
    return { added: !exists };
  };

  const wishlistIds = wishlistProducts.map((p) => p._id);

  return (
    <AuthContext.Provider
      value={{
        admin,
        isAuthenticated: !!admin,
        isLoading,
        login,
        logout,
        customer,
        isCustomerAuthenticated: !!customer,
        customerLoading,
        wishlistIds,
        wishlistProducts,
        customerLogin,
        customerLogout,
        refreshCustomer,
        toggleWishlist,
        isInWishlist
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
