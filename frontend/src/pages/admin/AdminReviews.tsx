import React, { useCallback, useEffect, useState } from 'react';
import { Check, Star, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { Review } from '../../types';

export const AdminReviews: React.FC = () => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setReviews(await api.getAdminReviews());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reviews.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const handleApprove = async (review: Review) => {
    setActionError('');
    try {
      await api.approveReview(review._id);
      await loadReviews();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to approve review.');
    }
  };

  const handleDelete = async (review: Review) => {
    if (!window.confirm('Delete this customer review?')) return;
    setActionError('');
    try {
      await api.deleteReview(review._id);
      await loadReviews();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to delete review.');
    }
  };

  return (
    <section className="space-y-6">
      <header>
        <h1 className="font-serif text-2xl font-bold text-forest">Customer Review Moderation</h1>
        <p className="text-xs text-slate-500">Only verified-purchase reviews can be approved for publication.</p>
      </header>

      {(error || actionError) && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {actionError || error}
        </p>
      )}

      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
        {loading ? (
          <p className="p-8 text-sm text-slate-500">Loading reviews…</p>
        ) : reviews.length === 0 ? (
          <p className="p-8 text-sm text-slate-500">No customer reviews have been submitted.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-6 py-3">Product</th>
                  <th className="px-6 py-3">Review</th>
                  <th className="px-6 py-3">Verification</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reviews.map((review) => (
                  <tr key={review._id} className="align-top">
                    <td className="px-6 py-4 font-semibold text-slate-800">{review.customerName}</td>
                    <td className="px-6 py-4 text-forest">
                      {typeof review.product === 'string' ? 'Product' : review.product.name}
                    </td>
                    <td className="max-w-sm px-6 py-4 text-slate-600">
                      <span className="mb-1 flex items-center gap-1 text-amber-500">
                        <Star className="h-3.5 w-3.5 fill-current" /> {review.rating}/5
                      </span>
                      {review.comment}
                    </td>
                    <td className="px-6 py-4">{review.isVerifiedPurchase ? 'Verified purchase' : 'Not verified'}</td>
                    <td className="px-6 py-4">{review.isApproved ? 'Published' : 'Pending'}</td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        {!review.isApproved && review.isVerifiedPurchase && (
                          <button
                            type="button"
                            onClick={() => void handleApprove(review)}
                            className="inline-flex items-center gap-1 rounded-lg bg-forest px-3 py-2 font-bold text-white"
                          >
                            <Check className="h-3.5 w-3.5" /> Approve
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDelete(review)}
                          aria-label={`Delete review from ${review.customerName}`}
                          className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
