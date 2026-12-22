import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  Package,
  Phone,
  Mail,
  Clock,
  XCircle,
  AlertCircle,
  Loader2,
  RefreshCw
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { SITE } from '../config/site';
import { api } from '../services/api';
import { Order } from '../types';

export const OrderSuccess: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const [searchParams] = useSearchParams();
  const mobile = searchParams.get('mobile') || '';

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!orderId) {
      setLoading(false);
      setError('Order reference is missing from the link.');
      return;
    }
    if (!mobile) {
      setLoading(false);
      setError('Verify your order using the Track Order page with your Order ID and registered mobile number.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await api.getOrder(orderId, mobile);
      setOrder(data as Order);
    } catch (err: any) {
      setOrder(null);
      setError(err?.message || 'Unable to verify this order right now.');
    } finally {
      setLoading(false);
    }
  }, [orderId, mobile]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const isConfirmed = Boolean(
    order && order.orderStatus !== 'cancelled' && (order.paymentMethod === 'cod' || order.paymentStatus === 'paid')
  );

  useEffect(() => {
    if (!isConfirmed) return;
    try {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#174D35', '#C7A45B', '#F8F4E9', '#2E7D4E']
      });
    } catch {}
  }, [isConfirmed]);

  const trackUrl = `/track-order?orderId=${encodeURIComponent(orderId || '')}&mobile=${encodeURIComponent(mobile)}`;

  const isRailPending = Boolean(
    order && order.paymentMethod === 'razorpay' && order.paymentStatus !== 'paid'
  );
  const isCancelled = order?.orderStatus === 'cancelled';
  const isRefunded = order?.paymentStatus === 'refunded' || order?.orderStatus === 'refunded';

  return (
    <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-8">
      {loading ? (
        <>
          <div className="w-20 h-20 mx-auto rounded-full bg-cream flex items-center justify-center text-forest shadow-inner">
            <Loader2 className="w-10 h-10 animate-spin" />
          </div>
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-gold bg-gold/15 px-3 py-1 rounded-full border border-gold/30">
              Checking Order
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-extrabold text-forest">
              Verifying your order with the store…
            </h1>
            <p className="text-slate-600 text-sm max-w-lg mx-auto leading-relaxed">
              Please wait while we confirm the latest payment and order status.
            </p>
          </div>
        </>
      ) : error || !order ? (
        <>
          <div className="w-20 h-20 mx-auto rounded-full bg-amber-100 flex items-center justify-center text-amber-700 shadow-inner">
            <AlertCircle className="w-12 h-12" />
          </div>

          <div className="space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-800 bg-amber-100 px-3 py-1 rounded-full border border-amber-200">
              Order Not Verified
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-extrabold text-forest">
              We could not confirm this order from this link
            </h1>
            <p className="text-slate-600 text-sm max-w-lg mx-auto leading-relaxed">
              {error || 'Please check your Order ID and registered mobile number.'}
            </p>
            {orderId && (
              <p className="text-xs text-slate-500">
                Order Reference: <span className="font-mono font-bold text-forest">{orderId}</span>
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => void loadOrder()}
              className="w-full sm:w-auto bg-forest hover:bg-forest-dark text-cream font-bold px-8 py-3.5 rounded-full text-xs uppercase tracking-wider transition shadow-luxury flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4 text-gold" />
              <span>Check Again</span>
            </button>
            <Link
              to={trackUrl}
              className="w-full sm:w-auto bg-cream border-2 border-forest/30 hover:border-forest text-forest font-bold px-7 py-3 rounded-full text-xs uppercase tracking-wider transition flex items-center justify-center gap-2"
            >
              <Package className="w-4 h-4 text-gold" />
              Track Order
            </Link>
          </div>
        </>
      ) : isCancelled || isRefunded ? (
        <>
          <div className="w-20 h-20 mx-auto rounded-full bg-red-100 flex items-center justify-center text-red-600 shadow-inner">
            <XCircle className="w-12 h-12" />
          </div>

          <div className="space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-red-700 bg-red-50 px-3 py-1 rounded-full border border-red-200">
              {isRefunded ? 'Order Refunded' : 'Order Cancelled'}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-extrabold text-forest">
              {isRefunded ? 'This order has been refunded' : 'This order is no longer active'}
            </h1>
            <p className="text-slate-600 text-sm max-w-lg mx-auto leading-relaxed">
              Order <span className="font-mono font-bold text-forest">{order.orderId}</span> is{' '}
              {isRefunded ? 'marked as refunded' : 'cancelled'}. No payment is due for this order. If you were
              charged, please contact our support team with your Order ID.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              to="/shop"
              className="w-full sm:w-auto bg-forest hover:bg-forest-dark text-cream font-bold px-8 py-3.5 rounded-full text-xs uppercase tracking-wider transition shadow-luxury flex items-center justify-center gap-2"
            >
              Continue Shopping
            </Link>
            <Link
              to={trackUrl}
              className="w-full sm:w-auto bg-cream border-2 border-forest/30 hover:border-forest text-forest font-bold px-7 py-3 rounded-full text-xs uppercase tracking-wider transition flex items-center justify-center gap-2"
            >
              <Package className="w-4 h-4 text-gold" />
              Track Order
            </Link>
          </div>
        </>
      ) : isRailPending ? (
        <>
          <div className="w-20 h-20 mx-auto rounded-full bg-amber-100 flex items-center justify-center text-amber-700 shadow-inner">
            <Clock className="w-12 h-12" />
          </div>

          <div className="space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-800 bg-amber-100 px-3 py-1 rounded-full border border-amber-200">
              Payment Pending Confirmation
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-extrabold text-forest">
              We have not received payment confirmation yet
            </h1>
            <p className="text-slate-600 text-sm max-w-lg mx-auto leading-relaxed">
              Order <span className="font-mono font-bold text-forest">{order.orderId}</span> is registered, but
              the online payment is currently marked as{' '}
              <strong className="capitalize">{order.paymentStatus}</strong>. If money was deducted from your
              account, it will be reconciled automatically once Razorpay confirms the payment. Please do not pay
              again for this same order.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-cream-dark shadow-sm space-y-1 max-w-md mx-auto">
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Your Order Reference ID</p>
            <p className="font-mono text-2xl font-extrabold text-forest tracking-wider bg-cream-light py-2 px-4 rounded-xl border border-cream-dark inline-block">
              {order.orderId}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => void loadOrder()}
              className="w-full sm:w-auto bg-forest hover:bg-forest-dark text-cream font-bold px-8 py-3.5 rounded-full text-xs uppercase tracking-wider transition shadow-luxury flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4 text-gold" />
              <span>Check Payment Status Again</span>
            </button>
            <Link
              to={trackUrl}
              className="w-full sm:w-auto bg-cream border-2 border-forest/30 hover:border-forest text-forest font-bold px-7 py-3 rounded-full text-xs uppercase tracking-wider transition flex items-center justify-center gap-2"
            >
              <Package className="w-4 h-4 text-gold" />
              Track Order Status
            </Link>
          </div>
        </>
      ) : (
        <>
          {/* Confirmed Icon */}
          <div className="w-20 h-20 mx-auto rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 shadow-inner">
            <CheckCircle2 className="w-12 h-12" />
          </div>

          {/* Confirmation text */}
          <div className="space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-gold bg-gold/15 px-3 py-1 rounded-full border border-gold/30">
              {order.paymentMethod === 'cod' ? 'Order Placed — Pay on Delivery' : 'Payment Confirmed'}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-extrabold text-forest">
              Thank You for Choosing Jeevan Shaili Ayurveda!
            </h1>
            <p className="text-slate-600 text-sm max-w-lg mx-auto leading-relaxed">
              {order.paymentMethod === 'cod'
                ? 'Your order for Jeevan Shaili Ayurvedic Dant Manjan has been registered with our Banda, UP team. Please keep the exact amount ready for Cash on Delivery.'
                : 'Your payment has been confirmed and your order for Jeevan Shaili Ayurvedic Dant Manjan is being prepared by our Banda, UP team.'}
            </p>
          </div>

          {/* Order ID Card */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl border border-cream-dark shadow-sm space-y-4 max-w-md mx-auto">
            <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Your Order Reference ID</p>
            <p className="font-mono text-2xl font-extrabold text-forest tracking-wider bg-cream-light py-2 px-4 rounded-xl border border-cream-dark inline-block">
              {order.orderId}
            </p>
            <p className="text-xs text-slate-500">
              Keep this Order ID safe. You can track live parcel dispatch using your Order ID and registered mobile number.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              to={trackUrl}
              className="w-full sm:w-auto bg-forest hover:bg-forest-dark text-cream font-bold px-8 py-3.5 rounded-full text-xs uppercase tracking-wider transition shadow-luxury flex items-center justify-center gap-2"
            >
              <Package className="w-4 h-4 text-gold" />
              <span>Track Order Status</span>
            </Link>

            <Link
              to="/shop"
              className="w-full sm:w-auto bg-cream border-2 border-forest/30 hover:border-forest text-forest font-bold px-7 py-3 rounded-full text-xs uppercase tracking-wider transition flex items-center justify-center"
            >
              Continue Shopping
            </Link>
          </div>
        </>
      )}

      {/* Support Strip */}
      <div className="pt-8 border-t border-cream-dark text-xs text-slate-500 space-y-2">
        <p className="font-bold text-forest">Need assistance with your delivery?</p>
        <div className="flex items-center justify-center gap-6">
          <a href={`tel:${SITE.phone}`} className="hover:text-gold transition flex items-center gap-1 font-semibold">
            <Phone className="w-3.5 h-3.5 text-gold" /> {SITE.phoneDisplay}
          </a>
          <span>•</span>
          <a href={`mailto:${SITE.email}`} className="hover:text-gold transition flex items-center gap-1 font-semibold">
            <Mail className="w-3.5 h-3.5 text-gold" /> {SITE.email}
          </a>
        </div>
      </div>
    </div>
  );
};
