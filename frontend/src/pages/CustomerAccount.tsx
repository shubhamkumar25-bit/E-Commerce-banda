import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Heart,
  KeyRound,
  LockKeyhole,
  LogOut,
  Mail,
  MapPin,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  UserRound,
  XCircle
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { CustomerAddress, Order } from '../types';
import { ProductCard } from '../components/common/ProductCard';

type AccountTab = 'profile' | 'addresses' | 'orders' | 'wishlist' | 'security';
type AuthView = 'login' | 'register' | 'forgot' | 'reset';

const indianStates = [
  'Uttar Pradesh', 'Madhya Pradesh', 'Delhi', 'Maharashtra', 'Bihar',
  'Rajasthan', 'Gujarat', 'Haryana', 'Punjab', 'West Bengal',
  'Karnataka', 'Tamil Nadu', 'Telangana', 'Andhra Pradesh', 'Kerala',
  'Odisha', 'Jharkhand', 'Uttarakhand', 'Chhattisgarh', 'Assam'
];

export const CustomerAccount: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const resetTokenFromUrl = searchParams.get('resetToken') || '';
  const initialTab = (searchParams.get('tab') as AccountTab) || 'profile';

  const {
    customer,
    customerLoading,
    wishlistProducts,
    customerLogin,
    customerLogout,
    refreshCustomer
  } = useAuth();

  // Signed-out auth state
  const [authView, setAuthView] = useState<AuthView>(resetTokenFromUrl ? 'reset' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState(resetTokenFromUrl);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [submittingAuth, setSubmittingAuth] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AccountTab>(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Profile edit state
  const [profileName, setProfileName] = useState('');
  const [profileMobile, setProfileMobile] = useState('');
  const [profileMsg, setProfileMsg] = useState('');

  // Address form state
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [addressForm, setAddressForm] = useState<Omit<CustomerAddress, '_id'>>({
    label: 'Home',
    recipientName: '',
    mobile: '',
    house: '',
    street: '',
    landmark: '',
    city: '',
    state: 'Uttar Pradesh',
    pincode: '',
    isDefault: false
  });
  const [addressError, setAddressError] = useState('');

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const tabParam = searchParams.get('tab') as AccountTab | null;
    if (tabParam && ['profile', 'addresses', 'orders', 'wishlist', 'security'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  useEffect(() => {
    if (resetTokenFromUrl) {
      setAuthView('reset');
      setResetToken(resetTokenFromUrl);
    }
  }, [resetTokenFromUrl]);

  useEffect(() => {
    if (!customer) return;
    setProfileName(customer.name || '');
    setProfileMobile(customer.mobile || '');
  }, [customer]);

  const loadMyOrders = async () => {
    setOrdersLoading(true);
    try {
      const list = await api.getMyOrders();
      setOrders(list || []);
    } catch {
      // ignore
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (customer && activeTab === 'orders') {
      void loadMyOrders();
    }
  }, [customer, activeTab]);

  const switchTab = (tab: AccountTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const handleAuthSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setSubmittingAuth(true);
    try {
      if (authView === 'register') {
        const result = await api.registerCustomer({ name, email, mobile, password });
        await customerLogin(result.token, result.user);
        setPassword('');
      } else if (authView === 'login') {
        const result = await api.customerLogin({ email, password });
        await customerLogin(result.token, result.user);
        setPassword('');
      } else if (authView === 'forgot') {
        const res = await api.forgotPassword(email);
        setAuthSuccess(res.message || 'Reset instructions sent if your account exists.');
      } else if (authView === 'reset') {
        const res = await api.resetPassword({ token: resetToken, newPassword: password });
        setAuthSuccess(res.message || 'Password reset successfully. Please sign in.');
        setPassword('');
        setAuthView('login');
      }
    } catch (submissionError: any) {
      setAuthError(submissionError?.message || 'Unable to continue. Please try again.');
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    try {
      await api.updateCustomerProfile({ name: profileName, mobile: profileMobile });
      await refreshCustomer();
      setProfileMsg('Profile updated successfully.');
    } catch (err: any) {
      setProfileMsg(err.message || 'Failed to update profile.');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressError('');
    try {
      await api.addAddress(addressForm);
      await refreshCustomer();
      setAddressModalOpen(false);
      setAddressForm({
        label: 'Home',
        recipientName: customer?.name || '',
        mobile: customer?.mobile || '',
        house: '',
        street: '',
        landmark: '',
        city: '',
        state: 'Uttar Pradesh',
        pincode: '',
        isDefault: false
      });
    } catch (err: any) {
      setAddressError(err.message || 'Unable to save address.');
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    if (!window.confirm('Remove this saved address?')) return;
    await api.deleteAddress(addressId);
    await refreshCustomer();
  };

  const handleSetDefaultAddress = async (addressId: string) => {
    await api.setDefaultAddress(addressId);
    await refreshCustomer();
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);
    try {
      const res = await api.changeCustomerPassword({ currentPassword, newPassword });
      setPasswordMsg({ ok: true, text: res.message || 'Password changed successfully.' });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      setPasswordMsg({ ok: false, text: err.message || 'Failed to update password.' });
    }
  };

  const handleCancelOrder = async (ord: Order) => {
    if (!window.confirm(`Cancel order ${ord.orderId}? Inventory will be restored automatically.`)) return;
    try {
      await api.cancelCustomerOrder(ord.orderId, { reason: 'Cancelled by customer from account dashboard' });
      await loadMyOrders();
    } catch (err: any) {
      alert(err.message || 'Unable to cancel order.');
    }
  };

  if (customerLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-forest text-sm">
        Loading your account…
      </div>
    );
  }

  // Signed-Out View (Login / Register / Forgot / Reset Password)
  if (!customer) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12 sm:px-6 sm:py-16">
        <section className="rounded-3xl border border-beige-dark bg-white p-6 shadow-sm sm:p-9">
          <div className="mb-7 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-forest/10 text-forest">
              <UserRound className="h-6 w-6" />
            </span>
            <h1 className="mt-4 font-serif text-3xl font-bold text-forest">Jeevan Shaili Account</h1>
            <p className="mt-2 text-sm text-slate-600">
              Manage your profile, saved delivery addresses, orders, and wishlist.
            </p>
          </div>

          <div className="mb-6 grid grid-cols-2 rounded-full bg-beige-light p-1">
            <button
              type="button"
              onClick={() => { setAuthView('login'); setAuthError(''); setAuthSuccess(''); }}
              className={`rounded-full px-4 py-2.5 text-sm font-bold ${authView === 'login' ? 'bg-white text-forest shadow-sm' : 'text-slate-500'}`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => { setAuthView('register'); setAuthError(''); setAuthSuccess(''); }}
              className={`rounded-full px-4 py-2.5 text-sm font-bold ${authView === 'register' ? 'bg-white text-forest shadow-sm' : 'text-slate-500'}`}
            >
              Create account
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authView === 'register' && (
              <>
                <label className="block text-xs font-bold text-forest">
                  Full name
                  <input
                    required
                    minLength={2}
                    maxLength={80}
                    autoComplete="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-beige-dark px-3.5 py-3 text-sm font-normal text-slate-800 outline-none focus:border-forest"
                  />
                </label>
                <label className="block text-xs font-bold text-forest">
                  Mobile number (10 digits)
                  <input
                    required
                    type="tel"
                    minLength={10}
                    maxLength={15}
                    autoComplete="tel"
                    value={mobile}
                    onChange={(event) => setMobile(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-beige-dark px-3.5 py-3 text-sm font-normal text-slate-800 outline-none focus:border-forest"
                  />
                </label>
              </>
            )}

            {(authView === 'login' || authView === 'register' || authView === 'forgot') && (
              <label className="block text-xs font-bold text-forest">
                Email address
                <span className="relative mt-1 block">
                  <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    required
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="w-full rounded-xl border border-beige-dark py-3 pl-10 pr-3 text-sm font-normal text-slate-800 outline-none focus:border-forest"
                  />
                </span>
              </label>
            )}

            {authView === 'reset' && (
              <label className="block text-xs font-bold text-forest">
                Reset token
                <input
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-beige-dark px-3.5 py-3 font-mono text-xs text-slate-800 outline-none focus:border-forest"
                />
              </label>
            )}

            {authView !== 'forgot' && (
              <label className="block text-xs font-bold text-forest">
                {authView === 'reset' ? 'New password' : 'Password'}
                <span className="relative mt-1 block">
                  <LockKeyhole className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    required
                    type="password"
                    minLength={8}
                    maxLength={72}
                    autoComplete={authView === 'register' || authView === 'reset' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="w-full rounded-xl border border-beige-dark py-3 pl-10 pr-3 text-sm font-normal text-slate-800 outline-none focus:border-forest"
                  />
                </span>
                {(authView === 'register' || authView === 'reset') && (
                  <span className="mt-1 block font-normal text-slate-500">Use at least 8 characters.</span>
                )}
              </label>
            )}

            {authError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">{authError}</p>}
            {authSuccess && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">{authSuccess}</p>}

            <button
              type="submit"
              disabled={submittingAuth}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest px-6 py-3.5 text-sm font-bold text-white transition hover:bg-forest-dark disabled:opacity-60"
            >
              {submittingAuth
                ? 'Please wait…'
                : authView === 'register'
                  ? 'Create account'
                  : authView === 'forgot'
                    ? 'Send reset link'
                    : authView === 'reset'
                      ? 'Reset password'
                      : 'Sign in'}
              {!submittingAuth && <ArrowRight className="h-4 w-4" />}
            </button>

            <div className="text-center pt-2 text-xs">
              {authView === 'login' ? (
                <button
                  type="button"
                  onClick={() => { setAuthView('forgot'); setAuthError(''); setAuthSuccess(''); }}
                  className="text-sage font-semibold hover:text-forest hover:underline"
                >
                  Forgot your password?
                </button>
              ) : authView === 'forgot' || authView === 'reset' ? (
                <button
                  type="button"
                  onClick={() => { setAuthView('login'); setAuthError(''); setAuthSuccess(''); }}
                  className="text-sage font-semibold hover:text-forest hover:underline"
                >
                  ← Back to Sign in
                </button>
              ) : null}
            </div>
          </form>

          {wishlistProducts.length > 0 && (
            <div className="mt-8 pt-6 border-t border-beige-dark text-center space-y-2">
              <p className="text-xs font-bold text-forest">
                You have {wishlistProducts.length} saved wishlist item{wishlistProducts.length === 1 ? '' : 's'} in this browser.
              </p>
              <p className="text-[11px] text-slate-500">Sign in or create an account to sync them permanently.</p>
            </div>
          )}
        </section>
      </main>
    );
  }

  // Signed-in Customer Dashboard
  const tabs: Array<{ id: AccountTab; label: string; icon: any; badge?: number }> = [
    { id: 'profile', label: 'Profile', icon: UserRound },
    { id: 'orders', label: 'Order History', icon: Package },
    { id: 'addresses', label: 'Saved Addresses', icon: MapPin, badge: customer.addresses?.length },
    { id: 'wishlist', label: 'Wishlist', icon: Heart, badge: wishlistProducts.length },
    { id: 'security', label: 'Password', icon: KeyRound }
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Top Welcome Header */}
      <div className="rounded-3xl bg-forest text-cream p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-luxury">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-gold">Customer Account</span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-white mt-1">Namaste, {customer.name}</h1>
          <p className="text-xs text-cream/80 mt-1">{customer.email} • {customer.mobile}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-forest-dark hover:bg-gold-light transition"
          >
            <ShoppingBag className="w-4 h-4" /> Continue Shopping
          </Link>
          <button
            type="button"
            onClick={customerLogout}
            className="inline-flex items-center gap-2 rounded-full border border-cream/30 px-5 py-2.5 text-xs font-bold text-cream hover:bg-forest-dark transition"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </div>

      {/* Dashboard Navigation Tabs + Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-3 bg-white rounded-3xl border border-beige-dark p-3 shadow-sm">
          <nav className="flex lg:flex-col gap-1 overflow-x-auto scrollbar-none">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`flex items-center justify-between gap-2 px-4 py-3 rounded-2xl text-xs font-bold whitespace-nowrap transition ${
                  activeTab === tab.id
                    ? 'bg-forest text-cream shadow-sm'
                    : 'text-slate-600 hover:bg-beige-light hover:text-forest'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-gold' : 'text-sage'}`} />
                  {tab.label}
                </span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] ${
                    activeTab === tab.id ? 'bg-gold text-forest-dark' : 'bg-beige text-forest'
                  }`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </aside>

        <section className="lg:col-span-9 space-y-6">
          {/* TAB: PROFILE */}
          {activeTab === 'profile' && (
            <div className="bg-white rounded-3xl border border-beige-dark p-6 sm:p-8 shadow-sm space-y-6">
              <h2 className="font-serif text-xl font-bold text-forest border-b border-beige pb-3">Personal Information</h2>
              <form onSubmit={handleSaveProfile} className="space-y-4 max-w-lg text-xs">
                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-beige-dark bg-beige-light/50 text-forest font-medium outline-none focus:border-forest"
                  />
                </div>
                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    required
                    minLength={10}
                    maxLength={15}
                    value={profileMobile}
                    onChange={(e) => setProfileMobile(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-beige-dark bg-beige-light/50 text-forest font-medium outline-none focus:border-forest"
                  />
                </div>
                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Email Address</label>
                  <input
                    type="email"
                    disabled
                    value={customer.email}
                    className="w-full px-4 py-2.5 rounded-xl border border-beige-dark bg-slate-100 text-slate-500"
                  />
                </div>
                {profileMsg && (
                  <p className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
                    {profileMsg}
                  </p>
                )}
                <button
                  type="submit"
                  className="rounded-full bg-forest px-6 py-3 text-xs font-bold uppercase tracking-wider text-cream hover:bg-forest-dark transition"
                >
                  Save Profile Changes
                </button>
              </form>
            </div>
          )}

          {/* TAB: ORDER HISTORY */}
          {activeTab === 'orders' && (
            <div className="bg-white rounded-3xl border border-beige-dark p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-beige pb-3">
                <h2 className="font-serif text-xl font-bold text-forest">Your Order History</h2>
                <Link to="/track-order" className="text-xs font-bold text-sage hover:text-forest">
                  Track by Order ID →
                </Link>
              </div>

              {ordersLoading ? (
                <p className="text-xs text-slate-500 py-8">Loading your orders…</p>
              ) : orders.length === 0 ? (
                <div className="text-center py-10 space-y-3">
                  <Package className="w-10 h-10 text-sage mx-auto" />
                  <p className="text-sm font-bold text-forest">No orders placed under this account yet</p>
                  <Link to="/shop" className="inline-block rounded-full bg-forest px-6 py-2.5 text-xs font-bold text-cream">
                    Explore Ayurvedic Products
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((ord) => (
                    <div key={ord._id} className="rounded-2xl border border-beige-dark p-5 space-y-4 bg-beige-light/30">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-beige">
                        <div>
                          <span className="font-mono font-extrabold text-forest text-sm">{ord.orderId}</span>
                          <p className="text-[11px] text-slate-500">
                            Placed on {new Date(ord.createdAt).toLocaleDateString()} • {ord.paymentMethod.toUpperCase()} ({ord.paymentStatus})
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-forest px-3 py-1 text-[11px] font-bold text-cream capitalize">
                            {ord.orderStatus.replace(/_/g, ' ')}
                          </span>
                          <span className="font-extrabold text-forest text-sm">₹{ord.pricing.total}</span>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-xs text-slate-700">
                        {ord.items.map((it, idx) => (
                          <div key={idx} className="flex justify-between">
                            <span>{it.name} ({it.volume}) × {it.quantity}</span>
                            <span className="font-semibold">₹{(it.salePrice || it.price) * it.quantity}</span>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-beige text-xs">
                        <span className="text-slate-500">
                          Deliver to: {ord.shippingAddress.city}, {ord.shippingAddress.state} - {ord.shippingAddress.pincode}
                        </span>
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/track-order?orderId=${encodeURIComponent(ord.orderId)}&mobile=${encodeURIComponent(ord.customer.mobile)}`}
                            className="inline-flex items-center gap-1 rounded-xl bg-forest px-3.5 py-2 font-bold text-cream hover:bg-forest-dark transition"
                          >
                            <Truck className="w-3.5 h-3.5 text-gold" /> Track Order
                          </Link>
                          {['placed', 'confirmed', 'processing', 'packed'].includes(ord.orderStatus) && (
                            <button
                              type="button"
                              onClick={() => void handleCancelOrder(ord)}
                              className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 font-bold text-red-700 hover:bg-red-100 transition"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: SAVED ADDRESSES */}
          {activeTab === 'addresses' && (
            <div className="bg-white rounded-3xl border border-beige-dark p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-beige pb-3">
                <h2 className="font-serif text-xl font-bold text-forest">Saved Delivery Addresses</h2>
                <button
                  type="button"
                  onClick={() => {
                    setAddressForm((prev) => ({
                      ...prev,
                      recipientName: customer.name,
                      mobile: customer.mobile
                    }));
                    setAddressModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-xs font-bold text-cream hover:bg-forest-dark"
                >
                  <Plus className="w-3.5 h-3.5 text-gold" /> Add Address
                </button>
              </div>

              {customer.addresses?.length === 0 ? (
                <p className="text-xs text-slate-500 py-6">No saved delivery addresses yet. Add one for faster checkout.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {customer.addresses.map((addr) => (
                    <div key={addr._id} className={`rounded-2xl border p-4 text-xs space-y-2 ${addr.isDefault ? 'border-forest bg-sage-light/40' : 'border-beige-dark'}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-forest uppercase">{addr.label || 'Home'}</span>
                        {addr.isDefault && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-forest px-2.5 py-0.5 text-[10px] font-bold text-gold">
                            <Check className="w-3 h-3" /> Default
                          </span>
                        )}
                      </div>
                      <p className="font-semibold text-slate-800">{addr.recipientName || customer.name} • {addr.mobile || customer.mobile}</p>
                      <p className="text-slate-600 leading-relaxed">
                        {addr.house}, {addr.street}{addr.landmark ? `, ${addr.landmark}` : ''}, {addr.city}, {addr.state} - {addr.pincode}
                      </p>
                      <div className="flex items-center gap-3 pt-2 border-t border-beige">
                        {!addr.isDefault && addr._id && (
                          <button
                            type="button"
                            onClick={() => void handleSetDefaultAddress(addr._id!)}
                            className="font-bold text-forest hover:underline"
                          >
                            Set Default
                          </button>
                        )}
                        {addr._id && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteAddress(addr._id!)}
                            className="ml-auto inline-flex items-center gap-1 font-bold text-red-600 hover:underline"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {addressModalOpen && (
                <form onSubmit={handleAddAddress} className="rounded-2xl border border-beige-dark bg-beige-light/40 p-5 space-y-4 text-xs">
                  <h3 className="font-serif font-bold text-base text-forest">Add New Delivery Address</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      placeholder="Label (Home, Work)"
                      value={addressForm.label}
                      onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
                      className="px-3 py-2.5 rounded-xl border border-beige-dark bg-white"
                    />
                    <input
                      required
                      placeholder="Recipient Name"
                      value={addressForm.recipientName}
                      onChange={(e) => setAddressForm({ ...addressForm, recipientName: e.target.value })}
                      className="px-3 py-2.5 rounded-xl border border-beige-dark bg-white"
                    />
                    <input
                      required
                      placeholder="House / Flat No."
                      value={addressForm.house}
                      onChange={(e) => setAddressForm({ ...addressForm, house: e.target.value })}
                      className="px-3 py-2.5 rounded-xl border border-beige-dark bg-white"
                    />
                    <input
                      required
                      placeholder="Street / Locality"
                      value={addressForm.street}
                      onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })}
                      className="px-3 py-2.5 rounded-xl border border-beige-dark bg-white"
                    />
                    <input
                      required
                      placeholder="City"
                      value={addressForm.city}
                      onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                      className="px-3 py-2.5 rounded-xl border border-beige-dark bg-white"
                    />
                    <select
                      value={addressForm.state}
                      onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                      className="px-3 py-2.5 rounded-xl border border-beige-dark bg-white font-semibold"
                    >
                      {indianStates.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                    <input
                      required
                      maxLength={6}
                      placeholder="6-Digit PIN Code"
                      value={addressForm.pincode}
                      onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })}
                      className="px-3 py-2.5 rounded-xl border border-beige-dark bg-white"
                    />
                    <input
                      placeholder="Landmark (Optional)"
                      value={addressForm.landmark}
                      onChange={(e) => setAddressForm({ ...addressForm, landmark: e.target.value })}
                      className="px-3 py-2.5 rounded-xl border border-beige-dark bg-white"
                    />
                  </div>
                  {addressError && <p className="text-red-600 font-semibold">{addressError}</p>}
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setAddressModalOpen(false)} className="px-4 py-2 rounded-xl text-slate-600 font-bold">Cancel</button>
                    <button type="submit" className="px-5 py-2 rounded-xl bg-forest text-cream font-bold">Save Address</button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB: WISHLIST */}
          {activeTab === 'wishlist' && (
            <div className="bg-white rounded-3xl border border-beige-dark p-6 sm:p-8 shadow-sm space-y-6">
              <h2 className="font-serif text-xl font-bold text-forest border-b border-beige pb-3">Your Saved Wishlist</h2>
              {wishlistProducts.length === 0 ? (
                <div className="text-center py-10 space-y-3">
                  <Heart className="w-10 h-10 text-sage mx-auto" />
                  <p className="text-sm font-bold text-forest">Your wishlist is empty</p>
                  <Link to="/shop" className="inline-block rounded-full bg-forest px-6 py-2.5 text-xs font-bold text-cream">
                    Browse Products
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {wishlistProducts.map((product) => (
                    <ProductCard key={product._id} product={product} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: SECURITY / CHANGE PASSWORD */}
          {activeTab === 'security' && (
            <div className="bg-white rounded-3xl border border-beige-dark p-6 sm:p-8 shadow-sm space-y-6">
              <h2 className="font-serif text-xl font-bold text-forest border-b border-beige pb-3">Update Account Password</h2>
              <form onSubmit={handleChangePassword} className="space-y-4 max-w-md text-xs">
                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Current Password</label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-beige-dark bg-beige-light/50"
                  />
                </div>
                <div>
                  <label className="block font-bold text-forest uppercase mb-1">New Password (8–72 characters)</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    maxLength={72}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-beige-dark bg-beige-light/50"
                  />
                </div>
                {passwordMsg && (
                  <p className={`px-3 py-2 rounded-xl border font-bold ${
                    passwordMsg.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-red-50 border-red-200 text-red-700'
                  }`}>
                    {passwordMsg.text}
                  </p>
                )}
                <button
                  type="submit"
                  className="rounded-full bg-forest px-6 py-3 text-xs font-bold uppercase tracking-wider text-cream hover:bg-forest-dark transition"
                >
                  Change Password
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};
