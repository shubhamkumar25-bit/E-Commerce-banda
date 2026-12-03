import React, { useEffect, useState } from 'react';
import { Plus, ExternalLink, Edit, Trash2, X, Upload } from 'lucide-react';
import { api } from '../../services/api';
import { Blog } from '../../types';

export const AdminBlogs: React.FC = () => {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Blog | null>(null);
  const [form, setForm] = useState({
    title: '',
    excerpt: '',
    content: '',
    author: 'Jeevan Shaili Ayurveda Editorial',
    tags: 'Ayurveda, Oral Care',
    image: '',
    isPublished: true
  });
  const [imageFile, setImageFile] = useState<File | null>(null);

  const loadBlogs = () => {
    setLoading(true);
    api.getAdminBlogs()
      .then((data) => {
        setBlogs(data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(loadBlogs, []);

  const openModal = (blog?: Blog) => {
    setEditing(blog || null);
    setImageFile(null);
    setForm(blog ? {
      title: blog.title,
      excerpt: blog.excerpt,
      content: blog.content,
      author: blog.author || 'Jeevan Shaili Ayurveda Editorial',
      tags: Array.isArray(blog.tags) ? blog.tags.join(', ') : '',
      image: blog.image || '',
      isPublished: blog.isPublished
    } : {
      title: '',
      excerpt: '',
      content: '',
      author: 'Jeevan Shaili Ayurveda Editorial',
      tags: 'Ayurveda, Oral Care',
      image: '/images/jeevanshaili.jpeg',
      isPublished: true
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = new FormData();
    data.append('title', form.title.trim());
    data.append('excerpt', form.excerpt.trim());
    data.append('content', form.content.trim());
    data.append('author', form.author.trim());
    data.append('tags', form.tags);
    data.append('isPublished', String(form.isPublished));
    if (imageFile) data.append('image', imageFile);
    else if (form.image.trim()) data.append('image', form.image.trim());

    try {
      if (editing) await api.updateBlog(editing._id, data);
      else await api.createBlog(data);
      setModalOpen(false);
      loadBlogs();
    } catch (err: any) {
      alert(err.message || 'Unable to save article');
    }
  };

  const handleDelete = async (blog: Blog) => {
    if (!window.confirm(`Delete "${blog.title}"?`)) return;
    await api.deleteBlog(blog._id);
    loadBlogs();
  };

  const handleTogglePublish = async (blog: Blog) => {
    await api.toggleBlogPublish(blog._id);
    loadBlogs();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-forest">Ayurvedic Journal &amp; Articles</h1>
          <p className="text-xs text-slate-500">Create and publish educational oral health guides</p>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-forest px-4 py-2.5 text-xs font-bold uppercase text-white hover:bg-forest-dark"
        >
          <Plus className="h-4 w-4 text-gold" /> New Article
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase font-bold text-[10px] tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-6">Article Title</th>
                <th className="py-3 px-6">Author</th>
                <th className="py-3 px-6">Status</th>
                <th className="py-3 px-6">Date</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {loading ? (
                <tr><td colSpan={5} className="py-8 text-center text-slate-400">Loading articles…</td></tr>
              ) : blogs.length === 0 ? (
                <tr><td colSpan={5} className="py-8 text-center text-slate-400">No articles created yet.</td></tr>
              ) : (
                blogs.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50/80 transition">
                    <td className="py-4 px-6 font-bold text-forest text-sm max-w-sm truncate">{b.title}</td>
                    <td className="py-4 px-6 text-slate-600">{b.author}</td>
                    <td className="py-4 px-6">
                      <button
                        type="button"
                        onClick={() => void handleTogglePublish(b)}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          b.isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {b.isPublished ? 'Published' : 'Draft'}
                      </button>
                    </td>
                    <td className="py-4 px-6 text-slate-400">{new Date(b.publishedAt || b.createdAt).toLocaleDateString()}</td>
                    <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                      <a href={`/blog/${b.slug}`} target="_blank" rel="noreferrer" className="p-1.5 text-slate-500 hover:text-forest inline-block" title="Preview">
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button type="button" onClick={() => openModal(b)} className="p-1.5 text-slate-500 hover:text-forest rounded-lg hover:bg-slate-100">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button type="button" onClick={() => void handleDelete(b)} className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="font-serif text-lg font-bold text-forest">{editing ? 'Edit Article' : 'Publish New Article'}</h2>
              <button type="button" onClick={() => setModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div>
              <label className="block font-bold text-forest uppercase mb-1">Article Title *</label>
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-bold text-forest uppercase mb-1">Excerpt *</label>
              <input required value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block font-bold text-forest uppercase mb-1">Full Content *</label>
              <textarea required rows={6} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-forest uppercase mb-1">Author</label>
                <input value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
              <div>
                <label className="block font-bold text-forest uppercase mb-1">Tags (comma-separated)</label>
                <input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200" />
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-forest/30 px-4 py-2 font-bold text-forest">
                <Upload className="w-4 h-4 text-gold" />
                <span>{imageFile ? imageFile.name : 'Upload Cover Image'}</span>
                <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files?.[0] || null)} className="hidden" />
              </label>
              <input value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} placeholder="Or image path" className="flex-1 px-3 py-2 rounded-xl border border-slate-200" />
            </div>
            <label className="flex items-center gap-2 font-bold text-forest cursor-pointer">
              <input type="checkbox" checked={form.isPublished} onChange={(e) => setForm({ ...form, isPublished: e.target.checked })} className="accent-forest" />
              Publish immediately
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-slate-600 font-bold">Cancel</button>
              <button type="submit" className="px-6 py-2.5 rounded-xl bg-forest text-cream font-bold uppercase">Save Article</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
