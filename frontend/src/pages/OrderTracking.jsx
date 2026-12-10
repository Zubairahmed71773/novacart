import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiCheck, FiDownload, FiPackage, FiSearch, FiX } from 'react-icons/fi';

import { ErrorBox, Img, Page, PageLoader, Seo } from '../components/common';
import { orderApi } from '../api/services';
import { getErrorMessage } from '../api/client';
import useFetch from '../hooks/useFetch';
import { formatDate, formatPrice, ORDER_STEPS, STATUS_STYLES, statusLabel } from '../utils/format';

/**
 * /orders/:id  -> tracking for a logged-in customer's order
 * /track       -> public lookup with order number + email
 */
export default function OrderTracking() {
  const { id } = useParams();
  return id ? <MyOrder id={id} /> : <PublicLookup />;
}

function MyOrder({ id }) {
  const { data: order, loading, error, setData } = useFetch(() => orderApi.get(id), [id]);
  if (loading) return <PageLoader />;
  if (error) return <div className="container-x py-20"><ErrorBox message={error} /></div>;

  const cancel = async () => {
    if (!window.confirm('Cancel this order? Items will be returned to stock.')) return;
    try {
      setData(await orderApi.cancel(order.id));
      toast.success('Order cancelled');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <Page className="container-x max-w-4xl py-10">
      <Seo title={`Order ${order.order_number}`} />
      <Link to="/orders" className="text-sm text-stone-500 hover:text-stone-900 dark:hover:text-white">← Back to orders</Link>
      <TrackingView order={order}>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => orderApi.downloadInvoice(order.id, order.order_number).catch(() => toast.error('Could not download invoice'))} className="btn-outline">
            <FiDownload /> Invoice (PDF)
          </button>
          {order.can_cancel && <button type="button" onClick={cancel} className="btn-ghost text-red-600"><FiX /> Cancel order</button>}
        </div>
      </TrackingView>
    </Page>
  );
}

function PublicLookup() {
  const [form, setForm] = useState({ number: '', email: '' });
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      setOrder(await orderApi.track(form.number.trim(), form.email.trim()));
    } catch (err) {
      setOrder(null);
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Page className="container-x max-w-4xl py-14">
      <Seo title="Track your order" description="Track any NovaCart order with your order number and email." />
      <div className="text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-brand-50 text-2xl text-brand-600 dark:bg-stone-900"><FiPackage /></span>
        <h1 className="mt-5 section-title">Track your order</h1>
        <p className="mt-2 text-stone-500">Enter the order number from your confirmation email.</p>
      </div>
      <form onSubmit={submit} className="card mx-auto mt-8 grid max-w-2xl gap-3 p-4 sm:grid-cols-[1fr_1fr_auto]">
        <label className="sr-only" htmlFor="order-number">Order number</label>
        <input id="order-number" required className="input" placeholder="LC-261205-ABC123" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} />
        <label className="sr-only" htmlFor="order-email">Email</label>
        <input id="order-email" required type="email" className="input" placeholder="you@email.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <button type="submit" className="btn-primary" disabled={loading}><FiSearch /> Track</button>
      </form>
      {order && <TrackingView order={order} />}
    </Page>
  );
}

function TrackingView({ order, children }) {
  const cancelled = order.status === 'cancelled';
  const current = ORDER_STEPS.indexOf(order.status);

  return (
    <div className="mt-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-stone-500">Order</p>
          <h1 className="font-display text-3xl font-semibold">{order.order_number}</h1>
          <p className="text-sm text-stone-500">Placed {formatDate(order.created_at, true)}</p>
        </div>
        <span className={`badge px-4 py-1.5 text-sm ${STATUS_STYLES[order.status]}`}>{statusLabel(order.status)}</span>
      </div>

      {/* Progress steps */}
      {!cancelled && (
        <div className="card p-6">
          <ol className="grid grid-cols-6 gap-2">
            {ORDER_STEPS.map((step, i) => {
              const done = i <= current;
              return (
                <li key={step} className="relative flex flex-col items-center text-center">
                  {i > 0 && (
                    <div className="absolute right-1/2 top-4 h-0.5 w-full bg-stone-200 dark:bg-stone-800">
                      <motion.div className="h-full bg-brand-500" initial={{ width: 0 }} animate={{ width: done ? '100%' : 0 }} transition={{ delay: i * 0.15, duration: 0.4 }} />
                    </div>
                  )}
                  <motion.span
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: i * 0.15 }}
                    className={`relative z-10 grid h-8 w-8 place-items-center rounded-full text-sm ${done ? 'bg-brand-500 text-white' : 'bg-stone-200 text-stone-500 dark:bg-stone-800'}`}
                  >
                    {done ? <FiCheck /> : i + 1}
                  </motion.span>
                  <span className={`mt-2 hidden text-xs sm:block ${done ? 'font-semibold' : 'text-stone-400'}`}>{statusLabel(step)}</span>
                </li>
              );
            })}
          </ol>
          {order.tracking_number && <p className="mt-6 text-center text-sm">Courier tracking number: <strong>{order.tracking_number}</strong></p>}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-[1fr_18rem]">
        <div className="card p-6">
          <h2 className="font-semibold">Timeline</h2>
          <ol className="mt-5 space-y-5 border-l-2 border-stone-200 pl-6 dark:border-stone-800">
            {[...order.events].reverse().map((e, i) => (
              <li key={i} className="relative">
                <span className={`absolute -left-[1.95rem] top-1 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-stone-900 ${i === 0 ? 'bg-brand-500' : 'bg-stone-300 dark:bg-stone-700'}`} />
                <p className="text-sm font-semibold">{statusLabel(e.status)}</p>
                {e.note && <p className="text-sm text-stone-600 dark:text-stone-400">{e.note}</p>}
                <p className="text-xs text-stone-400">{formatDate(e.created_at, true)}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="card space-y-3 p-6 text-sm">
          <h2 className="font-semibold">Summary</h2>
          {order.items.map((i) => (
            <div key={i.id} className="flex items-center gap-3">
              <Img src={i.product_image} alt="" className="h-10 w-10 rounded-lg object-cover" />
              <span className="flex-1 truncate">{i.quantity} × {i.product_name}</span>
            </div>
          ))}
          <div className="flex justify-between border-t border-stone-100 pt-3 font-semibold dark:border-stone-800">
            <span>Total</span><span>{formatPrice(order.total)}</span>
          </div>
          <p className="text-stone-500">{order.payment_method_display} · {order.payment_status}</p>
        </div>
      </div>
      {children}
    </div>
  );
}
