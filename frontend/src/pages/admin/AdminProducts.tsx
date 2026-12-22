import React, { useEffect, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  X,
  Upload,
  Power,
  RefreshCw,
  Star,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { api, resolveImageUrl, resolveProductImage } from '../../services/api';
import { Product, Category, ProductImageAsset } from '../../types';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const AdminProducts: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    category: '',
    price: '',
    salePrice: '',
    volume: '100 g',
    stock: '0',
    sku: '',
    shortDescription: '',
    description: '',
    howToUse: 'Follow the directions printed on the product packaging.',
    storage: '',
    manufacturingInfo: 'JEEVAN SHAILI PVT. LTD., Bangalipura, Banda, UP - 210001',
    expiryInfo: '',
    tags: '',
    isFeatured: false,
    isBestSeller: false,
    isActive: true,
    imageUrl: ''
  });

  const [imageAssets, setImageAssets] = useState<ProductImageAsset[]>([]);
  const [sessionUploadedIds, setSessionUploadedIds] = useState<string[]>([]);
  const [pendingPreviews, setPendingPreviews] = useState<string[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const replaceIndexRef = useRef<number | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const loadData = (targetPage = page, term = searchTerm) => {
    setLoading(true);
    const params: Record<string, string> = { page: String(targetPage), limit: '20' };
    if (term) params.search = term;

    Promise.all([api.getAdminProducts(params), api.getAdminCategories()])
      .then(([prodData, catData]) => {
        const serverPages = Math.max(1, prodData.pages || 1);
        if (targetPage > serverPages) {
          setPage(serverPages);
          return;
        }
        setProducts(prodData.products || []);
        setTotal(prodData.total ?? (prodData.products || []).length);
        setPages(serverPages);
        setCategories(catData || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  // Debounce search typing so the server-side query only runs after a short pause
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    loadData(page, searchTerm);
  }, [page, searchTerm]);

  const cleanupPendingPreviews = (urls: string[]) => {
    urls.forEach((u) => {
      if (u.startsWith('blob:')) URL.revokeObjectURL(u);
    });
  };

  const resetUploadUiState = () => {
    cleanupPendingPreviews(pendingPreviews);
    setPendingPreviews([]);
    setUploadingImages(false);
    setUploadProgress(0);
    setUploadError(null);
    setUploadNotice(null);
    replaceIndexRef.current = null;
  };

  const openCreateModal = () => {
    resetUploadUiState();
    setEditingProduct(null);
    setImageAssets([]);
    setSessionUploadedIds([]);
    setFormData({
      name: '',
      category: categories[0]?._id || '',
      price: '',
      salePrice: '',
      volume: '100 g',
      stock: '50',
      sku: '',
      shortDescription: '',
      description: '',
      howToUse: 'Follow the directions printed on the product packaging.',
      storage: 'Store in a cool, dry place.',
      manufacturingInfo: 'JEEVAN SHAILI PVT. LTD., Bangalipura, Banda, UP - 210001',
      expiryInfo: 'Best before 24 months from manufacturing date.',
      tags: 'ayurvedic, dant manjan',
      isFeatured: false,
      isBestSeller: false,
      isActive: true,
      imageUrl: ''
    });
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    resetUploadUiState();
    setEditingProduct(p);
    setSessionUploadedIds([]);

    let initialAssets: ProductImageAsset[] = [];
    if (Array.isArray(p.imageAssets) && p.imageAssets.length > 0) {
      initialAssets = p.imageAssets.map((a) => ({ url: a.url, publicId: a.publicId || '' }));
    } else if (Array.isArray(p.images) && p.images.length > 0) {
      initialAssets = p.images.map((url, idx) => ({
        url,
        publicId: idx === 0 ? (p.cloudinaryPublicId || '') : ''
      }));
    } else if (p.image) {
      initialAssets = [{ url: p.image, publicId: p.cloudinaryPublicId || '' }];
    }

    setImageAssets(initialAssets);
    const catId = typeof p.category === 'object' ? p.category._id : p.category;
    setFormData({
      name: p.name,
      category: catId || categories[0]?._id || '',
      price: String(p.price),
      salePrice: p.salePrice ? String(p.salePrice) : '',
      volume: p.volume || '100 g',
      stock: String(p.stock),
      sku: p.sku || '',
      shortDescription: p.shortDescription || '',
      description: p.description || '',
      howToUse: p.howToUse || '',
      storage: p.storage || '',
      manufacturingInfo: p.manufacturingInfo || '',
      expiryInfo: p.expiryInfo || '',
      tags: Array.isArray(p.tags) ? p.tags.join(', ') : '',
      isFeatured: p.isFeatured || false,
      isBestSeller: p.isBestSeller || false,
      isActive: p.isActive !== undefined ? p.isActive : true,
      imageUrl: ''
    });
    setModalOpen(true);
  };

  const handleCloseModal = async () => {
    // Delete any images uploaded during this unsaved modal session
    if (sessionUploadedIds.length > 0) {
      await Promise.allSettled(sessionUploadedIds.map((pid) => api.deleteUploadedProductImage(pid)));
    }
    resetUploadUiState();
    setSessionUploadedIds([]);
    setModalOpen(false);
  };

  const validateFiles = (files: File[]): string | null => {
    for (const file of files) {
      if (!ALLOWED_TYPES.has((file.type || '').toLowerCase())) {
        return `"${file.name}" is not supported. Only JPEG, JPG, PNG, and WebP images are allowed.`;
      }
      if (file.size > MAX_IMAGE_SIZE_BYTES) {
        return `"${file.name}" exceeds the 5 MB size limit.`;
      }
    }
    return null;
  };

  const handleUploadFiles = async (files: File[], replaceIndex: number | null = null) => {
    if (files.length === 0) return;

    const validationError = validateFiles(files);
    if (validationError) {
      setUploadError(validationError);
      setUploadNotice(null);
      return;
    }

    const tempUrls = files.map((file) => URL.createObjectURL(file));
    setPendingPreviews(tempUrls);
    setUploadingImages(true);
    setUploadProgress(5);
    setUploadError(null);
    setUploadNotice(null);

    try {
      const result = await api.uploadProductImages(files, (pct) => setUploadProgress(pct));
      const uploadedList: ProductImageAsset[] = result.images?.length
        ? result.images
        : [{ url: result.url, publicId: result.publicId }];

      const uploadedIds = uploadedList.map((i) => i.publicId).filter((id): id is string => Boolean(id));
      setSessionUploadedIds((prev) => [...prev, ...uploadedIds]);

      if (replaceIndex !== null && uploadedList[0]) {
        const previousAsset = imageAssets[replaceIndex];
        setImageAssets((prev) => prev.map((item, idx) => (idx === replaceIndex ? uploadedList[0] : item)));
        // If replacing an image that was just uploaded in this session (not yet saved to DB), remove it immediately
        if (previousAsset?.publicId && sessionUploadedIds.includes(previousAsset.publicId)) {
          void api.deleteUploadedProductImage(previousAsset.publicId).catch(() => {});
          setSessionUploadedIds((prev) => prev.filter((id) => id !== previousAsset.publicId));
        }
        setUploadNotice('Replacement image uploaded to Cloudinary.');
      } else {
        setImageAssets((prev) => [...prev, ...uploadedList]);
        setUploadNotice(`${uploadedList.length} image(s) uploaded permanently to Cloudinary.`);
      }
    } catch (err: any) {
      setUploadError(err?.message || 'Failed to upload image to Cloudinary.');
    } finally {
      cleanupPendingPreviews(tempUrls);
      setPendingPreviews([]);
      setUploadingImages(false);
      setUploadProgress(0);
    }
  };

  const handleRemoveImage = async (index: number) => {
    const target = imageAssets[index];
    setImageAssets((prev) => prev.filter((_, idx) => idx !== index));
    if (target?.publicId && sessionUploadedIds.includes(target.publicId)) {
      await api.deleteUploadedProductImage(target.publicId).catch(() => {});
      setSessionUploadedIds((prev) => prev.filter((id) => id !== target.publicId));
    }
  };

  const handleMakePrimary = (index: number) => {
    if (index === 0) return;
    setImageAssets((prev) => {
      const selected = prev[index];
      if (!selected) return prev;
      return [selected, ...prev.filter((_, idx) => idx !== index)];
    });
  };

  const handleAddExternalUrl = () => {
    const trimmed = formData.imageUrl.trim();
    if (!trimmed) return;
    if (trimmed.startsWith('blob:') || trimmed.startsWith('data:') || trimmed.startsWith('file:')) {
      setUploadError('Temporary local or blob URLs cannot be saved. Please upload an image file or enter an HTTPS image URL.');
      return;
    }
    setUploadError(null);
    setImageAssets((prev) => [...prev, { url: trimmed, publicId: '' }]);
    setFormData((prev) => ({ ...prev, imageUrl: '' }));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingImages) {
      setUploadError('Please wait for image upload to finish before saving.');
      return;
    }

    const manualUrl = formData.imageUrl.trim();
    if (manualUrl && (manualUrl.startsWith('blob:') || manualUrl.startsWith('data:') || manualUrl.startsWith('file:'))) {
      setUploadError('Temporary blob or local browser paths cannot be saved.');
      return;
    }

    const finalAssets = manualUrl
      ? [...imageAssets, { url: manualUrl, publicId: '' }]
      : imageAssets;

    setSaving(true);
    setUploadError(null);

    const dataToSend = new FormData();
    dataToSend.append('name', formData.name.trim());
    dataToSend.append('category', formData.category);
    dataToSend.append('price', formData.price);
    dataToSend.append('salePrice', formData.salePrice ? formData.salePrice : '');
    dataToSend.append('volume', formData.volume.trim());
    dataToSend.append('stock', formData.stock);
    dataToSend.append('sku', formData.sku.trim());
    dataToSend.append('shortDescription', formData.shortDescription.trim());
    dataToSend.append('description', formData.description.trim());
    dataToSend.append('howToUse', formData.howToUse.trim());
    dataToSend.append('storage', formData.storage.trim());
    dataToSend.append('manufacturingInfo', formData.manufacturingInfo.trim());
    dataToSend.append('expiryInfo', formData.expiryInfo.trim());
    dataToSend.append('tags', formData.tags);
    dataToSend.append('isFeatured', String(formData.isFeatured));
    dataToSend.append('isBestSeller', String(formData.isBestSeller));
    dataToSend.append('isActive', String(formData.isActive));
    dataToSend.append('imageAssets', JSON.stringify(finalAssets));
    dataToSend.append('keepImages', JSON.stringify(finalAssets.map((item) => item.url)));
    dataToSend.append('image', finalAssets[0]?.url || '');
    dataToSend.append('cloudinaryPublicId', finalAssets[0]?.publicId || '');

    try {
      if (editingProduct) {
        await api.updateProduct(editingProduct._id, dataToSend);
      } else {
        await api.createProduct(dataToSend);
      }
      setSessionUploadedIds([]);
      resetUploadUiState();
      setModalOpen(false);
      loadData();
    } catch (err: any) {
      setUploadError(err.message || 'Error saving product');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (prod: Product) => {
    try {
      await api.toggleProductStatus(prod._id);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to toggle product status');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) return;
    try {
      await api.deleteProduct(id);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to delete');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-forest">Product &amp; Inventory Management</h1>
          <p className="text-xs text-slate-500">Add, edit, upload permanent Cloudinary images, and manage inventory</p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="bg-forest hover:bg-forest-dark text-cream font-bold px-4 py-2.5 rounded-xl text-xs uppercase tracking-wider transition shadow flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-gold" />
          <span>Add New Product</span>
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search products by name or SKU..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
          />
        </div>
        <span className="text-xs font-bold text-slate-500">
          {total} product(s){searchTerm ? ` matching "${searchTerm}"` : ''} • Page {page} of {pages}
        </span>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[10px] tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-6">Product</th>
                <th className="py-3 px-6">Price</th>
                <th className="py-3 px-6">Stock</th>
                <th className="py-3 px-6">Badges</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr><td colSpan={6} className="py-8 text-center text-slate-400">Loading products…</td></tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    {searchTerm ? `No products match "${searchTerm}".` : 'No products added yet.'}
                  </td>
                </tr>
              ) : products.map((prod) => (
                <tr key={prod._id} className="hover:bg-slate-50/80 transition">
                  <td className="py-4 px-6 flex items-center gap-3">
                    <img
                      src={resolveProductImage(prod.slug, prod.images, prod.name, prod.image)}
                      alt={prod.name}
                      className="w-12 h-12 object-contain p-1 bg-cream-light rounded-xl border border-cream-dark shrink-0"
                    />
                    <div>
                      <p className="font-bold text-forest text-sm line-clamp-1">{prod.name}</p>
                      <p className="text-[11px] text-slate-400">Vol: {prod.volume} • SKU: {prod.sku || 'N/A'}</p>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className="font-extrabold text-forest">
                      {prod.price > 0 ? `₹${prod.salePrice || prod.price}` : 'Not configured'}
                    </span>
                    {prod.salePrice && prod.salePrice < prod.price && (
                      <span className="ml-1.5 text-[11px] text-slate-400 line-through">₹{prod.price}</span>
                    )}
                  </td>
                  <td className="py-4 px-6">
                    <span className={`px-2.5 py-1 rounded-full font-bold text-[11px] ${
                      prod.stock === 0 ? 'bg-red-100 text-red-700' : prod.stock <= 10 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-50 text-emerald-700'
                    }`}>
                      {prod.stock} units
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex gap-1.5 flex-wrap">
                      {prod.isFeatured && (
                        <span className="bg-gold/20 text-gold-dark px-2 py-0.5 rounded text-[10px] font-bold">Featured</span>
                      )}
                      {prod.isBestSeller && (
                        <span className="bg-forest/10 text-forest px-2 py-0.5 rounded text-[10px] font-bold">Best Seller</span>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <button
                      type="button"
                      onClick={() => void handleToggleStatus(prod)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                        prod.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      <Power className="w-3 h-3" />
                      {prod.isActive ? 'Active' : 'Draft'}
                    </button>
                  </td>
                  <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEditModal(prod)}
                      className="p-1.5 text-slate-500 hover:text-forest hover:bg-slate-100 rounded-lg transition"
                      title="Edit Product"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(prod._id, prod.name)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                      title="Delete Product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              Showing {products.length} of {total} products
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage(page - 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={page >= pages || loading}
                onClick={() => setPage(page + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40 flex items-center gap-1"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-serif font-bold text-lg text-forest">
                {editingProduct ? 'Edit Product' : 'Add New Ayurvedic Product'}
              </h3>
              <button type="button" onClick={() => void handleCloseModal()} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-forest uppercase mb-1">Product Title *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Category *</label>
                  <select
                    required
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold font-bold"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>{c.nameEnglish || c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Volume / Packaging</label>
                  <input
                    type="text"
                    value={formData.volume}
                    onChange={(e) => setFormData({ ...formData, volume: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Regular Price / MRP (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Sale Discounted Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.salePrice}
                    onChange={(e) => setFormData({ ...formData, salePrice: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Available Stock (Units) *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">SKU</label>
                  <input
                    type="text"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    placeholder="e.g. JS-DM-100"
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                  />
                </div>

                {/* Cloudinary Permanent Product Image Upload & Gallery */}
                <div className="sm:col-span-2 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block font-bold text-forest uppercase">Product Images (Cloudinary Storage)</label>
                    <span className="text-[11px] text-slate-500">JPEG, JPG, PNG, WebP • Max 5 MB each</span>
                  </div>

                  {uploadError && (
                    <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-red-700 font-semibold">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{uploadError}</span>
                    </div>
                  )}

                  {uploadNotice && (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-800 font-semibold">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{uploadNotice}</span>
                    </div>
                  )}

                  {/* Image Gallery Previews + Uploading Previews */}
                  {(imageAssets.length > 0 || pendingPreviews.length > 0) && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {imageAssets.map((asset, i) => (
                        <div key={`${asset.url}-${i}`} className="relative rounded-xl border border-slate-200 bg-white p-2 space-y-1.5 shadow-sm">
                          <div className="relative aspect-square rounded-lg bg-cream-light overflow-hidden flex items-center justify-center">
                            <img src={resolveImageUrl(asset.url)} alt={`Product ${i + 1}`} className="w-full h-full object-contain" />
                            {i === 0 && (
                              <span className="absolute left-1.5 top-1.5 rounded-full bg-forest px-2 py-0.5 text-[9px] font-bold text-white uppercase">
                                Primary
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleRemoveImage(i)}
                              className="absolute right-1.5 top-1.5 bg-red-600 hover:bg-red-700 text-white rounded-full p-1 shadow"
                              title="Remove image"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                replaceIndexRef.current = i;
                                replaceInputRef.current?.click();
                              }}
                              disabled={uploadingImages}
                              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-semibold text-forest hover:bg-slate-50"
                            >
                              <RefreshCw className="w-3 h-3" /> Replace
                            </button>
                            {i > 0 && (
                              <button
                                type="button"
                                onClick={() => handleMakePrimary(i)}
                                className="inline-flex items-center justify-center rounded-lg border border-gold/40 bg-gold/10 px-2 py-1 text-[10px] font-semibold text-forest hover:bg-gold/20"
                                title="Set as primary image"
                              >
                                <Star className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}

                      {pendingPreviews.map((previewUrl, idx) => (
                        <div key={`pending-${idx}`} className="relative rounded-xl border border-gold/60 bg-white p-2 space-y-1.5 shadow-sm">
                          <div className="relative aspect-square rounded-lg bg-cream-light overflow-hidden flex items-center justify-center">
                            <img src={previewUrl} alt="Uploading preview" className="w-full h-full object-contain opacity-65" />
                            <div className="absolute inset-0 bg-forest-dark/45 flex flex-col items-center justify-center text-white">
                              <Loader2 className="w-5 h-5 animate-spin mb-1" />
                              <span className="text-[10px] font-bold">{uploadProgress}%</span>
                            </div>
                          </div>
                          <p className="text-center text-[10px] font-semibold text-slate-500">Uploading…</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {uploadingImages && (
                    <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="bg-forest h-1.5 transition-all duration-200"
                        style={{ width: `${Math.max(8, uploadProgress)}%` }}
                      />
                    </div>
                  )}

                  <input
                    ref={replaceInputRef}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      const idx = replaceIndexRef.current;
                      replaceIndexRef.current = null;
                      e.target.value = '';
                      if (files.length > 0 && idx !== null) {
                        void handleUploadFiles([files[0]], idx);
                      }
                    }}
                  />

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <label className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-forest/30 bg-white px-4 py-2.5 font-bold text-forest hover:bg-beige-light transition shrink-0 ${uploadingImages ? 'opacity-60 pointer-events-none' : ''}`}>
                      {uploadingImages ? <Loader2 className="w-4 h-4 animate-spin text-gold" /> : <Upload className="w-4 h-4 text-gold" />}
                      <span>{uploadingImages ? `Uploading (${uploadProgress}%)…` : 'Upload Image File(s)'}</span>
                      <input
                        type="file"
                        multiple
                        accept="image/jpeg,image/jpg,image/png,image/webp"
                        disabled={uploadingImages}
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []);
                          e.target.value = '';
                          if (files.length > 0) {
                            void handleUploadFiles(files, null);
                          }
                        }}
                        className="hidden"
                      />
                    </label>
                    <div className="flex flex-1 gap-2">
                      <input
                        type="text"
                        value={formData.imageUrl}
                        onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                        placeholder="Optional external HTTPS image URL"
                        className="flex-1 px-3 py-2 bg-white rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                      />
                      <button
                        type="button"
                        onClick={handleAddExternalUrl}
                        disabled={!formData.imageUrl.trim()}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-bold text-forest hover:bg-slate-100 disabled:opacity-40"
                      >
                        Add URL
                      </button>
                    </div>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-forest uppercase mb-1">Short Description *</label>
                  <input
                    type="text"
                    required
                    value={formData.shortDescription}
                    onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-forest uppercase mb-1">Full Description *</label>
                  <textarea
                    rows={3}
                    required
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">How to Use</label>
                  <input
                    type="text"
                    value={formData.howToUse}
                    onChange={(e) => setFormData({ ...formData, howToUse: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-forest uppercase mb-1">Tags (comma-separated)</label>
                  <input
                    type="text"
                    value={formData.tags}
                    onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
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
                    <span className="font-bold text-forest">Mark as Featured</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isBestSeller}
                      onChange={(e) => setFormData({ ...formData, isBestSeller: e.target.checked })}
                      className="accent-forest"
                    />
                    <span className="font-bold text-forest">Mark as Best Seller</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      className="accent-forest"
                    />
                    <span className="font-bold text-forest">Active for Sale</span>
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
                  disabled={saving || uploadingImages}
                  className="bg-forest hover:bg-forest-dark text-cream font-bold px-6 py-2.5 rounded-xl uppercase tracking-wider transition shadow disabled:opacity-50"
                >
                  {saving ? 'Saving…' : uploadingImages ? 'Uploading Image…' : editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
