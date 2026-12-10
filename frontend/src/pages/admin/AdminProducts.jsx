import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiEdit2, FiPlus, FiSearch, FiTrash2 } from 'react-icons/fi';

import { ErrorBox, Img, Modal, Pagination, Spinner } from '../../components/common';
import { adminApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import useDebounce from '../../hooks/useDebounce';
import useFetch from '../../hooks/useFetch';
import { formatPrice } from '../../utils/format';
import { AdminHeader } from './AdminLayout';

const EMPTY = {
  name: '', brand: '', category: '', vendor: '', price: '', compare_at_price: '', stock: 0, low_stock_threshold: 5,
  image: '', image_urls: '', short_description: '', description: '', tags: '', specifications: '{}', is_active: true, is_featured: false,
};

/** Product management + inventory (stock) management. */
export default function AdminProducts() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const debounced = useDebounce(search, 300);
  const lowStock = params.get('low_stock') === '1';

  const { data, loading, error, reload } = useFetch(
    () => adminApi.products({ search: debounced || undefined, page, low_stock: lowStock ? 1 : undefined, ordering: lowStock ? 'stock' : '-created_at' }),
    [debounced, page, lowStock],
  );
  const { data: categories } = useFetch(() => adminApi.categories(), []);
  const { data: vendors } = useFetch(() => adminApi.vendors(), []);

  const quickStock = async (product, stock) => {
    try {
      await adminApi.updateProduct(product.slug, { stock: Math.max(0, stock) });
      toast.success('Stock updated');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (product) => {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    try {
      const res = await adminApi.deleteProduct(product.slug);
      toast.success(res?.detail || 'Product deleted');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const openEdit = (p) =>
    setEditing({
      ...EMPTY,
      ...p,
      category: p.category?.id || '',
      vendor: p.vendor?.id || '',
      compare_at_price: p.compare_at_price || '',
      tags: (p.tags || []).join(', '),
      image_urls: '',
      specifications: '{}',
      _loadDetail: true,
    });

  return (
    <>
      <AdminHeader
        title="Products & inventory"
        subtitle={`${data?.count ?? '…'} products`}
        action={<button type="button" className="btn-primary" onClick={() => setEditing({ ...EMPTY })}><FiPlus /> Add product</button>}
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input aria-label="Search products" className="input pl-10" placeholder="Search products…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="accent-brand-500" checked={lowStock} onChange={(e) => { setParams(e.target.checked ? { low_stock: '1' } : {}); setPage(1); }} />
          Low stock only
        </label>
      </div>

      {error && <ErrorBox message={error} onRetry={reload} />}
      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr><th>Product</th><th>Category</th><th>Vendor</th><th className="text-right">Price</th><th>Stock</th><th>Status</th><th className="text-right">Actions</th></tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="py-10 text-center"><Spinner /></td></tr>}
            {!loading && data?.results.map((p) => (
              <tr key={p.id}>
                <td>
                  <span className="flex items-center gap-3">
                    <Img src={p.image} alt="" className="h-11 w-11 flex-none rounded-lg object-cover" />
                    <span className="min-w-0">
                      <span className="block max-w-[14rem] truncate font-medium">{p.name}</span>
                      <span className="text-xs text-stone-500">{p.brand}</span>
                    </span>
                  </span>
                </td>
                <td>{p.category?.name}</td>
                <td className="text-stone-500">{p.vendor?.name || '-'}</td>
                <td className="text-right font-medium">{formatPrice(p.price)}</td>
                <td>
                  <span className="flex items-center gap-1">
                    <button type="button" className="icon-btn !h-7 !w-7 text-xs" onClick={() => quickStock(p, p.stock - 1)} aria-label="Decrease stock">−</button>
                    <span className={`w-10 text-center font-semibold ${p.stock === 0 ? 'text-red-600' : p.stock <= 5 ? 'text-amber-600' : ''}`}>{p.stock}</span>
                    <button type="button" className="icon-btn !h-7 !w-7 text-xs" onClick={() => quickStock(p, p.stock + 10)} aria-label="Add 10 to stock">+10</button>
                  </span>
                </td>
                <td>
                  {p.is_featured && <span className="badge mr-1 bg-brand-100 text-brand-800">Featured</span>}
                  {p.stock === 0 && <span className="badge bg-red-100 text-red-700">Out</span>}
                </td>
                <td className="text-right">
                  <button type="button" className="icon-btn" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`}><FiEdit2 /></button>
                  <button type="button" className="icon-btn text-red-600" onClick={() => remove(p)} aria-label={`Delete ${p.name}`}><FiTrash2 /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={data?.total_pages} onChange={setPage} />

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? 'Edit product' : 'New product'} wide>
        {editing && (
          <ProductForm
            initial={editing}
            categories={categories || []}
            vendors={vendors || []}
            onSaved={() => {
              setEditing(null);
              reload();
            }}
          />
        )}
      </Modal>
    </>
  );
}

function ProductForm({ initial, categories, vendors, onSaved }) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  // When editing, fetch full details (description, specs, gallery) once.
  useEffect(() => {
    if (!initial._loadDetail) return;
    adminApi
      .product(initial.slug)
      .then((full) =>
        setForm((f) => ({
          ...f,
          description: full.description,
          specifications: JSON.stringify(full.specifications || {}, null, 2),
          image_urls: (full.images || []).map((i) => i.url).join('\n'),
        })),
      )
      .catch(() => {});
  }, [initial]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    let specifications;
    try {
      specifications = JSON.parse(form.specifications || '{}');
    } catch {
      toast.error('Specifications must be valid JSON, e.g. {"Battery": "40 hours"}');
      return;
    }
    const payload = {
      name: form.name,
      brand: form.brand,
      category: form.category,
      vendor: form.vendor || null,
      price: form.price,
      compare_at_price: form.compare_at_price || null,
      stock: Number(form.stock),
      low_stock_threshold: Number(form.low_stock_threshold),
      image: form.image,
      short_description: form.short_description,
      description: form.description,
      tags: form.tags,
      specifications,
      is_active: form.is_active,
      is_featured: form.is_featured,
      image_urls: form.image_urls.split('\n').map((u) => u.trim()).filter(Boolean),
    };
    setSaving(true);
    try {
      if (form.id) await adminApi.updateProduct(form.slug, payload);
      else await adminApi.createProduct(payload);
      toast.success('Product saved');
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const text = (key, label, { wide, ...props } = {}) => (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={`pf-${key}`} className="label">{label}</label>
      <input id={`pf-${key}`} className="input" value={form[key] ?? ''} onChange={set(key)} {...props} />
    </div>
  );

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      {text('name', 'Product name', { required: true, wide: true })}
      {text('brand', 'Brand')}
      <div>
        <label htmlFor="pf-category" className="label">Category</label>
        <select id="pf-category" required className="input" value={form.category} onChange={set('category')}>
          <option value="">Choose…</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="pf-vendor" className="label">Vendor</label>
        <select id="pf-vendor" className="input" value={form.vendor} onChange={set('vendor')}>
          <option value="">NovaCart (house)</option>
          {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
      </div>
      {text('price', 'Price ($)', { type: 'number', step: '0.01', min: '0.01', required: true })}
      {text('compare_at_price', 'Original price (optional)', { type: 'number', step: '0.01', min: '0' })}
      {text('stock', 'Stock', { type: 'number', min: '0', required: true })}
      {text('low_stock_threshold', 'Low-stock alert at', { type: 'number', min: '0' })}
      {text('image', 'Main image URL', { type: 'url', required: true, wide: true, placeholder: 'https://images.unsplash.com/…' })}
      {form.image && <Img src={form.image} alt="Preview" className="h-28 w-28 rounded-xl object-cover sm:col-span-2" />}
      <div className="sm:col-span-2">
        <label htmlFor="pf-gallery" className="label">Gallery image URLs (one per line)</label>
        <textarea id="pf-gallery" className="input min-h-[4rem] font-mono text-xs" value={form.image_urls} onChange={set('image_urls')} />
      </div>
      {text('short_description', 'Short description', { wide: true, maxLength: 300 })}
      <div className="sm:col-span-2">
        <label htmlFor="pf-desc" className="label">Full description</label>
        <textarea id="pf-desc" className="input min-h-[6rem]" value={form.description} onChange={set('description')} />
      </div>
      {text('tags', 'Tags (comma separated - used by recommendations)', { wide: true, placeholder: 'wireless, audio, premium' })}
      <div className="sm:col-span-2">
        <label htmlFor="pf-specs" className="label">Specifications (JSON)</label>
        <textarea id="pf-specs" className="input min-h-[6rem] font-mono text-xs" value={form.specifications} onChange={set('specifications')} />
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-500" checked={form.is_active} onChange={set('is_active')} /> Visible in store</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-500" checked={form.is_featured} onChange={set('is_featured')} /> Featured</label>
      <button type="submit" className="btn-primary sm:col-span-2" disabled={saving}>{saving ? 'Saving…' : 'Save product'}</button>
    </form>
  );
}
