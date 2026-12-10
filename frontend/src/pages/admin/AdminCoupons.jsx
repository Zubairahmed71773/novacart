import { useState } from 'react';
import toast from 'react-hot-toast';
import { FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi';

import { ErrorBox, Modal, PageLoader } from '../../components/common';
import { adminApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import useFetch from '../../hooks/useFetch';
import { formatDate, formatPrice } from '../../utils/format';
import { AdminHeader } from './AdminLayout';

const EMPTY = { code: '', description: '', discount_type: 'percent', value: '', min_order_amount: 0, max_uses: '', valid_to: '', is_active: true };

/** Discount & coupon management. */
export default function AdminCoupons() {
  const { data, loading, error, reload } = useFetch(() => adminApi.coupons(), []);
  const [editing, setEditing] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    const payload = {
      code: editing.code.toUpperCase().trim(),
      description: editing.description,
      discount_type: editing.discount_type,
      value: editing.value,
      min_order_amount: editing.min_order_amount || 0,
      max_uses: editing.max_uses === '' || editing.max_uses === null ? null : Number(editing.max_uses),
      valid_to: editing.valid_to ? new Date(editing.valid_to).toISOString() : null,
      is_active: editing.is_active,
    };
    try {
      if (editing.id) await adminApi.updateCoupon(editing.id, payload);
      else await adminApi.createCoupon(payload);
      toast.success('Coupon saved');
      setEditing(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete coupon ${c.code}?`)) return;
    await adminApi.deleteCoupon(c.id);
    reload();
  };

  if (loading) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;

  const set = (key) => (e) => setEditing({ ...editing, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  return (
    <>
      <AdminHeader title="Coupons & discounts" subtitle="Create promo codes customers can use at checkout" action={<button type="button" className="btn-primary" onClick={() => setEditing({ ...EMPTY })}><FiPlus /> New coupon</button>} />
      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead><tr><th>Code</th><th>Discount</th><th>Min. order</th><th>Usage</th><th>Expires</th><th>Status</th><th /></tr></thead>
          <tbody>
            {data.map((c) => (
              <tr key={c.id}>
                <td><span className="rounded-lg border border-dashed border-brand-500 px-2 py-1 font-mono font-semibold text-brand-700 dark:text-brand-400">{c.code}</span><span className="mt-1 block text-xs text-stone-500">{c.description}</span></td>
                <td className="font-medium">{c.discount_type === 'percent' ? `${Number(c.value)}%` : formatPrice(c.value)}</td>
                <td>{Number(c.min_order_amount) > 0 ? formatPrice(c.min_order_amount) : '-'}</td>
                <td>{c.used_count}{c.max_uses ? ` / ${c.max_uses}` : ''}</td>
                <td className="text-stone-500">{c.valid_to ? formatDate(c.valid_to) : 'Never'}</td>
                <td><span className={`badge ${c.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-600'}`}>{c.is_active ? 'Active' : 'Inactive'}</span></td>
                <td className="whitespace-nowrap text-right">
                  <button type="button" className="icon-btn" onClick={() => setEditing({ ...c, max_uses: c.max_uses ?? '', valid_to: c.valid_to ? c.valid_to.slice(0, 10) : '' })} aria-label={`Edit ${c.code}`}><FiEdit2 /></button>
                  <button type="button" className="icon-btn text-red-600" onClick={() => remove(c)} aria-label={`Delete ${c.code}`}><FiTrash2 /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? 'Edit coupon' : 'New coupon'}>
        {editing && (
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="cp-code" className="label">Code</label><input id="cp-code" required className="input font-mono uppercase" value={editing.code} onChange={set('code')} /></div>
            <div>
              <label htmlFor="cp-type" className="label">Type</label>
              <select id="cp-type" className="input" value={editing.discount_type} onChange={set('discount_type')}>
                <option value="percent">Percentage (%)</option>
                <option value="fixed">Fixed amount ($)</option>
              </select>
            </div>
            <div><label htmlFor="cp-value" className="label">Value</label><input id="cp-value" required type="number" step="0.01" min="0.01" className="input" value={editing.value} onChange={set('value')} /></div>
            <div><label htmlFor="cp-min" className="label">Minimum order ($)</label><input id="cp-min" type="number" step="0.01" min="0" className="input" value={editing.min_order_amount} onChange={set('min_order_amount')} /></div>
            <div><label htmlFor="cp-max" className="label">Max uses (blank = unlimited)</label><input id="cp-max" type="number" min="1" className="input" value={editing.max_uses} onChange={set('max_uses')} /></div>
            <div><label htmlFor="cp-exp" className="label">Expires on</label><input id="cp-exp" type="date" className="input" value={editing.valid_to} onChange={set('valid_to')} /></div>
            <div className="sm:col-span-2"><label htmlFor="cp-desc" className="label">Description</label><input id="cp-desc" className="input" value={editing.description} onChange={set('description')} /></div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="accent-brand-500" checked={editing.is_active} onChange={set('is_active')} /> Active</label>
            <button type="submit" className="btn-primary sm:col-span-2">Save coupon</button>
          </form>
        )}
      </Modal>
    </>
  );
}
