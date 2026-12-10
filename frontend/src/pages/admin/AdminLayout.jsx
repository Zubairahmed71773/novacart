import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  FiBarChart2, FiExternalLink, FiFolder, FiGrid, FiMenu, FiMessageSquare, FiMoon, FiPackage, FiShoppingCart, FiSun, FiTag, FiUsers, FiX,
} from 'react-icons/fi';

import { Logo, Seo } from '../../components/common';
import { toggleTheme } from '../../store/slices/uiSlice';

const LINKS = [
  ['/admin', 'Overview', FiGrid],
  ['/admin/analytics', 'Analytics', FiBarChart2],
  ['/admin/orders', 'Orders', FiShoppingCart],
  ['/admin/products', 'Products & inventory', FiPackage],
  ['/admin/categories', 'Categories', FiFolder],
  ['/admin/users', 'Customers', FiUsers],
  ['/admin/coupons', 'Coupons', FiTag],
  ['/admin/support', 'Support inbox', FiMessageSquare],
];

/** Sidebar layout for the admin dashboard. */
export default function AdminLayout() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const theme = useSelector((s) => s.ui.theme);
  const [open, setOpen] = useState(false);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-6 py-6">
        <Logo />
        <button type="button" className="icon-btn lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><FiX /></button>
      </div>
      <p className="px-6 text-xs font-semibold uppercase tracking-wider text-stone-400">Admin</p>
      <nav className="mt-3 flex-1 space-y-1 px-3" aria-label="Admin">
        {LINKS.map(([to, label, Icon]) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/admin'}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive ? 'bg-stone-900 text-white dark:bg-white dark:text-stone-900' : 'text-stone-600 hover:bg-stone-100 dark:text-stone-400 dark:hover:bg-stone-800'
              }`
            }
          >
            <Icon /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-stone-200 p-4 dark:border-stone-800">
        <Link to="/home" className="btn-ghost w-full justify-start"><FiExternalLink /> View store</Link>
        <a href={`${(import.meta.env.VITE_API_URL || 'http://localhost:8000/api').replace(/\/api\/?$/, '')}/admin/`} target="_blank" rel="noreferrer" className="btn-ghost w-full justify-start text-xs">
          Django admin panel
        </a>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-stone-50 dark:bg-stone-950">
      <Seo title="Admin dashboard" />
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white dark:bg-stone-900">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-stone-200 bg-white/80 px-4 backdrop-blur dark:border-stone-800 dark:bg-stone-900/80 sm:px-8">
          <button type="button" className="icon-btn lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><FiMenu /></button>
          <p className="text-sm text-stone-500">Signed in as <strong className="text-stone-900 dark:text-white">{user.email}</strong></p>
          <button type="button" className="icon-btn ml-auto" onClick={() => dispatch(toggleTheme())} aria-label="Toggle theme">
            {theme === 'dark' ? <FiSun /> : <FiMoon />}
          </button>
        </header>
        <main id="main" className="p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/** Small shared helpers for admin pages */
export function AdminHeader({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-semibold">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-stone-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function KpiCard({ label, value, change, icon: Icon }) {
  const positive = change >= 0;
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-stone-500">{label}</p>
        {Icon && <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-stone-800"><Icon /></span>}
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight">{value}</p>
      {change !== undefined && (
        <p className={`mt-1 text-xs font-semibold ${positive ? 'text-emerald-600' : 'text-red-600'}`}>
          {positive ? '▲' : '▼'} {Math.abs(change)}% <span className="font-normal text-stone-400">vs previous period</span>
        </p>
      )}
    </div>
  );
}
