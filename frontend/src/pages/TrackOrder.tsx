import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search,
  Package,
  Clock,
  CheckCircle2,
  Truck,
  AlertCircle,
  XCircle,
  RotateCcw,
  Calendar
} from 'lucide-react';
import { api, resolveProductImage } from '../services/api';
import { Order } from '../types';
import { SafeImage } from '../components/common/SafeImage';

export const TrackOrder: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [orderId, setOrderId] = useState(searchParams.get('orderId') || '');
  const [mobile, setMobile] = useState(searchParams.get('mobile') || '');
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const oId = searchParams.get('orderId');
    const mob = searchParams.get('mobile');
    if (oId && mob) {
      setOrderId(oId);
      setMobile(mob);
      handleTrack(undefined, oId, mob);
    }
  }, [searchParams]);

  const handleTrack = async (e?: React.FormEvent, oId = orderId, mob = mobile) => {
    if (e) e.preventDefault();
    setError(null);
    setOrder(null);

    if (!oId.trim() || !mob.trim()) {
      setError('Please provide both Order Reference ID and your 10-digit registered Mobile Number.');
      return;
    }

    setLoading(true);
    try {
      const data = await api.trackOrder(oId.trim(), mob.trim());
      setOrder(data);
    } catch (err: any) {
      setError(err.message || 'No order found matching this combination. Please verify your details.');
    } finally {
      setLoading(false);
    }
  };

  const steps = [
    { key: 'placed', label: 'Order Placed' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'processing', label: 'Processing' },
    { key: 'packed', label: 'Packed' },
    { key: 'shipped', label: 'Shipped' },
    { key: 'out_for_delivery', label: 'Out for Delivery' },
    { key: 'delivered', label: 'Delivered' }
  ];

  const getStepIndex = (status: string) => {
    const idx = steps.findIndex((s) => s.key === status);
    return idx >= 0 ? idx : 0;
  };

  const isExceptionStatus = (status: string) =>
    ['cancelled', 'return_requested', 'returned', 'refunded'].includes(status);

  const latestUpdate = order?.statusHistory?.length
    ? order.statusHistory[order.statusHistory.length - 1]
    : null;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      {/* Title */}
      <div className="text-center space-y-2">
        <span className="text-xs font-bold uppercase tracking-widest text-sage">Order Status &amp; Dispatch Updates</span>
        <h1 className="font-serif text-3xl sm:text-4xl font-extrabold text-forest">
          Track Your Order
        </h1>
        <p className="text-slate-600 text-xs sm:text-sm max-w-lg mx-auto">
          Enter your Order ID (e.g. GWS-…) and registered mobile number to view your current order progress and dispatch details.
        </p>
      </div>

      {/* Lookup Form */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-beige-dark shadow-sm">
        <form onSubmit={(e) => handleTrack(e)} className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
          <div className="sm:col-span-5">
            <label className="block text-xs font-bold text-forest uppercase mb-1">Order Reference ID</label>
            <input
              type="text"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value.toUpperCase())}
              placeholder="e.g. GWS-261203-1234"
              required
              className="w-full px-4 py-2.5 bg-beige-light/60 rounded-xl border border-beige-dark text-xs font-mono font-bold text-forest uppercase focus:outline-none focus:border-forest"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-xs font-bold text-forest uppercase mb-1">Registered Mobile Number</label>
            <input
              type="tel"
              maxLength={10}
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="10-digit mobile"
              required
              className="w-full px-4 py-2.5 bg-beige-light/60 rounded-xl border border-beige-dark text-xs font-medium text-forest focus:outline-none focus:border-forest"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-forest hover:bg-forest-dark text-cream font-bold py-2.5 px-4 rounded-xl text-xs uppercase tracking-wider transition shadow flex items-center justify-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5 text-gold" />
              <span>{loading ? 'Searching...' : 'Track Order'}</span>
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 p-3 bg-red-50 text-red-700 text-xs font-semibold rounded-xl border border-red-200 flex items-center gap-2" role="alert">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Order Status Display */}
      {order && (
        <div className="bg-white p-6 sm:p-10 rounded-3xl border border-beige-dark shadow-sm space-y-8 animate-fadeIn">
          {/* Header Summary */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-beige-dark">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400">Order Reference</span>
              <h2 className="font-mono text-xl font-extrabold text-forest">{order.orderId}</h2>
              <p className="text-xs text-slate-500 mt-1">
                Placed on {new Date(order.createdAt).toLocaleDateString()} at {new Date(order.createdAt).toLocaleTimeString()}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-forest text-cream capitalize">
                Status: {order.orderStatus.replace(/_/g, ' ')}
              </span>
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                order.paymentStatus === 'paid'
                  ? 'bg-emerald-100 text-emerald-800'
                  : order.paymentStatus === 'failed'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-amber-100 text-amber-800'
              }`}>
                {order.paymentMethod.toUpperCase()} • {order.paymentStatus}
              </span>
            </div>
          </div>

          {/* Estimated Delivery & Latest Update Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-beige-light/70 border border-beige-dark flex items-start gap-3">
              <Calendar className="w-5 h-5 text-earth shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-slate-500 uppercase text-[10px]">Estimated Delivery</p>
                <p className="font-bold text-forest mt-0.5">
                  {order.estimatedDelivery
                    ? new Date(order.estimatedDelivery).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })
                    : 'To be updated upon dispatch'}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-sage-light/60 border border-sage/20 flex items-start gap-3">
              <Clock className="w-5 h-5 text-forest shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-slate-500 uppercase text-[10px]">Latest Status Update</p>
                <p className="font-bold text-forest mt-0.5">
                  {latestUpdate?.note || `Order is ${order.orderStatus.replace(/_/g, ' ')}`}
                </p>
                {latestUpdate && (
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {new Date(latestUpdate.timestamp).toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Visual Tracking Timeline */}
          {isExceptionStatus(order.orderStatus) ? (
            <div className="p-5 rounded-2xl border border-amber-200 bg-amber-50 flex items-start gap-3 text-xs text-amber-900">
              {order.orderStatus === 'cancelled' ? (
                <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              ) : (
                <RotateCcw className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-bold text-sm capitalize">{order.orderStatus.replace(/_/g, ' ')}</p>
                <p className="mt-1">
                  {order.cancellationReason || order.returnReason || latestUpdate?.note || 'Please contact customer support for further assistance.'}
                </p>
              </div>
            </div>
          ) : (
            <div>
              <h3 className="font-serif font-bold text-sm text-forest uppercase tracking-wider mb-6">
                Order Tracking Timeline
              </h3>

              {/* Desktop Horizontal Stepper */}
              <div className="hidden md:block">
                <div className="relative flex items-start justify-between">
                  <div className="absolute top-4 left-6 right-6 h-1 bg-beige-dark z-0" />
                  <div
                    className="absolute top-4 left-6 h-1 bg-forest transition-all duration-500 z-0"
                    style={{
                      width: `calc(${(getStepIndex(order.orderStatus) / (steps.length - 1)) * 100}% - 3rem)`
                    }}
                  />
                  {steps.map((st, idx) => {
                    const currentIdx = getStepIndex(order.orderStatus);
                    const isPassed = idx <= currentIdx;
                    const isCurrent = idx === currentIdx;
                    return (
                      <div key={st.key} className="relative z-10 flex flex-col items-center flex-1 text-center px-1">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition shadow ${
                          isPassed ? 'bg-forest text-gold' : 'bg-white text-slate-400 border border-beige-dark'
                        }`}>
                          {isPassed ? '✓' : idx + 1}
                        </div>
                        <span className={`text-[11px] font-bold mt-2 leading-tight ${
                          isCurrent ? 'text-forest font-extrabold' : isPassed ? 'text-forest/80' : 'text-slate-400'
                        }`}>
                          {st.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mobile Vertical Stepper (zero overflow) */}
              <div className="md:hidden space-y-3">
                {steps.map((st, idx) => {
                  const currentIdx = getStepIndex(order.orderStatus);
                  const isPassed = idx <= currentIdx;
                  const isCurrent = idx === currentIdx;
                  return (
                    <div key={st.key} className="flex items-center gap-3">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        isPassed ? 'bg-forest text-gold' : 'bg-beige-light text-slate-400 border border-beige-dark'
                      }`}>
                        {isPassed ? '✓' : idx + 1}
                      </div>
                      <span className={`text-xs ${isCurrent ? 'font-extrabold text-forest' : isPassed ? 'font-semibold text-forest/80' : 'text-slate-400'}`}>
                        {st.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Courier & Shipping Information */}
          {(order.trackingNumber || order.courierName) && (
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-900 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <p className="font-bold text-slate-500 text-[10px] uppercase">Courier Partner</p>
                <p className="font-extrabold text-forest flex items-center gap-1.5 mt-0.5">
                  <Truck className="w-4 h-4 text-emerald-700" />
                  {order.courierName || 'Standard Dispatch'}
                </p>
              </div>
              {order.trackingNumber && (
                <div>
                  <p className="font-bold text-slate-500 text-[10px] uppercase">Tracking / AWB Number</p>
                  <p className="font-mono font-extrabold text-forest mt-0.5">{order.trackingNumber}</p>
                </div>
              )}
            </div>
          )}

          {/* Status History Log */}
          {order.statusHistory && order.statusHistory.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-serif font-bold text-sm text-forest uppercase tracking-wider">Status History</h4>
              <div className="space-y-2 border-l-2 border-beige-dark pl-4">
                {[...order.statusHistory].reverse().map((entry, idx) => (
                  <div key={idx} className="text-xs">
                    <p className="font-bold text-forest capitalize">{entry.status.replace(/_/g, ' ')}</p>
                    {entry.note && <p className="text-slate-600">{entry.note}</p>}
                    <p className="text-[10px] text-slate-400">{new Date(entry.timestamp).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Ordered Products & Pricing */}
          <div className="space-y-4">
            <h4 className="font-serif font-bold text-sm text-forest uppercase tracking-wider">
              Items in this Order
            </h4>
            <div className="divide-y divide-beige-dark border-t border-b border-beige-dark">
              {order.items.map((item, i) => (
                <div key={i} className="py-3 flex items-center justify-between text-xs gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <SafeImage
                      src={resolveProductImage('', [item.image], item.name)}
                      alt={item.name}
                      className="w-12 h-12 object-contain p-1 bg-beige-light rounded-xl border border-beige-dark shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-forest truncate">{item.name}</p>
                      <p className="text-slate-400 text-[11px]">Qty: {item.quantity} • {item.volume}</p>
                    </div>
                  </div>
                  <span className="font-extrabold text-forest shrink-0">₹{(item.salePrice || item.price) * item.quantity}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap justify-between gap-4 text-xs pt-2">
              <div className="text-slate-600 space-y-0.5">
                <p className="font-bold text-forest uppercase text-[10px]">Delivery Destination</p>
                <p className="font-semibold text-slate-800">{order.customer.name} ({order.customer.mobile})</p>
                <p>
                  {order.shippingAddress.house}, {order.shippingAddress.street}, {order.shippingAddress.landmark ? `${order.shippingAddress.landmark}, ` : ''}
                  {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}
                </p>
              </div>
              <div className="text-right space-y-1 min-w-[180px]">
                <p className="text-slate-500">Subtotal: <strong className="text-slate-800">₹{order.pricing.subtotal}</strong></p>
                {order.pricing.couponDiscount > 0 && (
                  <p className="text-emerald-700">Coupon: <strong>-₹{order.pricing.couponDiscount}</strong></p>
                )}
                <p className="text-slate-500">Shipping: <strong className="text-slate-800">{order.pricing.shippingCharge === 0 ? 'FREE' : `₹${order.pricing.shippingCharge}`}</strong></p>
                <p className="text-sm font-extrabold text-forest pt-1 border-t border-beige">Total: ₹{order.pricing.total}</p>
              </div>
            </div>
          </div>

          <div className="pt-2 text-center">
            <Link to="/account?tab=orders" className="text-xs font-bold text-sage hover:text-forest underline">
              View All Orders in Your Account →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
