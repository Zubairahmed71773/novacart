import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { FiTag, FiX } from 'react-icons/fi';

import { orderApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import { applyCoupon, calculateTotals, removeCoupon, selectCartSubtotal } from '../../store/slices/cartSlice';
import { formatPrice } from '../../utils/format';
import useT from '../../i18n/useT';

/** Totals box shared by the Cart and Checkout pages. */
export default function OrderSummary({ children }) {
  const t = useT();
  const dispatch = useDispatch();
  const subtotal = useSelector(selectCartSubtotal);
  const coupon = useSelector((s) => s.cart.coupon);
  const config = useSelector((s) => s.ui.storeConfig);
  const totals = calculateTotals(subtotal, coupon, config);
  const [code, setCode] = useState('');
  const [checking, setChecking] = useState(false);

  const apply = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;
    setChecking(true);
    try {
      const res = await orderApi.validateCoupon(code.trim(), subtotal.toFixed(2));
      dispatch(applyCoupon({ code: res.code, discount_type: res.discount_type, value: res.value, description: res.description }));
      toast.success(`Coupon ${res.code} applied!`);
      setCode('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setChecking(false);
    }
  };

  const freeLeft = config ? config.free_shipping_threshold - (subtotal - totals.discount) : 0;

  return (
    <div className="card p-6">
      <h2 className="font-display text-xl font-semibold">Order summary</h2>

      {coupon ? (
        <div className="mt-5 flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
          <span className="flex items-center gap-2"><FiTag /> <strong>{coupon.code}</strong> {coupon.description && `· ${coupon.description}`}</span>
          <button type="button" onClick={() => dispatch(removeCoupon())} aria-label="Remove coupon"><FiX /></button>
        </div>
      ) : (
        <form onSubmit={apply} className="mt-5 flex gap-2">
          <label htmlFor="coupon" className="sr-only">{t('coupon')}</label>
          <input id="coupon" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder={`${t('coupon')} (try WELCOME10)`} className="input" />
          <button type="submit" className="btn-outline flex-none" disabled={checking}>{t('apply')}</button>
        </form>
      )}

      <dl className="mt-6 space-y-3 text-sm">
        <Row label={t('subtotal')} value={formatPrice(totals.subtotal)} />
        {totals.discount > 0 && <Row label={t('discount')} value={`-${formatPrice(totals.discount)}`} className="text-emerald-600" />}
        <Row label={t('shipping')} value={totals.shipping === 0 ? t('free') : formatPrice(totals.shipping)} />
        <Row label={`${t('tax')} (${Math.round((config?.tax_rate ?? 0.05) * 100)}%)`} value={formatPrice(totals.tax)} />
        <div className="border-t border-stone-200 pt-3 dark:border-stone-800">
          <Row label={t('total')} value={formatPrice(totals.total)} className="text-lg font-semibold text-stone-900 dark:text-white" />
        </div>
      </dl>

      {freeLeft > 0 && subtotal > 0 && (
        <div className="mt-4">
          <p className="text-xs text-stone-500">Add {formatPrice(freeLeft)} more for free shipping</p>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
            <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${Math.min(100, ((subtotal - totals.discount) / config.free_shipping_threshold) * 100)}%` }} />
          </div>
        </div>
      )}
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}

function Row({ label, value, className = '' }) {
  return (
    <div className={`flex justify-between ${className}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
