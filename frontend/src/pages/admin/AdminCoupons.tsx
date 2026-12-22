import React, { useEffect, useState } from 'react';
import { Edit, Plus, Tag, Trash2, X } from 'lucide-react';
import { api } from '../../services/api';
import { Coupon } from '../../types';

export const AdminCoupons: React.FC = () => {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);

  const [form, setForm] = useState({
    code: '',
    type: 'percentage' as 'percentage' | 'fixed',
    value: '10',
    minOrderValue: '199',
    maxDiscount: '',
    usageLimit: '',
    expiryDate: '',
    description: '',
    isActive: true
  });

  const loadCoupons = () => {
    setLoading(true);
    api.getAdminCoupons()
      .then((data) => {
        setCoupons(data || []);
        setError('');
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(loadCoupons, []);

  const openModal = (coupon?: Coupon) => {
    setEditing(coupon || null);
    setForm(coupon ? {
      code: coupon.code,
      type: coupon.type,
      value: String(coupon.value),
      minOrderValue: String(coupon.minOrderValue || 0),
      maxDiscount: coupon.maxDiscount ? String(coupon.maxDiscount) : '',
      usageLimit: coupon.usageLimit ? String(coupon.usageLimit) : '',
      expiryDate: coupon.expiryDate ? coupon.expiryDate.slice(0, 10) : '',
      description: coupon.description || '',
      isActive: coupon.isActive
    } : {
      code: '',
      type: 'percentage',
      value: '10',
      minOrderValue: '199',
      maxDiscount: '',
      usageLimit: '',
      expiryDate: '',
      description: '',
      isActive: true
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const value = Number(form.value);
    if (!Number.isFinite(value) || value <= 0) {
      setError('Discount value must be a positive number.');
      return;
    }
    if (form.type === 'percentage' && value > 100) {
      setError('Percentage discount cannot exceed 100%.');
      return;
    }
    const minOrderValue = Number(form.minOrderValue || 0);
    if (!Number.isFinite(minOrderValue) || minOrderValue < 0) {
      setError('Minimum order value must be zero or more.');
      return;
    }
    if (form.maxDiscount) {
      const maxDiscount = Number(form.maxDiscount);
      if (!Number.isFinite(maxDiscount) || maxDiscount < 0) {
        setError('Maximum discount cap must be zero or more.');
        return;
      }
    }
    if (form.usageLimit) {
      const usageLimit = Number(form.usageLimit);
      if (!Number.isInteger(usageLimit) || usageLimit < 1) {
        setError('Usage limit must be a whole number of 1 or more.');
        return;
      }
    }

    const payload = {
      code: form.code.trim().toUpperCase(),
      type: form.type,
      value,
      minOrderValue,
      maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : undefined,
      usageLimit: form.usageLimit ? Number(form.usageLimit) : undefined,
      expiryDate: form.expiryDate || undefined,
      description: form.description.trim(),
      isActive: form.isActive
    };

    try {
      if (editing) await api.updateCoupon(editing._id, payload);
      else await api.createCoupon(payload);
      setModalOpen(false);
      loadCoupons();
    } catch (err: any) {
      setError(err.message || 'Unable to save coupon');
    }
  };

  const handleDelete = async (coupon: Coupon) => {
    if (!window.confirm(`Delete coupon "${coupon.code}"?`)) return;
    try {
      await api.deleteCoupon(coupon._id);
      loadCoupons();
    } catch (err: any) {
      setError(err.message || 'Unable to delete coupon');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-forest">Discount Coupons &amp; Offers</h1>
          <p className="text-xs text-slate-500">Create, edit, and manage promotional discount codes</p>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-forest px-4 py-2.5 text-xs font-bold uppercase text-white hover:bg-forest-dark"
        >
          <Plus className="h-4 w-4 text-gold" /> Create Coupon
        </button>
      </div>

      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>}

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[10px] tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-6">Coupon Code</th>
                <th className="py-3 px-6">Discount</th>
                <th className="py-3 px-6">Min Order</th>
                <th className="py-3 px-6">Usage</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr><td colSpan={6} className="py-8 text-center text-slate-400">Loading coupons…</td></tr>
              ) : coupons.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-slate-400">No coupons configured.</td></tr>
              ) : (
                coupons.map((cpn) => {
                  const expired = cpn.expiryDate && new Date(cpn.expiryDate) < new Date();
                  return (
                    <tr key={cpn._id} className="hover:bg-slate-50/80 transition">
                      <td className="py-4 px-6">
                        <div className="font-mono font-bold text-forest text-sm flex items-center gap-2">
                          <Tag className="w-4 h-4 text-gold" />
                          <span>{cpn.code}</span>
                        </div>
                        {cpn.description && <p className="text-[11px] text-slate-400 mt-0.5">{cpn.description}</p>}
                      </td>
                      <td className="py-4 px-6 font-bold text-slate-800">
                        {cpn.type === 'percentage' ? `${cpn.value}% OFF` : `₹${cpn.value} FLAT`}
                        {cpn.maxDiscount ? ` (max ₹${cpn.maxDiscount})` : ''}
                      </td>
                      <td className="py-4 px-6 text-slate-600">₹{cpn.minOrderValue || 0}</td>
                      <td className="py-4 px-6 text-slate-600">
                        {cpn.usedCount || 0}{cpn.usageLimit ? ` / ${cpn.usageLimit}` : ''}
                      </td>
                      <td className="py-4 px-6">
                        <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                          !cpn.isActive
                            ? 'bg-slate-200 text-slate-600'
                            : expired
                              ? 'bg-red-100 text-red-700'
                              : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {!cpn.isActive ? 'Inactive' : expired ? 'Expired' : 'Active'}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                        <button type="button" onClick={() => openModal(cpn)} className="p-1.5 text-slate-500 hover:text-forest rounded-lg hover:bg-slate-100">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => void handleDelete(cpn)} className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="font-serif text-lg font-bold text-forest">{editing ? 'Edit Coupon' : 'Create Coupon'}</h2>
              <button type="button" onClick={() => setModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-forest uppercase mb-1">Code *</label>
                <input required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="AYURVEDA50" className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono font-bold uppercase" />
              </div>
              <div>
                <label className="block font-bold text-forest uppercase mb-1">Type *</label>
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as 'percentage' | 'fixed' })} className="w-full px-3 py-2 rounded-xl border border-slate-200 font-bold">
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (₹)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-forest uppercase mb-1">Discount Value *</label>
                <input required type="number" min="1" max={form.type === 'percentage' ? 100 : undefined} step={form.type === 'percentage' ? 1 : '0.01'} value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold text-forest uppercase mb-1">Min Order Value (₹)</label>
                <input type="number" min="0" value={form.minOrderValue} onChange={(e) => setForm({ ...form, minOrderValue: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold text-forest uppercase mb-1">Max Discount Cap (₹)</label>
                <input type="number" min="0" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} placeholder="Optional" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold text-forest uppercase mb-1">Usage Limit</label>
                <input type="number" min="1" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} placeholder="Unlimited" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold text-forest uppercase mb-1">Expiry Date</label>
                <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <label className="flex items-center gap-2 pt-5 font-bold text-forest cursor-pointer">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="accent-forest" />
                Active Coupon
              </label>
              <div className="sm:col-span-2">
                <label className="block font-bold text-forest uppercase mb-1">Description</label>
                <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Shown to shoppers in Special Offers" className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-slate-600 font-bold">Cancel</button>
              <button type="submit" className="px-6 py-2.5 rounded-xl bg-forest text-cream font-bold uppercase">Save Coupon</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
