import React, { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  X,
  Upload,
  Power
} from 'lucide-react';
import { api, resolveImageUrl, resolveProductImage } from '../../services/api';
import { Product, Category } from '../../types';

export const AdminProducts: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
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
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const loadData = () => {
    setLoading(true);
    Promise.all([api.getAdminProducts({ limit: '100' }), api.getAdminCategories()])
      .then(([prodData, catData]) => {
        setProducts(prodData.products || []);
        setCategories(catData || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingProduct(null);
    setExistingImages([]);
    setSelectedFiles([]);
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
      imageUrl: '/images/jeevan-shaili-product.jpeg'
    });
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setExistingImages(p.images || []);
    setSelectedFiles([]);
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

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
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

    if (editingProduct) {
      const keepList = formData.imageUrl.trim()
        ? [...existingImages, formData.imageUrl.trim()]
        : existingImages;
      dataToSend.append('keepImages', JSON.stringify(keepList));
    } else if (formData.imageUrl.trim()) {
      dataToSend.append('imageUrl', formData.imageUrl.trim());
    }

    for (const file of selectedFiles) {
      dataToSend.append('images', file);
    }

    try {
      if (editingProduct) {
        await api.updateProduct(editingProduct._id, dataToSend);
      } else {
        await api.createProduct(dataToSend);
      }
      setModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Error saving product');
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

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.sku && p.sku.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-forest">Product &amp; Inventory Management</h1>
          <p className="text-xs text-slate-500">Add, edit, upload images, and manage inventory</p>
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
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search products by name or SKU..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
          />
        </div>
        <span className="text-xs font-bold text-slate-500">
          Showing {filtered.length} product(s)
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
              ) : filtered.map((prod) => (
                <tr key={prod._id} className="hover:bg-slate-50/80 transition">
                  <td className="py-4 px-6 flex items-center gap-3">
                    <img
                      src={resolveProductImage(prod.slug, prod.images, prod.name)}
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
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-serif font-bold text-lg text-forest">
                {editingProduct ? 'Edit Product' : 'Add New Ayurvedic Product'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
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

                {/* Product Images Upload & Existing Preview */}
                <div className="sm:col-span-2 space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <label className="block font-bold text-forest uppercase">Product Images</label>
                  {existingImages.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {existingImages.map((img, i) => (
                        <div key={i} className="relative w-16 h-16 rounded-xl border border-slate-200 bg-white p-1">
                          <img src={resolveImageUrl(img)} alt="" className="w-full h-full object-contain" />
                          <button
                            type="button"
                            onClick={() => setExistingImages((prev) => prev.filter((_, idx) => idx !== i))}
                            className="absolute -top-1.5 -right-1.5 bg-red-600 text-white rounded-full p-0.5"
                            title="Remove image"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-forest/30 bg-white px-4 py-2 font-bold text-forest hover:bg-beige-light">
                      <Upload className="w-4 h-4 text-gold" />
                      <span>{selectedFiles.length > 0 ? `${selectedFiles.length} file(s) chosen` : 'Upload Image Files'}</span>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="text"
                      value={formData.imageUrl}
                      onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                      placeholder="Or add image URL / path (e.g. /images/jeevan-shaili-product.jpeg)"
                      className="flex-1 px-3 py-2 bg-white rounded-xl border border-slate-200 focus:outline-none focus:border-gold"
                    />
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
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-forest hover:bg-forest-dark text-cream font-bold px-6 py-2.5 rounded-xl uppercase tracking-wider transition shadow disabled:opacity-50"
                >
                  {saving ? 'Saving…' : editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
