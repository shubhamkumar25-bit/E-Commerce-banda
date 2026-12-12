import React, { useEffect, useState } from 'react';
import {
  Plus,
  Edit,
  Trash2,
  X,
  Upload,
  Star,
  Power,
  AlertCircle,
  CheckCircle2,
  Loader2,
  UserRound,
  RefreshCw
} from 'lucide-react';
import { api, resolveImageUrl } from '../../services/api';
import { LeadershipProfile, LeadershipProfileType } from '../../types';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const PROFILE_TYPE_LABELS: Record<LeadershipProfileType, string> = {
  founder: 'Founder',
  'co-founder': 'Co-founder',
  partner: 'Partner',
  'team-member': 'Team Member'
};

export const AdminLeadership: React.FC = () => {
  const [profiles, setProfiles] = useState<LeadershipProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<LeadershipProfile | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    designation: '',
    profileType: 'founder' as LeadershipProfileType,
    biography: '',
    image: '',
    cloudinaryPublicId: '',
    linkedin: '',
    instagram: '',
    facebook: '',
    website: '',
    isFeatured: false,
    displayOrder: '0',
    isActive: true
  });

  const [sessionUploadedId, setSessionUploadedId] = useState<string>('');
  const [pendingPreview, setPendingPreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const loadProfiles = () => {
    setLoading(true);
    api.getAdminLeadershipProfiles()
      .then((data) => {
        setProfiles(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    loadProfiles();
  }, []);

  const clearPreview = (url: string | null) => {
    if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
  };

  const resetUploadState = () => {
    clearPreview(pendingPreview);
    setPendingPreview(null);
    setUploadingImage(false);
    setUploadProgress(0);
    setFormError(null);
    setUploadNotice(null);
  };

  const openCreateModal = () => {
    resetUploadState();
    setEditingProfile(null);
    setSessionUploadedId('');
    setFormData({
      name: '',
      designation: '',
      profileType: 'founder',
      biography: '',
      image: '',
      cloudinaryPublicId: '',
      linkedin: '',
      instagram: '',
      facebook: '',
      website: '',
      isFeatured: true,
      displayOrder: String(profiles.length),
      isActive: true
    });
    setModalOpen(true);
  };

  const openEditModal = (p: LeadershipProfile) => {
    resetUploadState();
    setEditingProfile(p);
    setSessionUploadedId('');
    setFormData({
      name: p.name,
      designation: p.designation,
      profileType: p.profileType || 'team-member',
      biography: p.biography || '',
      image: p.image || '',
      cloudinaryPublicId: p.cloudinaryPublicId || '',
      linkedin: p.socialLinks?.linkedin || '',
      instagram: p.socialLinks?.instagram || '',
      facebook: p.socialLinks?.facebook || '',
      website: p.socialLinks?.website || '',
      isFeatured: Boolean(p.isFeatured),
      displayOrder: String(p.displayOrder ?? 0),
      isActive: p.isActive !== undefined ? p.isActive : true
    });
    setModalOpen(true);
  };

  const handleCloseModal = async () => {
    if (sessionUploadedId) {
      await api.deleteUploadedLeadershipImage(sessionUploadedId).catch(() => {});
    }
    resetUploadState();
    setSessionUploadedId('');
    setModalOpen(false);
  };

  const handleUploadFile = async (file: File) => {
    if (!ALLOWED_TYPES.has((file.type || '').toLowerCase())) {
      setFormError(`"${file.name}" is not supported. Use JPEG, JPG, PNG, or WebP.`);
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setFormError(`"${file.name}" exceeds the 5 MB limit.`);
      return;
    }

    const blobPreview = URL.createObjectURL(file);
    setPendingPreview(blobPreview);
    setUploadingImage(true);
    setUploadProgress(5);
    setFormError(null);
    setUploadNotice(null);

    try {
      const result = await api.uploadLeadershipImage(file, (pct) => setUploadProgress(pct));
      const oldSessionPid = sessionUploadedId;
      setSessionUploadedId(result.publicId);
      setFormData((prev) => ({
        ...prev,
        image: result.url,
        cloudinaryPublicId: result.publicId
      }));
      if (oldSessionPid && oldSessionPid !== result.publicId) {
        void api.deleteUploadedLeadershipImage(oldSessionPid).catch(() => {});
      }
      setUploadNotice('Portrait uploaded to Cloudinary.');
    } catch (err: any) {
      setFormError(err?.message || 'Portrait upload failed.');
    } finally {
      clearPreview(blobPreview);
      setPendingPreview(null);
      setUploadingImage(false);
      setUploadProgress(0);
    }
  };

  const handleRemoveImage = async () => {
    if (sessionUploadedId) {
      await api.deleteUploadedLeadershipImage(sessionUploadedId).catch(() => {});
      setSessionUploadedId('');
    }
    setFormData((prev) => ({ ...prev, image: '', cloudinaryPublicId: '' }));
    setUploadNotice(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingImage) {
      setFormError('Please wait for the portrait upload to finish before saving.');
      return;
    }
    if (formData.image && (formData.image.startsWith('blob:') || formData.image.startsWith('data:'))) {
      setFormError('Temporary local previews cannot be saved.');
      return;
    }

    setSaving(true);
    setFormError(null);

    const payload = {
      name: formData.name.trim(),
      designation: formData.designation.trim(),
      profileType: formData.profileType,
      biography: formData.biography.trim(),
      image: formData.image.trim(),
      cloudinaryPublicId: formData.cloudinaryPublicId.trim(),
      socialLinks: {
        linkedin: formData.linkedin.trim(),
        instagram: formData.instagram.trim(),
        facebook: formData.facebook.trim(),
        website: formData.website.trim()
      },
      isFeatured: formData.isFeatured,
      displayOrder: Math.max(0, Number(formData.displayOrder || 0)),
      isActive: formData.isActive
    };

    try {
      if (editingProfile) {
        await api.updateLeadershipProfile(editingProfile._id, payload);
      } else {
        await api.createLeadershipProfile(payload);
      }
      setSessionUploadedId('');
      resetUploadState();
      setModalOpen(false);
      loadProfiles();
    } catch (err: any) {
      setFormError(err?.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (profile: LeadershipProfile) => {
    try {
      await api.updateLeadershipProfile(profile._id, { isActive: !profile.isActive });
      loadProfiles();
    } catch (err: any) {
      alert(err?.message || 'Failed to update status');
    }
  };

  const handleToggleFeatured = async (profile: LeadershipProfile) => {
    try {
      await api.updateLeadershipProfile(profile._id, { isFeatured: !profile.isFeatured });
      loadProfiles();
    } catch (err: any) {
      alert(err?.message || 'Failed to update featured flag');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete leadership profile for "${name}"?`)) return;
    try {
      await api.deleteLeadershipProfile(id);
      loadProfiles();
    } catch (err: any) {
      alert(err?.message || 'Failed to delete profile');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-forest">Leadership &amp; Partners</h1>
          <p className="text-xs text-slate-500">
            Manage founder, co-founder, business partner, and key team profiles displayed on your storefront
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="bg-forest hover:bg-forest-dark text-cream font-bold px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider transition shadow flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-gold" />
          <span>Add Profile</span>
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-slate-400">Loading leadership profiles…</div>
        ) : profiles.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-full bg-cream flex items-center justify-center text-forest">
              <UserRound className="w-6 h-6 text-gold" />
            </div>
            <h2 className="font-serif text-lg font-bold text-forest">No profiles added yet</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Add your founder, co-founders, business partners, and team members here. No placeholder names or photos are displayed to customers until you add real profiles.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[10px] tracking-wider border-b border-slate-100">
                <tr>
                  <th className="py-3 px-6">Member</th>
                  <th className="py-3 px-6">Type</th>
                  <th className="py-3 px-6">Order</th>
                  <th className="py-3 px-6">Featured</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {profiles.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/80 transition">
                    <td className="py-4 px-6 flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl border border-cream-dark bg-cream-light overflow-hidden shrink-0 flex items-center justify-center">
                        {p.image ? (
                          <img src={resolveImageUrl(p.image)} alt={p.name} className="w-full h-full object-cover object-top" />
                        ) : (
                          <UserRound className="w-5 h-5 text-sage" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-forest text-sm truncate">{p.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{p.designation}</p>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        p.profileType === 'founder'
                          ? 'bg-gold/25 text-forest-dark'
                          : 'bg-forest/10 text-forest'
                      }`}>
                        {PROFILE_TYPE_LABELS[p.profileType] || p.profileType}
                      </span>
                    </td>
                    <td className="py-4 px-6 font-bold text-slate-600">{p.displayOrder ?? 0}</td>
                    <td className="py-4 px-6">
                      <button
                        type="button"
                        onClick={() => void handleToggleFeatured(p)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                          p.isFeatured ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        <Star className={`w-3 h-3 ${p.isFeatured ? 'fill-amber-600 text-amber-600' : ''}`} />
                        {p.isFeatured ? 'Featured' : 'Standard'}
                      </button>
                    </td>
                    <td className="py-4 px-6">
                      <button
                        type="button"
                        onClick={() => void handleToggleActive(p)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                          p.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        <Power className="w-3 h-3" />
                        {p.isActive ? 'Active' : 'Hidden'}
                      </button>
                    </td>
                    <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditModal(p)}
                        className="p-1.5 text-slate-500 hover:text-forest hover:bg-slate-100 rounded-lg transition"
                        title="Edit Profile"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(p._id, p.name)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                        title="Delete Profile"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Leadership Profile Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-serif font-bold text-lg text-forest">
                {editingProfile ? 'Edit Leadership / Partner Profile' : 'Add Leadership / Partner Profile'}
              </h3>
              <button type="button" onClick={() => void handleCloseModal()} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {formError && (
                <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-red-700 font-semibold">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {uploadNotice && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800 font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{uploadNotice}</span>
                </div>
              )}

              {/* Portrait Upload Section */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-bold text-forest uppercase">Profile Photograph (Cloudinary)</label>
                  <span className="text-[11px] text-slate-500">JPEG, JPG, PNG, WebP • Max 5 MB</span>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="relative w-28 h-32 rounded-2xl border border-slate-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
                    {pendingPreview ? (
                      <>
                        <img src={pendingPreview} alt="Uploading preview" className="w-full h-full object-cover object-top opacity-60" />
                        <div className="absolute inset-0 bg-forest-dark/45 flex flex-col items-center justify-center text-white">
                          <Loader2 className="w-5 h-5 animate-spin mb-1" />
                          <span className="text-[10px] font-bold">{uploadProgress}%</span>
                        </div>
                      </>
                    ) : formData.image ? (
                      <>
                        <img src={resolveImageUrl(formData.image)} alt={formData.name || 'Portrait preview'} className="w-full h-full object-cover object-top" />
                        <button
                          type="button"
                          onClick={() => void handleRemoveImage()}
                          className="absolute right-1.5 top-1.5 rounded-full bg-red-600 p-1 text-white shadow hover:bg-red-700"
                          title="Remove portrait"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </>
                    ) : (
                      <div className="text-center text-slate-400 px-2">
                        <UserRound className="w-7 h-7 mx-auto mb-1" />
                        <span className="text-[10px]">No photo</span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-2 w-full">
                    <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-forest/30 bg-white px-4 py-2.5 font-bold text-forest hover:bg-beige-light transition ${uploadingImage ? 'opacity-60 pointer-events-none' : ''}`}>
                      {uploadingImage ? (
                        <Loader2 className="w-4 h-4 animate-spin text-gold" />
                      ) : formData.image ? (
                        <RefreshCw className="w-4 h-4 text-gold" />
                      ) : (
                        <Upload className="w-4 h-4 text-gold" />
                      )}
                      <span>
                        {uploadingImage
                          ? `Uploading (${uploadProgress}%)…`
                          : formData.image
                            ? 'Replace Portrait'
                            : 'Upload Portrait'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        disabled={uploadingImage}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) void handleUploadFile(file);
                        }}
                        className="hidden"
                      />
                    </label>
                    <p className="text-[11px] text-slate-500">
                      Portraits are saved permanently in Cloudinary (`leadership/`) and framed with top focus so faces remain centered.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Enter full name"
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Profile Type *</label>
                  <select
                    value={formData.profileType}
                    onChange={(e) => setFormData({ ...formData, profileType: e.target.value as LeadershipProfileType })}
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold font-bold"
                  >
                    <option value="founder">Founder</option>
                    <option value="co-founder">Co-founder</option>
                    <option value="partner">Partner</option>
                    <option value="team-member">Team Member</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Designation / Title *</label>
                  <input
                    type="text"
                    required
                    value={formData.designation}
                    onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                    placeholder="e.g. Founder & Managing Director"
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Display Order</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.displayOrder}
                    onChange={(e) => setFormData({ ...formData, displayOrder: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold font-bold"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-forest uppercase mb-1">Short Biography *</label>
                  <textarea
                    rows={4}
                    required
                    maxLength={1500}
                    value={formData.biography}
                    onChange={(e) => setFormData({ ...formData, biography: e.target.value })}
                    placeholder="Write an authentic biography highlighting role, background, and contribution to Jeevan Shaili Ayurveda."
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">LinkedIn URL (Optional)</label>
                  <input
                    type="url"
                    value={formData.linkedin}
                    onChange={(e) => setFormData({ ...formData, linkedin: e.target.value })}
                    placeholder="https://linkedin.com/in/..."
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Instagram URL (Optional)</label>
                  <input
                    type="url"
                    value={formData.instagram}
                    onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                    placeholder="https://instagram.com/..."
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Facebook URL (Optional)</label>
                  <input
                    type="url"
                    value={formData.facebook}
                    onChange={(e) => setFormData({ ...formData, facebook: e.target.value })}
                    placeholder="https://facebook.com/..."
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Website URL (Optional)</label>
                  <input
                    type="url"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                  />
                </div>

                <div className="sm:col-span-2 flex flex-wrap items-center gap-6 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isFeatured}
                      onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                      className="accent-forest"
                    />
                    <span className="font-bold text-forest">Featured Profile</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="accent-forest"
                    />
                    <span className="font-bold text-forest">Visible on Website</span>
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => void handleCloseModal()}
                  className="px-5 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="bg-forest hover:bg-forest-dark text-cream font-bold px-6 py-2.5 rounded-xl uppercase tracking-wider transition shadow disabled:opacity-50"
                >
                  {saving ? 'Saving…' : uploadingImage ? 'Uploading Portrait…' : editingProfile ? 'Save Changes' : 'Save Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
