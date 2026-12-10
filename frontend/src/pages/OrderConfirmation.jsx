import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiCheck, FiDownload, FiPackage } from 'react-icons/fi';

import { ErrorBox, Img, Page, PageLoader, Seo } from '../components/common';
import { orderApi } from '../api/services';
import useFetch from '../hooks/useFetch';
import { formatDate, formatPrice } from '../utils/format';

export default function OrderConfirmation() {
  const { id } = useParams();
  const { data: order, loading, error } = useFetch(() => orderApi.get(id), [id]);

  if (loading) return <PageLoader />;
  if (error) return <div className="container-x py-20"><ErrorBox message={error} /></div>;

  const download = () => orderApi.downloadInvoice(order.id, order.order_number).catch(() => toast.error('Could not download invoice'));

  return (
    <Page className="container-x max-w-3xl py-14">
      <Seo title="Order confirmed" />
      <div className="text-center">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 12 }}
          className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald-500 text-4xl text-white shadow-xl shadow-emerald-500/30"
        >
          <FiCheck />
        </motion.div>
        <h1 className="mt-6 font-display text-4xl font-semibold">Thank you for your order!</h1>
        <p className="mt-3 text-stone-500">
          Order <strong className="text-stone-900 dark:text-white">{order.order_number}</strong> was placed on {formatDate(order.created_at, true)}.
          A confirmation email is on its way to {order.email}.
        </p>
      </div>

      <div className="card mt-10 p-6">
        <ul className="divide-y divide-stone-100 dark:divide-stone-800">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center gap-4 py-3">
              <Img src={item.product_image} alt={item.product_name} className="h-16 w-16 rounded-xl object-cover" />
              <div className="flex-1">
                <p className="font-medium">{item.product_name}</p>
                <p className="text-sm text-stone-500">Qty {item.quantity}{item.vendor_name && ` · Sold by ${item.vendor_name}`}</p>
              </div>
              <p className="font-semibold">{formatPrice(item.line_total)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-stone-100 pt-4 text-sm dark:border-stone-800">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
          {Number(order.discount) > 0 && <div className="flex justify-between text-emerald-600"><dt>Discount ({order.coupon_code})</dt><dd>-{formatPrice(order.discount)}</dd></div>}
          <div className="flex justify-between"><dt>Shipping</dt><dd>{Number(order.shipping_fee) === 0 ? 'Free' : formatPrice(order.shipping_fee)}</dd></div>
          <div className="flex justify-between"><dt>Tax</dt><dd>{formatPrice(order.tax)}</dd></div>
          <div className="flex justify-between text-lg font-semibold"><dt>Total</dt><dd>{formatPrice(order.total)}</dd></div>
        </dl>
        <div className="mt-6 grid gap-4 rounded-2xl bg-stone-100 p-4 text-sm dark:bg-stone-800/60 sm:grid-cols-2">
          <div>
            <p className="font-semibold">Shipping to</p>
            <p className="text-stone-600 dark:text-stone-400">{order.full_name}<br />{order.address_line1}<br />{order.city}, {order.postal_code}, {order.country}</p>
          </div>
          <div>
            <p className="font-semibold">Payment</p>
            <p className="text-stone-600 dark:text-stone-400">{order.payment_method_display} · {order.payment_status}</p>
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to={`/orders/${order.id}`} className="btn-primary"><FiPackage /> Track order</Link>
        <button type="button" onClick={download} className="btn-outline"><FiDownload /> Download invoice (PDF)</button>
        <Link to="/home" className="btn-ghost">Continue shopping</Link>
      </div>
    </Page>
  );
}
