import React, { useEffect, useState } from 'react';
import {
  Search,
  Filter,
  X,
  RotateCcw,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { api } from '../../services/api';
import { Order, OrderStatus } from '../../types';

// Must stay in sync with ORDER_STATUS_TRANSITIONS in backend/src/routes/admin/orders.ts.
// Terminal states (cancelled / returned / refunded) have no further transitions,
// and `refunded` can only be set through the Process Refund action.
const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  placed: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['out_for_delivery', 'delivered'],
  out_for_delivery: ['delivered'],
  delivered: ['return_requested'],
  return_requested: ['returned', 'delivered'],
  returned: [],
  cancelled: [],
  refunded: []
};

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  placed: 'Order Placed',
  confirmed: 'Order Confirmed',
  processing: 'Processing',
  packed: 'Packed',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  return_requested: 'Return Requested',
  returned: 'Returned',
  refunded: 'Refunded'
};

const nextStatusOptions = (order: Order): OrderStatus[] => {
  const current = order.orderStatus;
  const allowed = (ORDER_STATUS_TRANSITIONS[current] || []).filter(
    (status) => !(status === 'cancelled' && order.paymentStatus === 'paid')
  );
  return [current, ...allowed];
};

export const AdminOrders: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Status update modal state
  const [newStatus, setNewStatus] = useState('');
  const [newPaymentStatus, setNewPaymentStatus] = useState('');
  const [courierName, setCourierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [estimatedDelivery, setEstimatedDelivery] = useState('');
  const [statusNote, setStatusNote] = useState('');

  const loadOrders = (targetPage = page) => {
    setLoading(true);
    const params: Record<string, string> = { page: String(targetPage), limit: '15' };
    if (statusFilter !== 'all') params.status = statusFilter;
    if (searchTerm.trim()) params.search = searchTerm.trim();

    api.getAdminOrders(params)
      .then((data) => {
        setOrders(data.orders || []);
        setPages(Math.max(1, data.pages || 1));
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadOrders(page);
  }, [statusFilter, page]);

  const openOrderModal = (ord: Order) => {
    setSelectedOrder(ord);
    setNewStatus(ord.orderStatus);
    setNewPaymentStatus(ord.paymentStatus);
    setCourierName(ord.courierName || '');
    setTrackingNumber(ord.trackingNumber || '');
    setEstimatedDelivery(ord.estimatedDelivery ? ord.estimatedDelivery.slice(0, 10) : '');
    setStatusNote('');
  };

  const isPaymentEditable =
    selectedOrder?.paymentMethod === 'cod' && selectedOrder?.paymentStatus !== 'refunded';

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    const payload: Record<string, unknown> = {
      orderStatus: newStatus,
      courierName: courierName.trim(),
      trackingNumber: trackingNumber.trim(),
      estimatedDelivery: estimatedDelivery || null,
      note: statusNote.trim() || undefined
    };

    // Online payment status is managed by Razorpay events; COD payment status
    // can only move between pending and paid, and refunded is set by refund processing.
    if (isPaymentEditable && newPaymentStatus !== selectedOrder.paymentStatus) {
      payload.paymentStatus = newPaymentStatus;
    }

    try {
      await api.updateOrderStatus(selectedOrder._id, payload);
      setSelectedOrder(null);
      loadOrders(page);
    } catch (err: any) {
      alert(err.message || 'Failed to update order');
    }
  };

  const handleRefund = async () => {
    if (!selectedOrder) return;
    if (selectedOrder.paymentStatus !== 'paid') {
      alert('Only paid orders can be refunded.');
      return;
    }

    const isCod = selectedOrder.paymentMethod === 'cod';
    const reason = window.prompt('Enter refund reason (optional):');
    if (reason === null) return;

    let confirmManualCodRefund = false;
    if (isCod) {
      const confirmed = window.confirm(
        'Cash on Delivery refund is manual — no money is returned automatically by the website.\n\n' +
        'Have you already returned the cash to the customer? Select OK to record this manual refund. ' +
        'This will mark the order as Refunded and restore stock/coupon usage.'
      );
      if (!confirmed) return;
      confirmManualCodRefund = true;
    } else {
      const confirmed = window.confirm(
        `Process an online refund of ₹${selectedOrder.pricing.total} through Razorpay for order ${selectedOrder.orderId}?`
      );
      if (!confirmed) return;
    }

    try {
      const response = await api.refundOrder(selectedOrder.orderId, reason.trim(), confirmManualCodRefund);
      alert(response?.message || 'Refund processed successfully.');
      setSelectedOrder(null);
      loadOrders(page);
    } catch (err: any) {
      alert(err.message || 'Failed to process refund');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-forest">Customer Orders &amp; Fulfillment</h1>
        <p className="text-xs text-slate-500">Manage order statuses, courier tracking, returns, and refunds</p>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative flex-1 w-full sm:max-w-md flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { setPage(1); loadOrders(1); } }}
              placeholder="Search Order ID, Customer name or Mobile..."
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
            />
          </div>
          <button
            type="button"
            onClick={() => { setPage(1); loadOrders(1); }}
            className="px-4 py-2 rounded-xl bg-forest text-cream text-xs font-bold"
          >
            Search
          </button>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-end text-xs">
          <Filter className="w-4 h-4 text-gold shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => { setPage(1); setStatusFilter(e.target.value); }}
            className="bg-slate-50 border border-slate-200 text-forest text-xs font-bold rounded-xl px-3 py-2 focus:outline-none focus:border-gold"
          >
            <option value="all">All Statuses</option>
            <option value="placed">Order Placed</option>
            <option value="confirmed">Order Confirmed</option>
            <option value="processing">Processing</option>
            <option value="packed">Packed</option>
            <option value="shipped">Shipped</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
            <option value="return_requested">Return Requested</option>
            <option value="returned">Returned</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[10px] tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-6">Order ID</th>
                <th className="py-3 px-6">Customer &amp; Mobile</th>
                <th className="py-3 px-6">City / State</th>
                <th className="py-3 px-6">Payment</th>
                <th className="py-3 px-6">Amount</th>
                <th className="py-3 px-6">Order Status</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr><td colSpan={7} className="text-center py-10 text-slate-400">Loading orders…</td></tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-slate-400">
                    No orders matching your criteria found.
                  </td>
                </tr>
              ) : (
                orders.map((ord) => (
                  <tr key={ord._id} className="hover:bg-slate-50/80 transition">
                    <td className="py-4 px-6 font-mono font-bold text-forest">{ord.orderId}</td>
                    <td className="py-4 px-6">
                      <p className="font-bold text-slate-800">{ord.customer.name}</p>
                      <p className="text-[11px] text-slate-400">{ord.customer.mobile}</p>
                    </td>
                    <td className="py-4 px-6 text-slate-600">{ord.shippingAddress.city}, {ord.shippingAddress.state}</td>
                    <td className="py-4 px-6">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        ord.paymentStatus === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {ord.paymentMethod.toUpperCase()} ({ord.paymentStatus})
                      </span>
                    </td>
                    <td className="py-4 px-6 font-extrabold text-forest">₹{ord.pricing.total}</td>
                    <td className="py-4 px-6">
                      <span className="capitalize font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-full text-[11px]">
                        {ord.orderStatus.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => openOrderModal(ord)}
                        className="bg-forest text-cream font-bold px-3 py-1.5 rounded-lg text-xs hover:bg-forest-dark transition shadow-sm"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {pages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Page {page} of {pages}</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 flex items-center gap-1">
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 flex items-center gap-1">
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Order Details & Status Update Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Manage Order</span>
                <h3 className="font-mono font-bold text-lg text-forest">{selectedOrder.orderId}</h3>
              </div>
              <button type="button" onClick={() => setSelectedOrder(null)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
              <div>
                <p className="font-bold text-forest uppercase text-[10px]">Customer Details</p>
                <p className="font-semibold text-slate-800 mt-1">{selectedOrder.customer.name}</p>
                <p className="text-slate-600">{selectedOrder.customer.mobile}</p>
                {selectedOrder.customer.email && <p className="text-slate-500">{selectedOrder.customer.email}</p>}
              </div>

              <div>
                <p className="font-bold text-forest uppercase text-[10px]">Shipping Address</p>
                <p className="text-slate-700 mt-1">
                  {selectedOrder.shippingAddress.house}, {selectedOrder.shippingAddress.street}<br />
                  {selectedOrder.shippingAddress.landmark ? `${selectedOrder.shippingAddress.landmark}, ` : ''}
                  {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} - {selectedOrder.shippingAddress.pincode}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-bold text-forest uppercase text-xs">Ordered Products</p>
              <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl p-3">
                {selectedOrder.items.map((it, idx) => (
                  <div key={idx} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-slate-800">{it.name}</p>
                      <p className="text-[10px] text-slate-400">Qty: {it.quantity} • {it.volume}</p>
                    </div>
                    <span className="font-extrabold text-forest">₹{(it.salePrice || it.price) * it.quantity}</span>
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={handleUpdateStatus} className="space-y-4 pt-2 border-t border-slate-100 text-xs">
              <h4 className="font-bold text-forest uppercase tracking-wider">Update Status, Tracking &amp; Delivery</h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Order Status</label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold font-bold"
                  >
                    {nextStatusOptions(selectedOrder).map((status) => (
                      <option key={status} value={status}>
                        {ORDER_STATUS_LABELS[status]}
                        {status === selectedOrder.orderStatus ? ' (Current)' : ''}
                      </option>
                    ))}
                  </select>
                  {nextStatusOptions(selectedOrder).length <= 1 && (
                    <p className="mt-1 text-[10px] text-slate-500">
                      This order is in a final state. Refunds are recorded with the Process Refund action.
                    </p>
                  )}
                  {selectedOrder.orderStatus !== 'refunded' && ORDER_STATUS_TRANSITIONS[selectedOrder.orderStatus]?.includes('cancelled') && selectedOrder.paymentStatus === 'paid' && (
                    <p className="mt-1 text-[10px] text-amber-700">
                      Paid orders cannot be cancelled directly — process a refund instead.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Payment Status</label>
                  {isPaymentEditable ? (
                    <select
                      value={newPaymentStatus}
                      onChange={(e) => setNewPaymentStatus(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold font-bold"
                    >
                      {Array.from(new Set([selectedOrder.paymentStatus, 'pending', 'paid'])).map((status) => (
                        <option key={status} value={status}>
                          {status === 'paid' ? 'Paid' : status === 'pending' ? 'Pending' : status}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="w-full px-3 py-2 bg-slate-100 rounded-xl border border-slate-200 font-bold capitalize text-slate-600">
                      {selectedOrder.paymentStatus}
                      <span className="ml-2 text-[10px] font-semibold normal-case text-slate-500">
                        {selectedOrder.paymentMethod === 'razorpay'
                          ? '(managed automatically by Razorpay)'
                          : '(locked after refund)'}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Courier Partner</label>
                  <input
                    type="text"
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    placeholder="e.g. India Post, Delhivery, DTDC"
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Tracking / AWB Number</label>
                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="e.g. AWB129482910"
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Estimated Delivery Date</label>
                  <input
                    type="date"
                    value={estimatedDelivery}
                    onChange={(e) => setEstimatedDelivery(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Status Update Note</label>
                  <input
                    type="text"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    placeholder="Visible in order tracking timeline"
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                {selectedOrder.paymentStatus === 'paid' && (
                  <button
                    type="button"
                    onClick={() => void handleRefund()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-50 text-red-700 border border-red-200 font-bold hover:bg-red-100 transition"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {selectedOrder.paymentMethod === 'cod' ? 'Record Manual COD Refund' : 'Process Razorpay Refund'}
                  </button>
                )}

                <div className="flex gap-3 ml-auto">
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="px-5 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-forest hover:bg-forest-dark text-cream font-bold px-6 py-2.5 rounded-xl uppercase tracking-wider transition shadow"
                  >
                    Save Status Update
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
