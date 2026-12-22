import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  CreditCard,
  Banknote,
  Lock,
  AlertCircle,
  MapPin,
  Check,
  UserCheck
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { api, resolveProductImage } from '../services/api';
import { SafeImage } from '../components/common/SafeImage';
import { CustomerAddress } from '../types';

declare global {
  interface Window {
    Razorpay: any;
  }
}

export const Checkout: React.FC = () => {
  const {
    cartId,
    items,
    cartReady,
    cartSaving,
    cartSyncError,
    subtotal,
    shippingCharge,
    shippingSettingsReady,
    shippingSettingsError,
    codEnabled,
    razorpayEnabled,
    appliedCoupon,
    couponDiscount,
    total,
    clearCart
  } = useCart();

  const { customer, refreshCustomer } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    email: '',
    house: '',
    street: '',
    landmark: '',
    city: '',
    state: 'Uttar Pradesh',
    pincode: '',
    deliveryInstructions: ''
  });

  const [selectedAddressId, setSelectedAddressId] = useState<string>('new');
  const [saveAddressToAccount, setSaveAddressToAccount] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>('cod');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const idempotencyKeyRef = useRef<string>(crypto.randomUUID());

  // Set default payment method once settings load
  useEffect(() => {
    if (razorpayEnabled) {
      setPaymentMethod('razorpay');
    } else if (codEnabled) {
      setPaymentMethod('cod');
    }
  }, [razorpayEnabled, codEnabled]);

  // Pre-fill customer info & default saved address when signed in
  useEffect(() => {
    if (!customer) return;
    const defaultAddr = customer.addresses?.find((a) => a.isDefault) || customer.addresses?.[0];
    setFormData((prev) => ({
      ...prev,
      name: prev.name || defaultAddr?.recipientName || customer.name || '',
      mobile: prev.mobile || defaultAddr?.mobile || customer.mobile || '',
      email: prev.email || customer.email || '',
      ...(defaultAddr && !prev.house ? {
        house: defaultAddr.house,
        street: defaultAddr.street,
        landmark: defaultAddr.landmark || '',
        city: defaultAddr.city,
        state: defaultAddr.state,
        pincode: defaultAddr.pincode
      } : {})
    }));
    if (defaultAddr?._id) {
      setSelectedAddressId(defaultAddr._id);
    }
  }, [customer]);

  const applySavedAddress = (addr: CustomerAddress) => {
    setSelectedAddressId(addr._id || 'new');
    setFormData((prev) => ({
      ...prev,
      name: addr.recipientName || prev.name,
      mobile: addr.mobile || prev.mobile,
      house: addr.house,
      street: addr.street,
      landmark: addr.landmark || '',
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode
    }));
  };

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="font-serif text-2xl font-bold text-forest">Your Cart is Empty</h2>
        {cartSyncError && <p className="text-sm text-red-700" role="alert">{cartSyncError}</p>}
        <p className="text-slate-600 text-sm">Please add items to your cart before proceeding to checkout.</p>
        <Link to="/shop" className="inline-block bg-forest text-cream font-bold px-6 py-2.5 rounded-full text-xs uppercase">
          Go to Shop
        </Link>
      </div>
    );
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!cartReady || cartSaving || cartSyncError) {
      setErrorMessage(cartSyncError || 'Please wait until your cart has been saved before placing your order.');
      return;
    }

    if (!shippingSettingsReady) {
      setErrorMessage(shippingSettingsError || 'Store shipping settings are not configured. Please contact the store.');
      return;
    }

    if (paymentMethod === 'cod' && !codEnabled) {
      setErrorMessage('Cash on Delivery is not enabled by the store.');
      return;
    }
    if (paymentMethod === 'razorpay' && !razorpayEnabled) {
      setErrorMessage('Online payment is not configured on the server yet. Please use Cash on Delivery.');
      return;
    }
    if (paymentMethod === 'razorpay' && typeof window.Razorpay === 'undefined') {
      setErrorMessage('The online payment service did not load. Please try again later.');
      return;
    }

    if (!/^\d{10}$/.test(formData.mobile.trim())) {
      setErrorMessage('Please enter a valid 10-digit mobile number for order delivery updates.');
      return;
    }

    if (!/^\d{6}$/.test(formData.pincode.trim())) {
      setErrorMessage('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    setIsSubmitting(true);

    if (customer && saveAddressToAccount && selectedAddressId === 'new') {
      try {
        await api.addAddress({
          label: 'Saved Checkout Address',
          recipientName: formData.name.trim(),
          mobile: formData.mobile.trim(),
          house: formData.house.trim(),
          street: formData.street.trim(),
          landmark: formData.landmark.trim(),
          city: formData.city.trim(),
          state: formData.state.trim(),
          pincode: formData.pincode.trim(),
          isDefault: (customer.addresses?.length || 0) === 0
        });
        await refreshCustomer();
      } catch {
        // non-blocking
      }
    }

    const orderPayload = {
      idempotencyKey: idempotencyKeyRef.current,
      cartId,
      customer: {
        name: formData.name.trim(),
        mobile: formData.mobile.trim(),
        email: formData.email.trim() || undefined
      },
      shippingAddress: {
        house: formData.house.trim(),
        street: formData.street.trim(),
        landmark: formData.landmark.trim() || undefined,
        city: formData.city.trim(),
        state: formData.state.trim(),
        pincode: formData.pincode.trim(),
        deliveryInstructions: formData.deliveryInstructions.trim() || undefined
      },
      items: items.map((i) => ({
        productId: i.productId,
        name: i.name,
        quantity: i.quantity
      })),
      couponCode: appliedCoupon?.code,
      paymentMethod
    };

    try {
      const orderResponse = await api.createOrder(orderPayload);
      const createdOrder = orderResponse.data;

      if (paymentMethod === 'cod') {
        clearCart();
        navigate(`/order-success/${createdOrder.orderId}?mobile=${encodeURIComponent(formData.mobile.trim())}`);
        return;
      }

      if (paymentMethod === 'razorpay') {
        const mobileForOrder = formData.mobile.trim();
        const successUrl = `/order-success/${createdOrder.orderId}?mobile=${encodeURIComponent(mobileForOrder)}`;
        let paymentFinished = false;

        // If the customer closes/fails the Razorpay popup, cancel the unpaid order
        // so its stock and coupon reservation are released immediately.
        const releaseUnpaidOrder = async () => {
          try {
            await api.cancelCustomerOrder(createdOrder.orderId, {
              mobile: mobileForOrder,
              reason: 'Payment not completed in Razorpay checkout'
            });
          } catch {
            // The order may already have been paid/captured; reconciliation happens
            // on the order success/tracking pages and via Razorpay webhooks.
          }
          idempotencyKeyRef.current = crypto.randomUUID();
        };

        const options = {
          key: createdOrder.razorpayKeyId,
          amount: Math.round(createdOrder.total * 100),
          currency: 'INR',
          name: 'Jeevan Shaili Ayurveda',
          description: `Order ${createdOrder.orderId} - Ayurvedic Oral Care`,
          image: '/jeevan-shaili-logo.png',
          order_id: createdOrder.razorpayOrderId,
          handler: async function (response: any) {
            paymentFinished = true;
            try {
              await api.verifyPayment({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                orderId: createdOrder.orderId,
                cartId
              });
              clearCart();
              navigate(successUrl);
            } catch {
              // Do not create a duplicate order on retry. Navigate to the order
              // status page, which checks the live payment state from the server.
              idempotencyKeyRef.current = crypto.randomUUID();
              setIsSubmitting(false);
              navigate(successUrl);
            }
          },
          prefill: {
            name: formData.name,
            email: formData.email,
            contact: formData.mobile
          },
          theme: { color: '#174D35' },
          modal: {
            ondismiss: async function () {
              if (paymentFinished) return;
              paymentFinished = true;
              await releaseUnpaidOrder();
              setIsSubmitting(false);
              setErrorMessage('Payment was cancelled. Your previous unpaid order was released — you can retry payment or choose Cash on Delivery. If money was deducted, please check Track Order before retrying.');
            }
          }
        };

        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', async function (response: any) {
          if (paymentFinished) return;
          paymentFinished = true;
          await releaseUnpaidOrder();
          setIsSubmitting(false);
          setErrorMessage(`Payment failed: ${response.error?.description || 'Transaction declined'}. Your unpaid order was released — you can try again.`);
        });
        rzp.open();
      }
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMessage(err.message || 'Failed to place order. Please check details and try again.');
    }
  };

  const indianStates = [
    'Uttar Pradesh', 'Madhya Pradesh', 'Delhi', 'Maharashtra', 'Bihar',
    'Rajasthan', 'Gujarat', 'Haryana', 'Punjab', 'West Bengal',
    'Karnataka', 'Tamil Nadu', 'Telangana', 'Andhra Pradesh', 'Kerala',
    'Odisha', 'Jharkhand', 'Uttarakhand', 'Chhattisgarh', 'Assam'
  ];

  const checkoutStages = [
    '1. Customer Info',
    '2. Delivery Address',
    '3. Order & Delivery',
    '4. Payment',
    '5. Confirmation'
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      {/* Header & Step Bar */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-sage">Secure Checkout</span>
            <h1 className="font-serif text-3xl font-extrabold text-forest mt-1">Delivery &amp; Payment</h1>
          </div>
          {customer ? (
            <div className="inline-flex items-center gap-2 rounded-full bg-sage-light px-4 py-2 text-xs font-bold text-forest border border-sage/20 self-start">
              <UserCheck className="w-4 h-4 text-sage" /> Signed in as {customer.name}
            </div>
          ) : (
            <Link to="/account" className="text-xs font-bold text-forest hover:underline">
              Have an account? Sign in for saved addresses →
            </Link>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] font-bold">
          {checkoutStages.map((label, idx) => (
            <div
              key={label}
              className={`rounded-xl px-3 py-2 text-center border ${
                idx < 4
                  ? 'bg-beige-light border-beige-dark text-forest'
                  : 'bg-white border-beige text-slate-400'
              }`}
            >
              {label}
            </div>
          ))}
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 bg-red-50 text-red-700 rounded-2xl border border-red-200 text-xs font-semibold flex items-center gap-3" role="alert">
          <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Customer Info, Address, Payment */}
        <div className="lg:col-span-8 space-y-6">
          {/* Step 1: Customer Information */}
          <div className="bg-white rounded-3xl border border-beige-dark p-6 sm:p-8 shadow-sm space-y-4">
            <h3 className="font-serif text-lg font-bold text-forest flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-forest text-gold text-xs flex items-center justify-center font-bold">1</span>
              Customer Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-forest uppercase mb-1">Full Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g. Rahul Sharma"
                  className="w-full px-4 py-2.5 bg-beige-light/60 rounded-xl border border-beige-dark text-xs text-forest font-medium focus:outline-none focus:border-forest"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-forest uppercase mb-1">Mobile Number (10 digits) *</label>
                <input
                  type="tel"
                  name="mobile"
                  maxLength={10}
                  value={formData.mobile}
                  onChange={handleInputChange}
                  required
                  placeholder="10-digit mobile number"
                  className="w-full px-4 py-2.5 bg-beige-light/60 rounded-xl border border-beige-dark text-xs text-forest font-medium focus:outline-none focus:border-forest"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-forest uppercase mb-1">Email Address (Optional, for updates)</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="name@example.com"
                  className="w-full px-4 py-2.5 bg-beige-light/60 rounded-xl border border-beige-dark text-xs text-forest font-medium focus:outline-none focus:border-forest"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Delivery Address */}
          <div className="bg-white rounded-3xl border border-beige-dark p-6 sm:p-8 shadow-sm space-y-5">
            <h3 className="font-serif text-lg font-bold text-forest flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-forest text-gold text-xs flex items-center justify-center font-bold">2</span>
              Delivery Address
            </h3>

            {/* Saved Address Picker for Signed-in Customers */}
            {customer && customer.addresses && customer.addresses.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-sage uppercase tracking-wider">Saved Delivery Addresses</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {customer.addresses.map((addr) => (
                    <button
                      key={addr._id}
                      type="button"
                      onClick={() => applySavedAddress(addr)}
                      className={`text-left p-3.5 rounded-2xl border-2 transition text-xs space-y-1 ${
                        selectedAddressId === addr._id
                          ? 'border-forest bg-sage-light/60'
                          : 'border-beige-dark hover:border-forest/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-forest flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-earth" /> {addr.label || 'Saved Address'}
                        </span>
                        {selectedAddressId === addr._id && <Check className="w-4 h-4 text-forest" />}
                      </div>
                      <p className="text-slate-600 line-clamp-2">
                        {addr.house}, {addr.street}, {addr.city}, {addr.state} - {addr.pincode}
                      </p>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAddressId('new');
                      setFormData((prev) => ({ ...prev, house: '', street: '', landmark: '', city: '', pincode: '' }));
                    }}
                    className={`text-left p-3.5 rounded-2xl border-2 border-dashed transition text-xs flex items-center justify-center font-bold ${
                      selectedAddressId === 'new'
                        ? 'border-forest bg-beige-light text-forest'
                        : 'border-beige-dark text-slate-500 hover:border-forest/40'
                    }`}
                  >
                    + Use a Different Address
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-forest uppercase mb-1">House / Flat / Building No. *</label>
                <input
                  type="text"
                  name="house"
                  value={formData.house}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g. Flat 402, Shivam Residency"
                  className="w-full px-4 py-2.5 bg-beige-light/60 rounded-xl border border-beige-dark text-xs text-forest font-medium focus:outline-none focus:border-forest"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-forest uppercase mb-1">Street / Colony / Area *</label>
                <input
                  type="text"
                  name="street"
                  value={formData.street}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g. Civil Lines"
                  className="w-full px-4 py-2.5 bg-beige-light/60 rounded-xl border border-beige-dark text-xs text-forest font-medium focus:outline-none focus:border-forest"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-forest uppercase mb-1">Landmark (Optional)</label>
                <input
                  type="text"
                  name="landmark"
                  value={formData.landmark}
                  onChange={handleInputChange}
                  placeholder="e.g. Near Main Market"
                  className="w-full px-4 py-2.5 bg-beige-light/60 rounded-xl border border-beige-dark text-xs text-forest font-medium focus:outline-none focus:border-forest"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-forest uppercase mb-1">City / Town *</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g. Banda"
                  className="w-full px-4 py-2.5 bg-beige-light/60 rounded-xl border border-beige-dark text-xs text-forest font-medium focus:outline-none focus:border-forest"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-forest uppercase mb-1">State *</label>
                <select
                  name="state"
                  value={formData.state}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 bg-beige-light/60 rounded-xl border border-beige-dark text-xs text-forest font-bold focus:outline-none focus:border-forest"
                >
                  {indianStates.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-forest uppercase mb-1">6-Digit PIN Code *</label>
                <input
                  type="text"
                  name="pincode"
                  maxLength={6}
                  value={formData.pincode}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g. 210001"
                  className="w-full px-4 py-2.5 bg-beige-light/60 rounded-xl border border-beige-dark text-xs text-forest font-bold focus:outline-none focus:border-forest"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-forest uppercase mb-1">Delivery Instructions (Optional)</label>
                <textarea
                  name="deliveryInstructions"
                  rows={2}
                  value={formData.deliveryInstructions}
                  onChange={handleInputChange}
                  placeholder="e.g. Call before delivery"
                  className="w-full px-4 py-2 bg-beige-light/60 rounded-xl border border-beige-dark text-xs text-forest font-medium focus:outline-none focus:border-forest"
                />
              </div>

              {customer && selectedAddressId === 'new' && (
                <label className="sm:col-span-2 flex items-center gap-2 text-xs font-semibold text-forest cursor-pointer">
                  <input
                    type="checkbox"
                    checked={saveAddressToAccount}
                    onChange={(e) => setSaveAddressToAccount(e.target.checked)}
                    className="accent-forest w-4 h-4"
                  />
                  Save this address to my account for future orders
                </label>
              )}
            </div>
          </div>

          {/* Step 4: Payment Selection */}
          <div className="bg-white rounded-3xl border border-beige-dark p-6 sm:p-8 shadow-sm space-y-4">
            <h3 className="font-serif text-lg font-bold text-forest flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-forest text-gold text-xs flex items-center justify-center font-bold">3</span>
              Payment Selection
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Cash on Delivery (COD) */}
              <label
                className={`p-5 rounded-2xl border-2 transition flex flex-col justify-between space-y-3 ${
                  !codEnabled
                    ? 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
                    : paymentMethod === 'cod'
                      ? 'border-forest bg-sage-light/50 shadow-sm cursor-pointer'
                      : 'border-beige-dark hover:border-forest/40 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Banknote className="w-5 h-5 text-earth" />
                    <span className="font-bold text-forest text-sm">Cash on Delivery (COD)</span>
                  </div>
                  <input
                    type="radio"
                    name="paymentMethod"
                    disabled={!codEnabled}
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="accent-forest w-4 h-4"
                  />
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Pay in cash or UPI upon delivery. Order payment stays marked as pending until collected.
                </p>
                <div className={`text-[10px] font-bold ${codEnabled ? 'text-emerald-700' : 'text-red-600'}`}>
                  {codEnabled ? '✓ Cash on Delivery available' : 'Currently disabled by store admin'}
                </div>
              </label>

              {/* Razorpay Online Payment */}
              <label
                className={`p-5 rounded-2xl border-2 transition flex flex-col justify-between space-y-3 ${
                  !razorpayEnabled
                    ? 'border-slate-200 bg-slate-50 opacity-75 cursor-not-allowed'
                    : paymentMethod === 'razorpay'
                      ? 'border-forest bg-sage-light/50 shadow-sm cursor-pointer'
                      : 'border-beige-dark hover:border-forest/40 cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <CreditCard className="w-5 h-5 text-earth" />
                    <span className="font-bold text-forest text-sm">Online Payment (Razorpay)</span>
                  </div>
                  <input
                    type="radio"
                    name="paymentMethod"
                    disabled={!razorpayEnabled}
                    checked={paymentMethod === 'razorpay'}
                    onChange={() => setPaymentMethod('razorpay')}
                    className="accent-forest w-4 h-4"
                  />
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {razorpayEnabled
                    ? 'Pay securely via UPI, Credit/Debit Cards, or NetBanking with server-side signature verification.'
                    : 'Online gateway requires Razorpay API keys in backend/.env. Use COD or configure credentials.'}
                </p>
                <div className="flex gap-1.5 text-[9px] font-bold text-slate-500">
                  <span className="bg-white px-2 py-0.5 rounded border border-beige-dark">UPI</span>
                  <span className="bg-white px-2 py-0.5 rounded border border-beige-dark">Cards</span>
                  <span className="bg-white px-2 py-0.5 rounded border border-beige-dark">NetBanking</span>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Right: Order Summary & Delivery Charges */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-3xl border border-beige-dark p-6 sm:p-8 shadow-sm space-y-6 lg:sticky lg:top-28">
            <h3 className="font-serif text-lg font-bold text-forest pb-3 border-b border-beige-dark">
              Order Summary ({items.length} item{items.length === 1 ? '' : 's'})
            </h3>

            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {items.map((it) => (
                <div key={it.productId} className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <SafeImage
                      src={resolveProductImage(it.slug, [it.image], it.name)}
                      alt={it.name}
                      className="w-11 h-11 object-contain p-1 bg-beige-light rounded-lg border border-beige-dark shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-forest truncate">{it.name}</p>
                      <p className="text-slate-400 text-[10px]">Qty: {it.quantity} • {it.volume}</p>
                    </div>
                  </div>
                  <span className="font-bold text-forest shrink-0">₹{(it.salePrice || it.price) * it.quantity}</span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-beige-dark space-y-2.5 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-bold text-slate-800">₹{subtotal}</span>
              </div>

              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span>-₹{couponDiscount}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>Delivery Charges</span>
                <span className="font-bold text-slate-800">
                  {shippingSettingsReady
                    ? shippingCharge === 0 ? <span className="text-emerald-700 font-bold">FREE</span> : `₹${shippingCharge}`
                    : 'Not configured'}
                </span>
              </div>

              <div className="pt-3 border-t border-beige-dark flex justify-between text-base font-extrabold text-forest">
                <span>Final Payable</span>
                <span>₹{total}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={
                isSubmitting ||
                !cartReady ||
                cartSaving ||
                Boolean(cartSyncError) ||
                !shippingSettingsReady ||
                (paymentMethod === 'cod' && !codEnabled) ||
                (paymentMethod === 'razorpay' && !razorpayEnabled)
              }
              className="w-full bg-forest hover:bg-forest-dark text-cream font-bold py-4 px-6 rounded-2xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition shadow-luxury disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <span>Processing Order...</span>
              ) : (
                <>
                  <Lock className="w-4 h-4 text-gold" />
                  <span>{paymentMethod === 'cod' ? `Place COD Order (₹${total})` : `Pay ₹${total} Online`}</span>
                </>
              )}
            </button>

            <div className="text-[11px] text-slate-500 text-center space-y-1">
              <p>Prices &amp; stock are verified server-side before confirming.</p>
              <p>JEEVAN SHAILI PVT. LTD., Banda, Uttar Pradesh</p>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
