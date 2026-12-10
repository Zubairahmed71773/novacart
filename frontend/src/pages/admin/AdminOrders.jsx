import { useState } from 'react';
import toast from 'react-hot-toast';
import { FiDownload, FiEye, FiSearch } from 'react-icons/fi';

import { ErrorBox, Img, Modal, Pagination, Spinner } from '../../components/common';
import { adminApi, orderApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import useDebounce from '../../hooks/useDebounce';
import useFetch from '../../hooks/useFetch';
import { formatDate, formatPrice, STATUS_STYLES, statusLabel } from '../../utils/format';
import { AdminHeader } from './AdminLayout';

const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];

export default function AdminOrders() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const debounced = useDebounce(search, 300);
  const { data, loading, error, reload } = useFetch(
    () => adminApi.orders({ status: status || undefined, search: debounced || undefined, page }),
    [status, debounced, page],
  );

  return (
    <>
      <AdminHeader title="Orders" subtitle={`${data?.count ?? '…'} orders`} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input aria-label="Search orders" className="input pl-10" placeholder="Order number, name or email" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <select aria-label="Filter by status" className="input !w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
        </select>
      </div>

      {error && <ErrorBox message={error} onRetry={reload} />}
      <div className="card overflow-x-auto">
        <table className="table-base">
          <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Payment</th><th>Status</th><th className="text-right">Total</th><th /></tr></thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="py-10 text-center"><Spinner /></td></tr>}
            {!loading && data?.results.map((o) => (
              <tr key={o.id}>
                <td className="font-medium">{o.order_number}</td>
                <td><span className="block">{o.full_name}</span><span className="text-xs text-stone-500">{o.email}</span></td>
                <td className="whitespace-nowrap text-stone-500">{formatDate(o.created_at)}</td>
                <td className="text-xs">{o.payment_method.toUpperCase()} · <span className={o.payment_status === 'paid' ? 'text-emerald-600' : 'text-stone-500'}>{o.payment_status}</span></td>
                <td><span className={`badge ${STATUS_STYLES[o.status]}`}>{statusLabel(o.status)}</span></td>
                <td className="text-right font-semibold">{formatPrice(o.total)}</td>
                <td className="text-right"><button type="button" className="icon-btn" onClick={() => setSelected(o)} aria-label={`Open ${o.order_number}`}><FiEye /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={data?.total_pages} onChange={setPage} />

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={selected ? `Order ${selected.order_number}` : ''} wide>
        {selected && (
          <OrderDetail
            order={selected}
            onUpdated={(o) => {
              setSelected(o);
              reload();
            }}
          />
        )}
      </Modal>
    </>
  );
}

function OrderDetail({ order, onUpdated }) {
  const [form, setForm] = useState({ status: order.status, note: '', tracking_number: order.tracking_number || '' });
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await adminApi.updateOrderStatus(order.id, form);
      toast.success('Order updated - customer notified by email & notification');
      onUpdated(updated);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 text-sm sm:grid-cols-2">
        <div className="rounded-xl bg-stone-100 p-4 dark:bg-stone-800">
          <p className="font-semibold">Customer</p>
          <p>{order.full_name}<br />{order.email}<br />{order.phone}</p>
        </div>
        <div className="rounded-xl bg-stone-100 p-4 dark:bg-stone-800">
          <p className="font-semibold">Ship to</p>
          <p>{order.address_line1}{order.address_line2 && `, ${order.address_line2}`}<br />{order.city}, {order.postal_code}, {order.country}</p>
        </div>
      </div>

      <ul className="divide-y divide-stone-100 dark:divide-stone-800">
        {order.items.map((i) => (
          <li key={i.id} className="flex items-center gap-3 py-2 text-sm">
            <Img src={i.product_image} alt="" className="h-10 w-10 rounded-lg object-cover" />
            <span className="flex-1">{i.quantity} × {i.product_name} {i.vendor_name && <span className="text-stone-400">· {i.vendor_name}</span>}</span>
            <span className="font-medium">{formatPrice(i.line_total)}</span>
          </li>
        ))}
        <li className="flex justify-between py-2 text-sm font-semibold"><span>Total {order.coupon_code && `(coupon ${order.coupon_code})`}</span><span>{formatPrice(order.total)}</span></li>
      </ul>
      {order.notes && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">Note: {order.notes}</p>}

      {order.status === 'cancelled' ? (
        <p className="text-sm text-stone-500">This order was cancelled and can no longer be changed.</p>
      ) : (
        <form onSubmit={save} className="grid gap-3 rounded-2xl border border-stone-200 p-4 dark:border-stone-800 sm:grid-cols-2">
          <div>
            <label htmlFor="os-status" className="label">Status</label>
            <select id="os-status" className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="os-track" className="label">Tracking number</label>
            <input id="os-track" className="input" value={form.tracking_number} onChange={(e) => setForm({ ...form, tracking_number: e.target.value })} placeholder="e.g. TCS-123456" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="os-note" className="label">Note for customer (optional)</label>
            <input id="os-note" className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </div>
          <button type="submit" className="btn-primary sm:col-span-2" disabled={saving}>{saving ? 'Updating…' : 'Update order'}</button>
        </form>
      )}

      <div>
        <p className="text-sm font-semibold">History</p>
        <ol className="mt-2 space-y-1 text-sm">
          {order.events.map((e, i) => (
            <li key={i} className="text-stone-600 dark:text-stone-400">
              <span className={`badge mr-2 ${STATUS_STYLES[e.status]}`}>{statusLabel(e.status)}</span>{formatDate(e.created_at, true)} {e.note && `- ${e.note}`}
            </li>
          ))}
        </ol>
      </div>
      <button type="button" className="btn-outline" onClick={() => orderApi.downloadInvoice(order.id, order.order_number).catch(() => toast.error('Download failed'))}>
        <FiDownload /> Download invoice
      </button>
    </div>
  );
}
