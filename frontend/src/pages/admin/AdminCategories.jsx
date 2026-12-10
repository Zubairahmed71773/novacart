import { useState } from 'react';
import toast from 'react-hot-toast';
import { FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi';

import { ErrorBox, Img, Modal, PageLoader } from '../../components/common';
import { adminApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import useFetch from '../../hooks/useFetch';
import { AdminHeader } from './AdminLayout';

const EMPTY = { name: '', description: '', image: '', is_active: true };

export default function AdminCategories() {
  const { data, loading, error, reload } = useFetch(() => adminApi.categories(), []);
  const [editing, setEditing] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    const payload = { name: editing.name, description: editing.description, image: editing.image, is_active: editing.is_active };
    try {
      if (editing.slug) await adminApi.updateCategory(editing.slug, payload);
      else await adminApi.createCategory(payload);
      toast.success('Category saved');
      setEditing(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete "${c.name}"?`)) return;
    try {
      await adminApi.deleteCategory(c.slug);
      toast.success('Category deleted');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  return (
    <>
      <AdminHeader title="Categories" subtitle={`${data.length} categories`} action={<button type="button" className="btn-primary" onClick={() => setEditing({ ...EMPTY })}><FiPlus /> Add category</button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.map((c) => (
          <div key={c.id} className="card overflow-hidden">
            <Img src={c.image} alt={c.name} className="h-32 w-full object-cover" />
            <div className="flex items-start justify-between gap-3 p-4">
              <div>
                <p className="font-semibold">{c.name} {!c.is_active && <span className="badge ml-1 bg-stone-200 text-stone-600">Hidden</span>}</p>
                <p className="text-sm text-stone-500">{c.product_count} products</p>
              </div>
              <div className="flex">
                <button type="button" className="icon-btn" onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`}><FiEdit2 /></button>
                <button type="button" className="icon-btn text-red-600" onClick={() => remove(c)} aria-label={`Delete ${c.name}`}><FiTrash2 /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.slug ? 'Edit category' : 'New category'}>
        {editing && (
          <form onSubmit={save} className="space-y-4">
            <div><label htmlFor="cat-name" className="label">Name</label><input id="cat-name" required className="input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
            <div><label htmlFor="cat-desc" className="label">Description</label><textarea id="cat-desc" className="input" value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></div>
            <div><label htmlFor="cat-img" className="label">Image URL</label><input id="cat-img" type="url" className="input" value={editing.image} onChange={(e) => setEditing({ ...editing, image: e.target.value })} /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-500" checked={editing.is_active} onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })} /> Visible in store</label>
            <button type="submit" className="btn-primary w-full">Save category</button>
          </form>
        )}
      </Modal>
    </>
  );
}
