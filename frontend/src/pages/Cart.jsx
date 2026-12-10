import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { FiMinus, FiPlus, FiShoppingBag, FiTrash2, FiArrowRight } from 'react-icons/fi';

import { EmptyState, Img, Page, Seo } from '../components/common';
import OrderSummary from '../components/product/OrderSummary';
import { removeFromCart, selectCartItems, updateQuantity } from '../store/slices/cartSlice';
import { formatPrice } from '../utils/format';
import useT from '../i18n/useT';

export default function Cart() {
  const t = useT();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const items = useSelector(selectCartItems);
  const user = useSelector((s) => s.auth.user);

  if (items.length === 0) {
    return (
      <Page className="container-x">
        <Seo title={t('cart')} />
        <EmptyState
          icon={FiShoppingBag}
          title={t('empty_cart')}
          text="Looks like you haven't added anything yet. Let's find something you'll love."
          action={<Link to="/products" className="btn-primary">{t('continue_shopping')}</Link>}
        />
      </Page>
    );
  }

  return (
    <Page className="container-x py-10">
      <Seo title={t('cart')} />
      <h1 className="section-title">{t('cart')}</h1>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_24rem]">
        <ul className="divide-y divide-stone-200 dark:divide-stone-800">
          <AnimatePresence initial={false}>
            {items.map((item) => (
              <motion.li key={item.id} layout exit={{ opacity: 0, x: -40 }} className="flex gap-4 py-6 sm:gap-6">
                <Link to={`/products/${item.slug}`} className="flex-none">
                  <Img src={item.image} alt={item.name} className="h-28 w-24 rounded-2xl object-cover sm:h-32 sm:w-28" />
                </Link>
                <div className="flex flex-1 flex-col">
                  <div className="flex justify-between gap-4">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-stone-500">{item.brand}</p>
                      <Link to={`/products/${item.slug}`} className="font-semibold hover:text-brand-600">{item.name}</Link>
                      <p className="mt-1 text-sm text-stone-500">{formatPrice(item.price)} each</p>
                    </div>
                    <p className="font-semibold">{formatPrice(item.price * item.quantity)}</p>
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-4">
                    <div className="flex items-center rounded-full border border-stone-300 dark:border-stone-700">
                      <button type="button" className="icon-btn !h-9 !w-9" onClick={() => dispatch(updateQuantity({ id: item.id, quantity: item.quantity - 1 }))} aria-label={`Decrease ${item.name}`} disabled={item.quantity <= 1}><FiMinus /></button>
                      <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                      <button type="button" className="icon-btn !h-9 !w-9" onClick={() => dispatch(updateQuantity({ id: item.id, quantity: item.quantity + 1 }))} aria-label={`Increase ${item.name}`}><FiPlus /></button>
                    </div>
                    <button type="button" onClick={() => dispatch(removeFromCart(item.id))} className="btn-ghost !px-3 text-red-600" aria-label={`Remove ${item.name}`}>
                      <FiTrash2 /> <span className="hidden sm:inline">Remove</span>
                    </button>
                  </div>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        <div className="lg:sticky lg:top-28 lg:self-start">
          <OrderSummary>
            <button type="button" onClick={() => navigate(user ? '/checkout' : '/login', { state: { from: '/checkout' } })} className="btn-primary w-full py-3.5">
              {t('checkout')} <FiArrowRight />
            </button>
            <Link to="/products" className="btn-ghost mt-2 w-full">{t('continue_shopping')}</Link>
          </OrderSummary>
        </div>
      </div>
    </Page>
  );
}
