import React, { useEffect, useState } from 'react';
import { Users, Search, Eye, X } from 'lucide-react';
import { api } from '../../services/api';
import { Order } from '../../types';

export const AdminCustomers: React.FC = () => {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const loadCustomers = (q = search) => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (q.trim()) params.search = q.trim();
    api.getAdminCustomers(params)
      .then((data) => {
        setCustomers(data.customers || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    loadCustomers('');
  }, []);

  const viewOrders = async (c: any) => {
    setSelectedCustomer(c);
    setOrdersLoading(true);
    try {
      const orders = await api.getAdminCustomerOrders(c.mobile);
      setCustomerOrders(orders || []);
    } catch {
      setCustomerOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-forest">Customer Directory</h1>
        <p className="text-xs text-slate-500">View registered accounts, guest buyers, and order history</p>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex gap-2 max-w-lg">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadCustomers(search)}
            placeholder="Search by name, mobile, or email..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
          />
        </div>
        <button type="button" onClick={() => loadCustomers(search)} className="px-4 py-2 rounded-xl bg-forest text-cream text-xs font-bold">
          Search
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[10px] tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-6">Customer</th>
                <th className="py-3 px-6">Mobile &amp; Email</th>
                <th className="py-3 px-6">City / State</th>
                <th className="py-3 px-6">Account</th>
                <th className="py-3 px-6">Orders</th>
                <th className="py-3 px-6 text-right">Total Spent</th>
                <th className="py-3 px-6 text-right">History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr><td colSpan={7} className="py-8 text-center text-slate-400">Loading customers…</td></tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No customer records found.
                  </td>
                </tr>
              ) : (
                customers.map((c, i) => (
                  <tr key={i} className="hover:bg-slate-50/80 transition">
                    <td className="py-4 px-6 font-bold text-forest flex items-center gap-2">
                      <Users className="w-4 h-4 text-gold shrink-0" />
                      <span>{c.name}</span>
                    </td>
                    <td className="py-4 px-6 text-slate-600">
                      <p>{c.mobile}</p>
                      {c.email && <p className="text-[11px] text-slate-400">{c.email}</p>}
                    </td>
                    <td className="py-4 px-6 text-slate-600">{c.city}{c.state ? `, ${c.state}` : ''}</td>
                    <td className="py-4 px-6">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        c.isRegistered ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {c.isRegistered ? 'Registered' : 'Guest'}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className="bg-forest/10 text-forest px-2.5 py-0.5 rounded-full font-bold text-[11px]">
                        {c.totalOrders} order(s)
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right font-extrabold text-forest">
                      ₹{(c.totalSpent || 0).toLocaleString()}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => void viewOrders(c)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-forest hover:bg-slate-100"
                        title="View customer orders"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-xl w-full max-h-[85vh] overflow-y-auto shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-serif text-lg font-bold text-forest">{selectedCustomer.name}</h3>
                <p className="text-slate-500">{selectedCustomer.mobile} {selectedCustomer.email ? `• ${selectedCustomer.email}` : ''}</p>
              </div>
              <button type="button" onClick={() => setSelectedCustomer(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            {ordersLoading ? (
              <p className="py-6 text-slate-400">Loading order history…</p>
            ) : customerOrders.length === 0 ? (
              <p className="py-6 text-slate-400">No orders placed by this customer yet.</p>
            ) : (
              <div className="space-y-3">
                {customerOrders.map((ord) => (
                  <div key={ord._id} className="rounded-2xl border border-slate-200 p-4 flex items-center justify-between">
                    <div>
                      <p className="font-mono font-bold text-forest">{ord.orderId}</p>
                      <p className="text-[11px] text-slate-500">
                        {new Date(ord.createdAt).toLocaleDateString()} • {ord.items.length} item(s) • {ord.paymentMethod.toUpperCase()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-extrabold text-forest">₹{ord.pricing.total}</p>
                      <span className="capitalize text-[10px] font-bold text-slate-600">{ord.orderStatus.replace(/_/g, ' ')}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
