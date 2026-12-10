/**
 * Small reusable UI pieces used across many pages.
 */
import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { AnimatePresence, motion } from 'framer-motion';
import { FiChevronLeft, FiChevronRight, FiX } from 'react-icons/fi';
import { FaStar, FaStarHalfAlt, FaRegStar } from 'react-icons/fa';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { formatPrice } from '../../utils/format';

/* ---------- SEO: page title + meta description ---------- */
export function Seo({ title, description, image }) {
  const fullTitle = title ? `${title} | NovaCart` : 'NovaCart - Premium Online Store';
  return (
    <Helmet>
      <title>{fullTitle}</title>
      {description && <meta name="description" content={description} />}
      <meta property="og:title" content={fullTitle} />
      {description && <meta property="og:description" content={description} />}
      {image && <meta property="og:image" content={image} />}
    </Helmet>
  );
}

/* ---------- Animated page wrapper ---------- */
export function Page({ children, className = '' }) {
  return (
    <motion.main
      id="main"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.main>
  );
}

/* ---------- Logo ---------- */
export function Logo({ className = '' }) {
  return (
    <Link to="/" className={`flex items-center gap-2 ${className}`} aria-label="NovaCart home">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-stone-900 text-brand-400 dark:bg-white dark:text-brand-600">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 5h2l2.2 10.2a1 1 0 0 0 1 .8h8.9a1 1 0 0 0 1-.8L20 8H6.2" />
          <circle cx="9" cy="20" r="1.3" fill="currentColor" />
          <circle cx="17" cy="20" r="1.3" fill="currentColor" />
        </svg>
      </span>
      <span className="font-display text-xl font-bold tracking-tight text-stone-900 dark:text-white">
        Nova<span className="text-brand-500">Cart</span>
      </span>
    </Link>
  );
}

/* ---------- Image with graceful fallback ---------- */
export function Img({ src, alt, className = '', ...props }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`grid place-items-center bg-gradient-to-br from-brand-100 to-stone-200 font-display text-3xl text-brand-700 dark:from-stone-800 dark:to-stone-900 dark:text-brand-400 ${className}`}
      >
        {(alt || 'L').charAt(0)}
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} className={className} {...props} />;
}

/* ---------- Star rating ---------- */
export function Stars({ value = 0, size = 14, count, className = '' }) {
  const stars = [];
  for (let i = 1; i <= 5; i += 1) {
    if (value >= i) stars.push(<FaStar key={i} />);
    else if (value >= i - 0.5) stars.push(<FaStarHalfAlt key={i} />);
    else stars.push(<FaRegStar key={i} />);
  }
  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <div className="flex text-brand-500" style={{ fontSize: size }} aria-label={`Rated ${Number(value).toFixed(1)} out of 5`}>
        {stars}
      </div>
      {count !== undefined && <span className="text-xs text-stone-500">({count})</span>}
    </div>
  );
}

/* ---------- Price with optional strike-through ---------- */
export function Price({ price, compareAt, size = 'base' }) {
  const big = size === 'lg';
  return (
    <div className="flex items-baseline gap-2">
      <span className={`font-semibold text-stone-900 dark:text-white ${big ? 'text-3xl' : 'text-base'}`}>{formatPrice(price)}</span>
      {compareAt && Number(compareAt) > Number(price) && (
        <span className={`text-stone-400 line-through ${big ? 'text-lg' : 'text-sm'}`}>{formatPrice(compareAt)}</span>
      )}
    </div>
  );
}

/* ---------- Loading states ---------- */
export function Spinner({ className = 'h-6 w-6' }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block animate-spin rounded-full border-2 border-stone-300 border-t-brand-500 ${className}`}
    />
  );
}

export function PageLoader() {
  return (
    <div className="grid min-h-[50vh] place-items-center">
      <Spinner className="h-10 w-10" />
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return (
    <div className={`relative overflow-hidden rounded-xl bg-stone-200/70 dark:bg-stone-800 ${className}`}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/40 to-transparent dark:via-white/5" />
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="aspect-[4/5] w-full rounded-2xl" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/3" />
    </div>
  );
}

/* ---------- Empty state ---------- */
export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center">
      {Icon && (
        <div className="mb-5 grid h-20 w-20 place-items-center rounded-full bg-brand-50 text-3xl text-brand-600 dark:bg-stone-900 dark:text-brand-400">
          <Icon />
        </div>
      )}
      <h2 className="font-display text-2xl font-semibold">{title}</h2>
      {text && <p className="mt-2 text-stone-500 dark:text-stone-400">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="card mx-auto max-w-lg p-8 text-center">
      <p className="font-medium text-red-600 dark:text-red-400">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-outline mt-4">
          Try again
        </button>
      )}
    </div>
  );
}

/* ---------- Pagination ---------- */
export function Pagination({ page, totalPages, onChange }) {
  if (!totalPages || totalPages <= 1) return null;
  const pages = [];
  for (let i = Math.max(1, page - 2); i <= Math.min(totalPages, page + 2); i += 1) pages.push(i);
  return (
    <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Pagination">
      <button type="button" className="icon-btn" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
        <FiChevronLeft />
      </button>
      {pages.map((p) => (
        <button
          type="button"
          key={p}
          onClick={() => onChange(p)}
          aria-current={p === page ? 'page' : undefined}
          className={`h-10 w-10 rounded-full text-sm font-semibold transition ${
            p === page ? 'bg-stone-900 text-white dark:bg-white dark:text-stone-900' : 'hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          {p}
        </button>
      ))}
      <button type="button" className="icon-btn" disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label="Next page">
        <FiChevronRight />
      </button>
    </nav>
  );
}

/* ---------- Modal dialog ---------- */
export function Modal({ open, onClose, title, children, wide = false }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            className={`card max-h-[92vh] w-full overflow-y-auto rounded-b-none p-6 sm:rounded-2xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}
          >
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">{title}</h2>
              <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
                <FiX />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- Route guards ---------- */
export function ProtectedRoute({ children }) {
  const { user, initialized } = useSelector((s) => s.auth);
  const location = useLocation();
  if (!initialized) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return children;
}

export function AdminRoute({ children }) {
  const { user, initialized } = useSelector((s) => s.auth);
  const location = useLocation();
  if (!initialized) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!user.is_staff) return <Navigate to="/" replace />;
  return children;
}

/* ---------- Section heading ---------- */
export function SectionHeading({ eyebrow, title, action }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="section-title">{title}</h2>
      </div>
      {action}
    </div>
  );
}

/* ---------- Status badge ---------- */
export function Badge({ children, className = '' }) {
  return <span className={`badge ${className}`}>{children}</span>;
}
