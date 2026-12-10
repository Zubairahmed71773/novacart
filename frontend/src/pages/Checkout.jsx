import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { FiCreditCard, FiLock, FiTruck } from 'react-icons/fi';

import { Img, Page, Seo } from '../components/common';
import OrderSummary from '../components/product/OrderSummary';
import { authApi, orderApi } from '../api/services';
import { getErrorMessage } from '../api/client';
import { clearCart, selectCartItems } from '../store/slices/cartSlice';
import { formatPrice } from '../utils/format';
import useT from '../i18n/useT';

const EMPTY = {
  full_name: '', email: '', phone: '', address_line1: '', address_line2: '', city: '', state: '', postal_code: '', country: 'Pakistan',
};

/** Simple client-side checks so users see mistakes instantly (the server checks again). */
function validate(form, payment, card) {
  const errors = {};
  ['full_name', 'phone', 'address_line1', 'city', 'postal_code', 'country'].forEach((f) => {
    if (!form[f].trim()) errors[f] = 'Required';
  });
  if (!/^\S+@\S+\.\S+$/.test(form.email)) errors.email = 'Enter a valid email';
  if (form.phone && !/^[0-9+\-\s()]{7,20}$/.test(form.phone)) errors.phone = 'Enter a valid phone number';
  if (payment === 'card') {
    if (card.number.replace(/\s/g, '').length !== 16) errors.card_number = 'Card number must be 16 digits';
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry)) errors.card_expiry = 'Use MM/YY';
    if (!/^\d{3,4}$/.test(card.cvc)) errors.card_cvc = '3 or 4 digits';
  }
  return errors;
}

export default function Checkout() {
  const t = useT();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);
  const items = useSelector(selectCartItems);
  const coupon = useSelector((s) => s.cart.coupon);

  const [form, setForm] = useState({ ...EMPTY, full_name: user?.full_name || '', email: user?.email || '', phone: user?.phone || '' });
  const [payment, setPayment] = useState('cod');
  // Demo card form only - card details are NEVER sent to our server.
  const [card, setCard] = useState({ number: '', expiry: '', cvc: '' });
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [placing, setPlacing] = useState(false);

  // Prefill from the user's default saved address.
  useEffect(() => {
    authApi
      .addresses()
      .then((list) => {
        const a = list.find((x) => x.is_default) || list[0];
        if (a) setForm((f) => ({ ...f, full_name: a.full_name, phone: a.phone, address_line1: a.address_line1, address_line2: a.address_line2, city: a.city, state: a.state, postal_code: a.postal_code, country: a.country }));
      })
      .catch(() => {});
  }, []);

  if (items.length === 0 && !placing) return <Navigate to="/cart" replace />;

  const field = (name) => ({
    id: name,
    name,
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
    'aria-invalid': Boolean(errors[name]),
    className: `input ${errors[name] ? '!border-red-500' : ''}`,
  });

  const placeOrder = async (e) => {
    e.preventDefault();
    const found = validate(form, payment, card);
    setErrors(found);
    if (Object.keys(found).length) {
      toast.error('Please fix the highlighted fields');
      return;
    }
    setPlacing(true);
    try {
      const order = await orderApi.checkout({
        items: items.map((i) => ({ product_id: i.id, quantity: i.quantity })),
        shipping: form,
        payment_method: payment,
        coupon_code: coupon?.code || '',
        notes,
      });
      dispatch(clearCart());
      navigate(`/order-confirmation/${order.id}`, { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
      setPlacing(false);
    }
  };

  return (
    <Page className="container-x py-10">
      <Seo title={t('checkout')} />
      <h1 className="section-title">{t('checkout')}</h1>
      <p className="mt-2 flex items-center gap-2 text-sm text-stone-500"><FiLock /> Secure, encrypted checkout</p>

      <form onSubmit={placeOrder} noValidate className="mt-8 grid gap-10 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-8">
          <section className="card p-6">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold"><FiTruck /> Shipping details</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Field label="Full name" error={errors.full_name}><input {...field('full_name')} autoComplete="name" /></Field>
              <Field label="Email" error={errors.email}><input {...field('email')} type="email" autoComplete="email" /></Field>
              <Field label="Phone" error={errors.phone}><input {...field('phone')} type="tel" autoComplete="tel" placeholder="+92 300 1234567" /></Field>
              <Field label="Country" error={errors.country}><input {...field('country')} autoComplete="country-name" /></Field>
              <Field label="Address" error={errors.address_line1} wide><input {...field('address_line1')} autoComplete="address-line1" placeholder="House, street" /></Field>
              <Field label="Apartment, suite (optional)" wide><input {...field('address_line2')} autoComplete="address-line2" /></Field>
              <Field label="City" error={errors.city}><input {...field('city')} autoComplete="address-level2" /></Field>
              <Field label="State / Province"><input {...field('state')} autoComplete="address-level1" /></Field>
              <Field label="Postal code" error={errors.postal_code}><input {...field('postal_code')} autoComplete="postal-code" /></Field>
            </div>
          </section>

          <section className="card p-6">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold"><FiCreditCard /> Payment</h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
              {[
                ['cod', 'Cash on delivery', 'Pay when your order arrives'],
                ['card', 'Credit / debit card', 'Demo mode - no real charge'],
              ].map(([value, title, sub]) => (
                <label key={value} className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition ${payment === value ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-500/5' : 'border-stone-200 dark:border-stone-800'}`}>
                  <input type="radio" name="payment" value={value} checked={payment === value} onChange={() => setPayment(value)} className="mt-1 accent-brand-500" />
                  <span>
                    <span className="block font-semibold">{title}</span>
                    <span className="text-sm text-stone-500">{sub}</span>
                  </span>
                </label>
              ))}
            </div>
            {payment === 'card' && (
              <div className="mt-5 grid gap-4 sm:grid-cols-[2fr_1fr_1fr]">
                <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-300 sm:col-span-3">
                  🧪 This is a university project. Use the test card <strong>4242 4242 4242 4242</strong>, any future date and any CVC. Card details stay in your browser and are never sent or stored.
                </p>
                <Field label="Card number" error={errors.card_number}>
                  <input id="card_number" inputMode="numeric" autoComplete="off" className="input" placeholder="4242 4242 4242 4242" value={card.number} onChange={(e) => setCard({ ...card, number: e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim() })} />
                </Field>
                <Field label="Expiry" error={errors.card_expiry}>
                  <input id="card_expiry" autoComplete="off" className="input" placeholder="MM/YY" value={card.expiry} onChange={(e) => setCard({ ...card, expiry: e.target.value.replace(/[^\d/]/g, '').slice(0, 5) })} />
                </Field>
                <Field label="CVC" error={errors.card_cvc}>
                  <input id="card_cvc" inputMode="numeric" autoComplete="off" className="input" placeholder="123" value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
                </Field>
              </div>
            )}
            <div className="mt-5">
              <label htmlFor="notes" className="label">Order notes (optional)</label>
              <textarea id="notes" className="input min-h-[5rem]" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery instructions, gift message…" />
            </div>
          </section>
        </div>

        <div className="space-y-4 lg:sticky lg:top-28 lg:self-start">
          <div className="card divide-y divide-stone-100 p-4 dark:divide-stone-800">
            {items.map((i) => (
              <div key={i.id} className="flex items-center gap-3 py-3">
                <div className="relative">
                  <Img src={i.image} alt={i.name} className="h-14 w-14 rounded-xl object-cover" />
                  <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-stone-900 px-1 text-[10px] font-bold text-white">{i.quantity}</span>
                </div>
                <p className="flex-1 truncate text-sm font-medium">{i.name}</p>
                <p className="text-sm font-semibold">{formatPrice(i.price * i.quantity)}</p>
              </div>
            ))}
          </div>
          <OrderSummary>
            <button type="submit" disabled={placing} className="btn-primary w-full py-3.5">
              <FiLock /> {placing ? 'Placing order…' : t('place_order')}
            </button>
          </OrderSummary>
        </div>
      </form>
    </Page>
  );
}

function Field({ label, error, wide, children }) {
  const id = children.props.id;
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs font-medium text-red-600" role="alert">{error}</p>}
    </div>
  );
}
