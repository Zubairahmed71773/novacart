import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FiAlertTriangle, FiDollarSign, FiShoppingCart, FiTrendingUp, FiUsers } from 'react-icons/fi';

import { ErrorBox, Img, PageLoader } from '../../components/common';
import { adminApi } from '../../api/services';
import useFetch from '../../hooks/useFetch';
import { formatDate, formatPrice, STATUS_STYLES, statusLabel } from '../../utils/format';
import { AdminHeader, KpiCard } from './AdminLayout';

export default function AdminOverview() {
  const { data, loading, error, reload } = useFetch(() => adminApi.dashboard(30), []);
  if (loading) return <PageLoader />;
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  const k = data.kpis;

  return (
    <>
      <AdminHeader title="Overview" subtitle="Your store at a glance - last 30 days" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Revenue" value={formatPrice(k.revenue)} change={k.revenue_change} icon={FiDollarSign} />
        <KpiCard label="Orders" value={k.orders} change={k.orders_change} icon={FiShoppingCart} />
        <KpiCard label="Avg. order value" value={formatPrice(k.avg_order_value)} icon={FiTrendingUp} />
        <KpiCard label="New customers" value={k.new_customers} change={k.customers_change} icon={FiUsers} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Revenue</h2>
            <Link to="/admin/analytics" className="text-sm font-semibold text-brand-600">Full analytics →</Link>
          </div>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.revenue_by_day} margin={{ left: -10, right: 8 }}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#c98a26" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#c98a26" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-stone-200 dark:text-stone-800" vertical={false} />
                <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} tick={{ fontSize: 11 }} stroke="#a8a29e" />
                <YAxis tick={{ fontSize: 11 }} stroke="#a8a29e" tickFormatter={(v) => `$${v}`} />
                <Tooltip formatter={(v) => formatPrice(v)} labelFormatter={(l) => formatDate(l)} />
                <Area type="monotone" dataKey="revenue" stroke="#c98a26" strokeWidth={2.5} fill="url(#rev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="flex items-center gap-2 font-semibold"><FiAlertTriangle className="text-amber-500" /> Low stock</h2>
          <ul className="mt-4 space-y-3">
            {data.low_stock.length === 0 && <li className="text-sm text-stone-500">All products are well stocked. 🎉</li>}
            {data.low_stock.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <Img src={p.image} alt="" className="h-10 w-10 rounded-lg object-cover" />
                <span className="flex-1 truncate text-sm">{p.name}</span>
                <span className={`badge ${p.stock === 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'}`}>{p.stock} left</span>
              </li>
            ))}
          </ul>
          <Link to="/admin/products?low_stock=1" className="btn-outline mt-5 w-full !py-2 text-xs">Manage inventory</Link>
        </div>
      </div>

      <div className="card mt-6 overflow-x-auto">
        <div className="flex items-center justify-between p-5">
          <h2 className="font-semibold">Recent orders</h2>
          <Link to="/admin/orders" className="text-sm font-semibold text-brand-600">View all →</Link>
        </div>
        <table className="table-base">
          <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th className="text-right">Total</th></tr></thead>
          <tbody>
            {data.recent_orders.map((o) => (
              <tr key={o.id}>
                <td className="font-medium">{o.order_number}</td>
                <td>{o.full_name}</td>
                <td className="text-stone-500">{formatDate(o.created_at)}</td>
                <td><span className={`badge ${STATUS_STYLES[o.status]}`}>{statusLabel(o.status)}</span></td>
                <td className="text-right font-semibold">{formatPrice(o.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <KpiCard label="Lifetime revenue" value={formatPrice(k.lifetime_revenue)} />
        <KpiCard label="Orders to fulfil" value={k.pending_orders} />
        <KpiCard label="Active products" value={k.total_products} />
      </div>
    </>
  );
}
