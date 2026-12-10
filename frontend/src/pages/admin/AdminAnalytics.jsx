import { useState } from 'react';
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { FiDownload } from 'react-icons/fi';

import { ErrorBox, Img, PageLoader } from '../../components/common';
import { adminApi } from '../../api/services';
import useFetch from '../../hooks/useFetch';
import { formatDate, formatPrice, statusLabel } from '../../utils/format';
import { AdminHeader, KpiCard } from './AdminLayout';

const COLORS = ['#c98a26', '#1c1917', '#78716c', '#e0a640', '#a8a29e', '#86531a', '#d6d3d1'];

/** Turns rows into a CSV file and downloads it (Analytics & Reporting). */
function downloadCsv(filename, rows) {
  if (!rows.length) return;
  const header = Object.keys(rows[0]);
  const lines = [header.join(','), ...rows.map((r) => header.map((h) => JSON.stringify(r[h] ?? '')).join(','))];
  const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminAnalytics() {
  const [days, setDays] = useState(30);
  const { data, loading, error, reload } = useFetch(() => adminApi.dashboard(days), [days]);

  return (
    <>
      <AdminHeader
        title="Sales analytics"
        subtitle="Revenue, orders and product performance"
        action={
          <div className="flex gap-2">
            <select aria-label="Period" className="input !w-auto !py-2" value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
              <option value={365}>Last year</option>
            </select>
            <button type="button" className="btn-outline !py-2" disabled={!data} onClick={() => downloadCsv(`sales-${days}d.csv`, data.revenue_by_day)}>
              <FiDownload /> Export CSV
            </button>
          </div>
        }
      />
      {loading && <PageLoader />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && !loading && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard label="Revenue" value={formatPrice(data.kpis.revenue)} change={data.kpis.revenue_change} />
            <KpiCard label="Orders" value={data.kpis.orders} change={data.kpis.orders_change} />
            <KpiCard label="Avg. order value" value={formatPrice(data.kpis.avg_order_value)} />
            <KpiCard label="Total customers" value={data.kpis.total_customers} />
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-2">
            <ChartCard title="Revenue & orders per day">
              <LineChart data={data.revenue_by_day}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e5e4" />
                <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} tick={{ fontSize: 11 }} stroke="#a8a29e" />
                <YAxis yAxisId="left" tick={{ fontSize: 11 }} stroke="#a8a29e" />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} stroke="#a8a29e" allowDecimals={false} />
                <Tooltip labelFormatter={(l) => formatDate(l)} />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="revenue" name="Revenue ($)" stroke="#c98a26" strokeWidth={2.5} dot={false} />
                <Line yAxisId="right" type="monotone" dataKey="orders" name="Orders" stroke="#57534e" strokeWidth={2} dot={false} />
              </LineChart>
            </ChartCard>

            <ChartCard title="Sales by category">
              <BarChart data={data.sales_by_category} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e7e5e4" />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="#a8a29e" tickFormatter={(v) => `$${v}`} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} stroke="#a8a29e" width={110} />
                <Tooltip formatter={(v) => formatPrice(v)} />
                <Bar dataKey="revenue" fill="#c98a26" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ChartCard>

            <ChartCard title="Orders by status">
              <PieChart>
                <Pie data={data.orders_by_status.map((s) => ({ ...s, name: statusLabel(s.status) }))} dataKey="count" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={2}>
                  {data.orders_by_status.map((s, i) => <Cell key={s.status} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ChartCard>

            <ChartCard title="Revenue by vendor (multi-vendor)">
              <BarChart data={data.sales_by_vendor}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7e5e4" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#a8a29e" />
                <YAxis tick={{ fontSize: 11 }} stroke="#a8a29e" tickFormatter={(v) => `$${v}`} />
                <Tooltip formatter={(v) => formatPrice(v)} />
                <Bar dataKey="revenue" radius={[6, 6, 0, 0]}>
                  {data.sales_by_vendor.map((v, i) => <Cell key={v.name} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ChartCard>
          </div>

          <div className="card mt-6 overflow-x-auto">
            <div className="flex items-center justify-between p-5">
              <h2 className="font-semibold">Top products</h2>
              <button type="button" className="btn-ghost !py-1.5 text-xs" onClick={() => downloadCsv('top-products.csv', data.top_products)}><FiDownload /> CSV</button>
            </div>
            <table className="table-base">
              <thead><tr><th>Product</th><th className="text-right">Units sold</th><th className="text-right">Revenue</th></tr></thead>
              <tbody>
                {data.top_products.map((p) => (
                  <tr key={p.product_id ?? p.product_name}>
                    <td><span className="flex items-center gap-3"><Img src={p.product_image} alt="" className="h-9 w-9 rounded-lg object-cover" />{p.product_name}</span></td>
                    <td className="text-right">{p.quantity}</td>
                    <td className="text-right font-semibold">{formatPrice(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

function ChartCard({ title, children }) {
  return (
    <div className="card p-5">
      <h2 className="font-semibold">{title}</h2>
      <div className="mt-4 h-72">
        <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
      </div>
    </div>
  );
}
