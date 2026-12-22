import { SITE } from '../config/site';
import { CartItem, CustomerAddress } from '../types';

const configuredApiUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '');
const API_BASE = configuredApiUrl ? `${configuredApiUrl}/api` : '/api';

export const ADMIN_TOKEN_KEY = 'jeevan_shaili_admin_token';
export const CUSTOMER_SESSION_KEY = 'jeevan_shaili_customer_session';

export const resolveImageUrl = (image?: string) => {
  if (!image) return SITE.fallbackImage;
  if (/^(https?:)?\/\//.test(image) || image.startsWith('data:')) return image;
  if (configuredApiUrl && image.startsWith('/uploads/')) return `${configuredApiUrl}${image}`;
  return image.startsWith('/') ? image : `/${image}`;
};

export const resolveProductImage = (slug: string, images?: string[], name?: string, primaryImage?: string) => {
  if (primaryImage && primaryImage.trim()) {
    return resolveImageUrl(primaryImage);
  }
  const firstValidImage = images?.find((img) => Boolean(img && img.trim()));
  if (firstValidImage) {
    return resolveImageUrl(firstValidImage);
  }
  const isJeevanShailiProduct =
    slug === 'jeevan-shaili-ayurvedic-dant-manjan'
    || name?.toLowerCase().includes('jeevan shaili');
  if (isJeevanShailiProduct) return SITE.productImage;
  return SITE.fallbackImage;
};

export const getAuthToken = () => localStorage.getItem(ADMIN_TOKEN_KEY);

export const getCustomerToken = (): string | null => {
  try {
    const raw = localStorage.getItem(CUSTOMER_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return typeof parsed?.token === 'string' ? parsed.token : null;
  } catch {
    return null;
  }
};

const getHeaders = (isMultipart = false, authMode: 'admin' | 'customer' | 'none' = 'admin'): Record<string, string> => {
  const headers: Record<string, string> = {};
  if (!isMultipart) headers['Content-Type'] = 'application/json';
  const token = authMode === 'customer'
    ? getCustomerToken()
    : authMode === 'admin'
      ? getAuthToken()
      : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
};

const readResponse = async (response: Response): Promise<any> => {
  const text = await response.text();
  let data: any = {};
  if (text.trim()) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('Invalid JSON response from server');
    }
  }
  if (!response.ok) {
    throw new Error(data.message || `API Error: ${response.status}`);
  }
  return data;
};

const get = async (path: string, authMode: 'admin' | 'customer' | 'none' = 'admin') =>
  readResponse(await fetch(`${API_BASE}${path}`, { headers: getHeaders(false, authMode) }));
const send = async (path: string, init: RequestInit) => readResponse(await fetch(`${API_BASE}${path}`, init));
const query = (params?: Record<string, string>) => params && Object.keys(params).length ? `?${new URLSearchParams(params).toString()}` : '';

const uploadFormDataWithProgress = <T>(
  endpoint: string,
  formData: FormData,
  onProgress?: (percent: number) => void
): Promise<T> => {
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}${endpoint}`);
    const token = getAuthToken();
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = xhr.responseText ? JSON.parse(xhr.responseText) : {};
        if (xhr.status >= 200 && xhr.status < 300 && parsed?.data) {
          resolve(parsed.data as T);
        } else {
          reject(new Error(parsed?.message || `Upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error('Invalid upload response from server.'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading image to Cloudinary.'));
    xhr.send(formData);
  });
};

export const api = {
  // Customer Auth & Account
  async registerCustomer(payload: { name: string; email: string; mobile: string; password: string }) {
    const data = await send('/auth/register', { method: 'POST', headers: getHeaders(false, 'none'), body: JSON.stringify(payload) });
    return data.data;
  },
  async customerLogin(credentials: { email: string; password: string }) {
    const data = await send('/auth/login', { method: 'POST', headers: getHeaders(false, 'none'), body: JSON.stringify(credentials) });
    return data.data;
  },
  async getCustomerMe() {
    const data = await get('/auth/me', 'customer');
    return data.data;
  },
  async updateCustomerProfile(payload: { name: string; mobile: string }) {
    const data = await send('/auth/profile', { method: 'PUT', headers: getHeaders(false, 'customer'), body: JSON.stringify(payload) });
    return data.data;
  },
  async changeCustomerPassword(payload: { currentPassword: string; newPassword: string }) {
    return send('/auth/change-password', { method: 'PUT', headers: getHeaders(false, 'customer'), body: JSON.stringify(payload) });
  },
  async forgotPassword(email: string) {
    return send('/auth/forgot-password', { method: 'POST', headers: getHeaders(false, 'none'), body: JSON.stringify({ email }) });
  },
  async resetPassword(payload: { token: string; newPassword: string }) {
    return send('/auth/reset-password', { method: 'POST', headers: getHeaders(false, 'none'), body: JSON.stringify(payload) });
  },
  async addAddress(address: Omit<CustomerAddress, '_id'>) {
    const data = await send('/auth/addresses', { method: 'POST', headers: getHeaders(false, 'customer'), body: JSON.stringify(address) });
    return data.data as CustomerAddress[];
  },
  async updateAddress(addressId: string, address: Partial<CustomerAddress>) {
    const data = await send(`/auth/addresses/${encodeURIComponent(addressId)}`, { method: 'PUT', headers: getHeaders(false, 'customer'), body: JSON.stringify(address) });
    return data.data as CustomerAddress[];
  },
  async deleteAddress(addressId: string) {
    const data = await send(`/auth/addresses/${encodeURIComponent(addressId)}`, { method: 'DELETE', headers: getHeaders(false, 'customer') });
    return data.data as CustomerAddress[];
  },
  async setDefaultAddress(addressId: string) {
    const data = await send(`/auth/addresses/${encodeURIComponent(addressId)}/default`, { method: 'PATCH', headers: getHeaders(false, 'customer') });
    return data.data as CustomerAddress[];
  },
  async getWishlist() {
    const data = await get('/auth/wishlist', 'customer');
    return data.data;
  },
  async addToWishlist(productId: string) {
    const data = await send(`/auth/wishlist/${encodeURIComponent(productId)}`, { method: 'POST', headers: getHeaders(false, 'customer') });
    return data.data;
  },
  async removeFromWishlist(productId: string) {
    const data = await send(`/auth/wishlist/${encodeURIComponent(productId)}`, { method: 'DELETE', headers: getHeaders(false, 'customer') });
    return data.data;
  },

  // Catalog & Storefront
  async getProducts(params?: Record<string, string>) {
    const data = await get(`/products${query(params)}`, 'none');
    return data.data;
  },
  async getProductBySlug(slug: string) {
    const data = await get(`/products/${encodeURIComponent(slug)}`, 'none');
    return data.data;
  },
  async getCategories() {
    const data = await get('/categories', 'none');
    return data.data;
  },
  async getStoreSettings() {
    const data = await get('/store/settings', 'none');
    return data.data as { shippingCharge: number; freeShippingMinimum: number; codEnabled: boolean; razorpayEnabled: boolean };
  },
  async getStoreOffers() {
    const data = await get('/store/offers', 'none');
    return data.data;
  },

  // Cart & Orders
  async getCart(cartId: string) {
    const data = await get(`/cart/${encodeURIComponent(cartId)}`, 'none');
    return data.data as {
      exists: boolean;
      items: CartItem[];
      couponCode: string | null;
      warning?: string | null;
    };
  },
  async saveCart(cartId: string, items: Array<{ productId: string; quantity: number }>, couponCode: string | null) {
    const data = await send(`/cart/${encodeURIComponent(cartId)}`, {
      method: 'PUT',
      headers: getHeaders(false, 'none'),
      body: JSON.stringify({ items, couponCode })
    });
    return data.data as { items: CartItem[]; couponCode: string | null };
  },
  async createOrder(orderPayload: unknown) {
    return send('/orders', { method: 'POST', headers: getHeaders(false, 'customer'), body: JSON.stringify(orderPayload) });
  },
  async getMyOrders() {
    const data = await get('/orders/my-orders', 'customer');
    return data.data;
  },
  async trackOrder(orderId: string, mobile: string) {
    const data = await send('/orders/track', { method: 'POST', headers: getHeaders(false, 'none'), body: JSON.stringify({ orderId, mobile }) });
    return data.data;
  },
  async getOrder(orderId: string, mobile: string) {
    const data = await get(`/orders/${encodeURIComponent(orderId)}?mobile=${encodeURIComponent(mobile)}`, 'none');
    return data.data;
  },
  async cancelCustomerOrder(orderId: string, payload: { mobile?: string; reason?: string }) {
    return send(`/orders/${encodeURIComponent(orderId)}/cancel`, { method: 'POST', headers: getHeaders(false, 'customer'), body: JSON.stringify(payload) });
  },
  async requestOrderReturn(orderId: string, payload: { mobile?: string; reason?: string }) {
    return send(`/orders/${encodeURIComponent(orderId)}/return`, { method: 'POST', headers: getHeaders(false, 'customer'), body: JSON.stringify(payload) });
  },
  async verifyPayment(payload: unknown) {
    return send('/payments/verify', { method: 'POST', headers: getHeaders(false, 'none'), body: JSON.stringify(payload) });
  },
  async validateCoupon(code: string, orderValue: number) {
    return send('/coupons/validate', { method: 'POST', headers: getHeaders(false, 'none'), body: JSON.stringify({ code, orderValue }) });
  },

  // Blogs, Reviews, Contact, Newsletter
  async getBlogs(params?: Record<string, string>) {
    const data = await get(`/blogs${query(params)}`, 'none');
    return data.data;
  },
  async getBlogBySlug(slug: string) {
    const data = await get(`/blogs/${encodeURIComponent(slug)}`, 'none');
    return data.data;
  },
  async sendContactMessage(payload: unknown) {
    return send('/contact', { method: 'POST', headers: getHeaders(false, 'none'), body: JSON.stringify(payload) });
  },
  async subscribeNewsletter(email: string) {
    return send('/subscribers', { method: 'POST', headers: getHeaders(false, 'none'), body: JSON.stringify({ email }) });
  },
  async getProductReviews(productId: string) {
    const data = await get(`/reviews/${encodeURIComponent(productId)}`, 'none');
    return data.data;
  },
  async getFeaturedReviews() {
    const data = await get('/reviews/featured/list', 'none');
    return data.data;
  },
  async submitReview(payload: unknown) {
    return send('/reviews', { method: 'POST', headers: getHeaders(false, 'none'), body: JSON.stringify(payload) });
  },

  // Admin Auth & CMS
  async adminLogin(credentials: { email: string; password: string }) {
    const data = await send('/auth/admin/login', { method: 'POST', headers: getHeaders(false, 'none'), body: JSON.stringify(credentials) });
    return data.data;
  },
  async getAdminMe() {
    const data = await get('/auth/admin/me', 'admin');
    return data.data;
  },
  async getAdminStats() {
    const data = await get('/admin/orders/stats', 'admin');
    return data.data;
  },
  async getAdminOrders(params?: Record<string, string>) {
    const data = await get(`/admin/orders${query(params)}`, 'admin');
    return data.data;
  },
  async updateOrderStatus(orderId: string, updatePayload: unknown) {
    const data = await send(`/admin/orders/${encodeURIComponent(orderId)}/status`, { method: 'PUT', headers: getHeaders(false, 'admin'), body: JSON.stringify(updatePayload) });
    return data.data;
  },
  async refundOrder(orderId: string, reason?: string, confirmManualCodRefund = false) {
    return send(`/payments/refund/${encodeURIComponent(orderId)}`, {
      method: 'POST',
      headers: getHeaders(false, 'admin'),
      body: JSON.stringify({ reason, confirmManualCodRefund })
    });
  },
  async getAdminCustomers(params?: Record<string, string>) {
    const data = await get(`/admin/customers${query(params)}`, 'admin');
    return data.data;
  },
  async getAdminCustomerOrders(mobile: string) {
    const data = await get(`/admin/customers/${encodeURIComponent(mobile)}/orders`, 'admin');
    return data.data;
  },
  async getAdminCategories() {
    const data = await get('/categories/admin/all', 'admin');
    return data.data;
  },
  async createCategory(formData: FormData) {
    const data = await send('/categories', { method: 'POST', headers: getHeaders(true, 'admin'), body: formData });
    return data.data;
  },
  async updateCategory(id: string, formData: FormData) {
    const data = await send(`/categories/${encodeURIComponent(id)}`, { method: 'PUT', headers: getHeaders(true, 'admin'), body: formData });
    return data.data;
  },
  async deleteCategory(id: string) {
    return send(`/categories/${encodeURIComponent(id)}`, { method: 'DELETE', headers: getHeaders(false, 'admin') });
  },
  async getAdminProducts(params?: Record<string, string>) {
    const data = await get(`/admin/products${query(params)}`, 'admin');
    return data.data;
  },
  async toggleProductStatus(id: string) {
    return send(`/admin/products/${encodeURIComponent(id)}/toggle-status`, { method: 'PATCH', headers: getHeaders(false, 'admin') });
  },
  async uploadProductImages(files: File[], onProgress?: (percent: number) => void) {
    const formData = new FormData();
    for (const file of files) {
      formData.append('images', file);
    }
    return uploadFormDataWithProgress<{
      url: string;
      publicId: string;
      images: { url: string; publicId: string }[];
    }>('/products/upload', formData, onProgress);
  },
  async getLeadershipProfiles() {
    const data = await get('/leadership', 'none');
    return data.data;
  },
  async getAdminLeadershipProfiles() {
    const data = await get('/leadership/admin/all', 'admin');
    return data.data;
  },
  async uploadLeadershipImage(file: File, onProgress?: (percent: number) => void) {
    const formData = new FormData();
    formData.append('image', file);
    return uploadFormDataWithProgress<{ url: string; publicId: string }>('/leadership/upload', formData, onProgress);
  },
  async deleteUploadedLeadershipImage(publicId: string) {
    return send('/leadership/upload', {
      method: 'DELETE',
      headers: getHeaders(false, 'admin'),
      body: JSON.stringify({ publicId })
    });
  },
  async createLeadershipProfile(payload: unknown) {
    const data = await send('/leadership', { method: 'POST', headers: getHeaders(false, 'admin'), body: JSON.stringify(payload) });
    return data.data;
  },
  async updateLeadershipProfile(id: string, payload: unknown) {
    const data = await send(`/leadership/${encodeURIComponent(id)}`, { method: 'PUT', headers: getHeaders(false, 'admin'), body: JSON.stringify(payload) });
    return data.data;
  },
  async deleteLeadershipProfile(id: string) {
    return send(`/leadership/${encodeURIComponent(id)}`, { method: 'DELETE', headers: getHeaders(false, 'admin') });
  },
  async deleteUploadedProductImage(publicId: string) {
    return send('/products/upload', {
      method: 'DELETE',
      headers: getHeaders(false, 'admin'),
      body: JSON.stringify({ publicId })
    });
  },
  async createProduct(formData: FormData) {
    const data = await send('/products', { method: 'POST', headers: getHeaders(true, 'admin'), body: formData });
    return data.data;
  },
  async updateProduct(id: string, formData: FormData) {
    const data = await send(`/products/${encodeURIComponent(id)}`, { method: 'PUT', headers: getHeaders(true, 'admin'), body: formData });
    return data.data;
  },
  async deleteProduct(id: string) {
    return send(`/products/${encodeURIComponent(id)}`, { method: 'DELETE', headers: getHeaders(false, 'admin') });
  },
  async getAdminCoupons() {
    const data = await get('/admin/coupons', 'admin');
    return data.data;
  },
  async createCoupon(payload: unknown) {
    const data = await send('/admin/coupons', { method: 'POST', headers: getHeaders(false, 'admin'), body: JSON.stringify(payload) });
    return data.data;
  },
  async updateCoupon(id: string, payload: unknown) {
    const data = await send(`/admin/coupons/${encodeURIComponent(id)}`, { method: 'PUT', headers: getHeaders(false, 'admin'), body: JSON.stringify(payload) });
    return data.data;
  },
  async deleteCoupon(id: string) {
    return send(`/admin/coupons/${encodeURIComponent(id)}`, { method: 'DELETE', headers: getHeaders(false, 'admin') });
  },
  async getAdminBlogs() {
    const data = await get('/admin/blogs', 'admin');
    return data.data;
  },
  async createBlog(formData: FormData) {
    const data = await send('/blogs', { method: 'POST', headers: getHeaders(true, 'admin'), body: formData });
    return data.data;
  },
  async updateBlog(id: string, formData: FormData) {
    const data = await send(`/blogs/${encodeURIComponent(id)}`, { method: 'PUT', headers: getHeaders(true, 'admin'), body: formData });
    return data.data;
  },
  async deleteBlog(id: string) {
    return send(`/blogs/${encodeURIComponent(id)}`, { method: 'DELETE', headers: getHeaders(false, 'admin') });
  },
  async toggleBlogPublish(id: string) {
    return send(`/admin/blogs/${encodeURIComponent(id)}/toggle-publish`, { method: 'PATCH', headers: getHeaders(false, 'admin') });
  },
  async getAdminReviews(params?: Record<string, string>) {
    const data = await get(`/admin/reviews${query(params)}`, 'admin');
    return data.data;
  },
  async approveReview(id: string) {
    return send(`/reviews/${encodeURIComponent(id)}/approve`, { method: 'PATCH', headers: getHeaders(false, 'admin') });
  },
  async deleteReview(id: string) {
    return send(`/reviews/${encodeURIComponent(id)}`, { method: 'DELETE', headers: getHeaders(false, 'admin') });
  },
  async getAdminSettings() {
    const data = await get('/admin/settings', 'admin');
    return data.data;
  },
  async getAdminIntegrationStatus() {
    const data = await get('/admin/settings/integrations', 'admin');
    return data.data as {
      razorpayConfigured: boolean;
      razorpayWebhookConfigured: boolean;
      cloudinaryConfigured: boolean;
      emailResetConfigured: boolean;
    };
  },
  async saveAdminSettings(settings: Record<string, unknown>) {
    return send('/admin/settings/bulk', { method: 'POST', headers: getHeaders(false, 'admin'), body: JSON.stringify(settings) });
  }
};
