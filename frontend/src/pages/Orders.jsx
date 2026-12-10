import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiChevronRight, FiPackage } from 'react-icons/fi';

import { EmptyState, ErrorBox, Img, Page, Pagination, Seo, Skeleton } from '../components/common';
import { orderApi } from '../api/services';
import useFetch from '../hooks/useFetch';
import { formatDate, formatPrice, STATUS_STYLES, statusLabel } from '../utils/format';
import useT from '../i18n/useT';

const FILTERS = ['', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'];

/** Order history. */
export default function Orders() {
  const t = useT();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(() => orderApi.list({ status: status || undefined, page }), [status, page]);

  return (
    <Page className="container-x max-w-4xl py-10">
      <Seo title={t('orders')} />
      <h1 className="section-title">{t('orders')}</h1>

      <div className="no-scrollbar mt-6 flex gap-2 overflow-x-auto">
        {FILTERS.map((f) => (
          <button key={f || 'all'} type="button" onClick={() => { setStatus(f); setPage(1); }} className={`badge flex-none border px-4 py-2 text-sm ${status === f ? 'border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-900' : 'border-stone-300 dark:border-stone-700'}`}>
            {f ? statusLabel(f) : 'All orders'}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {loading && [1, 2, 3].map((i) => <Skeleton key={i} className="h-28 w-full" />)}
        {error && <ErrorBox message={error} onRetry={reload} />}
        {!loading && data?.results?.length === 0 && (
          <EmptyState icon={FiPackage} title="No orders yet" text="When you place an order it will appear here." action={<Link to="/products" className="btn-primary">Start shopping</Link>} />
        )}
        {!loading && data?.results?.map((order) => (
          <Link key={order.id} to={`/orders/${order.id}`} className="card flex flex-wrap items-center gap-4 p-5 transition hover:shadow-soft">
            <div className="flex -space-x-3">
              {order.items.slice(0, 3).map((i) => (
                <Img key={i.id} src={i.product_image} alt={i.product_name} className="h-14 w-14 rounded-xl border-2 border-white object-cover dark:border-stone-900" />
              ))}
            </div>
            <div className="min-w-[10rem] flex-1">
              <p className="font-semibold">{order.order_number}</p>
              <p className="text-sm text-stone-500">{formatDate(order.created_at)} · {order.item_count} item{order.item_count > 1 ? 's' : ''}</p>
            </div>
            <span className={`badge ${STATUS_STYLES[order.status]}`}>{statusLabel(order.status)}</span>
            <p className="w-24 text-right font-semibold">{formatPrice(order.total)}</p>
            <FiChevronRight className="text-stone-400" />
          </Link>
        ))}
      </div>
      <Pagination page={page} totalPages={data?.total_pages} onChange={setPage} />
    </Page>
  );
}
