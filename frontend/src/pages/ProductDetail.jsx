import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FaHeart, FaStar } from 'react-icons/fa';
import {
  FiCheckCircle, FiChevronRight, FiHeart, FiMinus, FiPlus, FiRefreshCw, FiRepeat, FiShield, FiShoppingBag, FiTruck,
} from 'react-icons/fi';

import { ErrorBox, Img, Page, PageLoader, Price, SectionHeading, Seo, Stars } from '../components/common';
import ProductGrid from '../components/product/ProductGrid';
import { productApi } from '../api/services';
import { getErrorMessage } from '../api/client';
import useFetch from '../hooks/useFetch';
import useT from '../i18n/useT';
import { addToCart } from '../store/slices/cartSlice';
import { toggleWishlist } from '../store/slices/wishlistSlice';
import { toggleCompare } from '../store/slices/compareSlice';
import { formatDate } from '../utils/format';

export default function ProductDetail() {
  const { slug } = useParams();
  const t = useT();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);
  const wished = useSelector((s) => s.wishlist.items.some((p) => p.slug === slug));
  const comparing = useSelector((s) => s.compare.items.some((p) => p.slug === slug));

  const { data: product, loading, error, reload } = useFetch(() => productApi.get(slug), [slug]);
  const related = useFetch(() => productApi.similar(slug), [slug]);
  const reviews = useFetch(() => productApi.reviews(slug), [slug]);

  const [activeImage, setActiveImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState('description');

  useEffect(() => {
    setActiveImage(0);
    setQty(1);
  }, [slug]);

  if (loading) return <PageLoader />;
  if (error) return <div className="container-x py-20"><ErrorBox message={error} onRetry={reload} /></div>;
  if (!product) return null;

  const images = product.images?.length ? product.images.map((i) => i.url) : [product.image];
  const maxQty = Math.min(product.stock, 20);

  const add = (goToCheckout = false) => {
    dispatch(addToCart({ product, quantity: qty }));
    if (goToCheckout) navigate('/cart');
    else toast.success(t('added_to_cart'));
  };

  const wish = () => {
    if (!user) return navigate('/login', { state: { from: `/products/${slug}` } });
    dispatch(toggleWishlist(product))
      .unwrap()
      .then((res) => toast.success(res.added ? 'Saved to wishlist' : 'Removed from wishlist'));
  };

  return (
    <Page>
      <Seo title={product.name} description={product.short_description} image={product.image} />
      {/* Structured data helps Google show price and rating in search results */}
      <Helmet>
      <script type="application/ld+json">
        {JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          image: images,
          description: product.short_description,
          brand: { '@type': 'Brand', name: product.brand },
          sku: product.sku,
          offers: { '@type': 'Offer', priceCurrency: 'USD', price: product.price, availability: product.in_stock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
          ...(product.rating_count > 0 && { aggregateRating: { '@type': 'AggregateRating', ratingValue: product.rating_avg, reviewCount: product.rating_count } }),
        })}
      </script>
      </Helmet>

      <div className="container-x pt-6">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-stone-500">
          <Link to="/home" className="hover:text-stone-900 dark:hover:text-white">{t('home')}</Link>
          <FiChevronRight />
          <Link to={`/category/${product.category.slug}`} className="hover:text-stone-900 dark:hover:text-white">{product.category.name}</Link>
          <FiChevronRight />
          <span className="truncate text-stone-900 dark:text-white" aria-current="page">{product.name}</span>
        </nav>

        <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-16">
          {/* Gallery */}
          <div className="flex flex-col-reverse gap-4 sm:flex-row">
            <div className="no-scrollbar flex gap-3 overflow-x-auto sm:flex-col">
              {images.map((src, i) => (
                <button key={src} type="button" onClick={() => setActiveImage(i)} aria-label={`Show image ${i + 1}`} className={`flex-none overflow-hidden rounded-xl border-2 transition ${i === activeImage ? 'border-brand-500' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                  <Img src={src} alt="" className="h-20 w-20 object-cover" />
                </button>
              ))}
            </div>
            <div className="relative flex-1 overflow-hidden rounded-3xl bg-stone-100 dark:bg-stone-900">
              <AnimatePresence mode="wait">
                <motion.div key={activeImage} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                  <Img src={images[activeImage]} alt={product.name} className="aspect-square w-full object-cover" />
                </motion.div>
              </AnimatePresence>
              {product.discount_percent > 0 && <span className="badge absolute left-4 top-4 bg-red-600 px-3 py-1 text-sm text-white">-{product.discount_percent}%</span>}
            </div>
          </div>

          {/* Info */}
          <div>
            <p className="eyebrow">{product.brand}</p>
            <h1 className="mt-2 font-display text-3xl font-semibold leading-tight sm:text-4xl">{product.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Stars value={Number(product.rating_avg)} size={16} />
              <a href="#reviews" onClick={() => setTab('reviews')} className="text-sm text-stone-500 underline-offset-4 hover:underline">
                {Number(product.rating_avg).toFixed(1)} · {product.rating_count} {t('reviews').toLowerCase()}
              </a>
              <span className="text-sm text-stone-400">· {product.sold_count} sold</span>
            </div>

            <div className="mt-6"><Price price={product.price} compareAt={product.compare_at_price} size="lg" /></div>
            <p className="mt-5 leading-relaxed text-stone-600 dark:text-stone-400">{product.short_description}</p>

            {product.vendor && (
              <p className="mt-5 text-sm text-stone-500">
                Sold by{' '}
                <Link to={`/products?vendor=${product.vendor.slug}`} className="font-semibold text-stone-900 hover:text-brand-600 dark:text-white">
                  {product.vendor.name}
                </Link>
                {product.vendor.is_verified && <FiCheckCircle className="ml-1 inline text-emerald-500" aria-label="Verified seller" />}
              </p>
            )}

            <p className={`mt-4 text-sm font-semibold ${product.in_stock ? (product.is_low_stock ? 'text-amber-600' : 'text-emerald-600') : 'text-red-600'}`}>
              {!product.in_stock ? t('out_of_stock') : product.is_low_stock ? t('only_left', { n: product.stock }) : `✓ ${t('in_stock')}`}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-full border border-stone-300 dark:border-stone-700">
                <button type="button" className="icon-btn" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity"><FiMinus /></button>
                <span className="w-10 text-center font-semibold" aria-live="polite">{qty}</span>
                <button type="button" className="icon-btn" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} aria-label="Increase quantity" disabled={qty >= maxQty}><FiPlus /></button>
              </div>
              <button type="button" onClick={() => add()} disabled={!product.in_stock} className="btn-primary flex-1 py-3.5">
                <FiShoppingBag /> {t('add_to_cart')}
              </button>
              <button type="button" onClick={wish} className="icon-btn !h-12 !w-12 border border-stone-300 dark:border-stone-700" aria-label="Wishlist" aria-pressed={wished}>
                {wished ? <FaHeart className="text-red-500" /> : <FiHeart />}
              </button>
              <button type="button" onClick={() => dispatch(toggleCompare(product))} className={`icon-btn !h-12 !w-12 border ${comparing ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-stone-800' : 'border-stone-300 dark:border-stone-700'}`} aria-label="Compare" aria-pressed={comparing}>
                <FiRepeat />
              </button>
            </div>
            <button type="button" onClick={() => add(true)} disabled={!product.in_stock} className="btn-gold mt-3 w-full py-3.5">{t('buy_now')}</button>

            <ul className="mt-8 grid gap-3 rounded-2xl bg-stone-100 p-5 text-sm dark:bg-stone-900">
              <li className="flex items-center gap-3"><FiTruck className="text-brand-600" /> Free delivery on orders over $100</li>
              <li className="flex items-center gap-3"><FiRefreshCw className="text-brand-600" /> Free 30-day returns</li>
              <li className="flex items-center gap-3"><FiShield className="text-brand-600" /> 2-year warranty · Secure checkout</li>
            </ul>
          </div>
        </div>

        {/* Tabs */}
        <section id="reviews" className="mt-20 scroll-mt-28">
          <div className="flex gap-6 border-b border-stone-200 dark:border-stone-800" role="tablist">
            {[['description', t('description')], ['specs', t('specifications')], ['reviews', `${t('reviews')} (${product.rating_count})`]].map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`relative pb-3 text-sm font-semibold transition ${tab === key ? 'text-stone-900 dark:text-white' : 'text-stone-400 hover:text-stone-700'}`}>
                {label}
                {tab === key && <motion.span layoutId="tab-underline" className="absolute inset-x-0 -bottom-px h-0.5 bg-brand-500" />}
              </button>
            ))}
          </div>
          <div className="py-8">
            {tab === 'description' && <p className="max-w-3xl whitespace-pre-line leading-relaxed text-stone-600 dark:text-stone-400">{product.description}</p>}
            {tab === 'specs' && (
              <dl className="grid max-w-3xl divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200 dark:divide-stone-800 dark:border-stone-800">
                {Object.entries(product.specifications || {}).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-2 px-5 py-3 text-sm">
                    <dt className="text-stone-500">{k}</dt>
                    <dd className="font-medium">{v}</dd>
                  </div>
                ))}
                <div className="grid grid-cols-2 px-5 py-3 text-sm"><dt className="text-stone-500">SKU</dt><dd className="font-medium">{product.sku}</dd></div>
              </dl>
            )}
            {tab === 'reviews' && (
              <Reviews
                slug={slug}
                product={product}
                data={reviews.data}
                user={user}
                onAdded={() => {
                  reviews.reload();
                  reload();
                }}
              />
            )}
          </div>
        </section>

        {related.data?.bought_together?.length > 0 && (
          <section className="mt-10">
            <SectionHeading eyebrow="Customers also bought" title={t('bought_together')} />
            <ProductGrid products={related.data.bought_together} skeletons={3} />
          </section>
        )}
        <section className="mt-16">
          <SectionHeading eyebrow="AI-powered" title={t('similar')} />
          <ProductGrid products={(related.data?.similar || []).slice(0, 4)} loading={related.loading} skeletons={4} />
        </section>
      </div>
    </Page>
  );
}

function Reviews({ slug, product, data, user, onAdded }) {
  const [form, setForm] = useState({ rating: 5, title: '', comment: '' });
  const [hover, setHover] = useState(0);
  const [saving, setSaving] = useState(false);
  const total = product.rating_count || 0;

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await productApi.addReview(slug, form);
      toast.success('Thanks for your review!');
      setForm({ rating: 5, title: '', comment: '' });
      onAdded();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-12 lg:grid-cols-[18rem_1fr]">
      <div>
        <p className="font-display text-5xl font-semibold">{Number(product.rating_avg).toFixed(1)}</p>
        <Stars value={Number(product.rating_avg)} size={18} className="mt-2" />
        <p className="mt-1 text-sm text-stone-500">Based on {total} reviews</p>
        <div className="mt-6 space-y-2">
          {[5, 4, 3, 2, 1].map((r) => {
            const count = data?.breakdown?.[r] || 0;
            return (
              <div key={r} className="flex items-center gap-3 text-sm">
                <span className="w-3">{r}</span>
                <FaStar className="text-brand-500" />
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
                  <div className="h-full rounded-full bg-brand-500" style={{ width: `${total ? (count / total) * 100 : 0}%` }} />
                </div>
                <span className="w-6 text-right text-stone-500">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-8">
        {user ? (
          <form onSubmit={submit} className="card space-y-4 p-6">
            <h3 className="font-semibold">Write a review</h3>
            <div className="flex gap-1" role="radiogroup" aria-label="Your rating">
              {[1, 2, 3, 4, 5].map((r) => (
                <button key={r} type="button" role="radio" aria-checked={form.rating === r} aria-label={`${r} stars`} onMouseEnter={() => setHover(r)} onMouseLeave={() => setHover(0)} onClick={() => setForm({ ...form, rating: r })} className="text-2xl text-brand-500 transition hover:scale-110">
                  <FaStar className={(hover || form.rating) >= r ? '' : 'opacity-25'} />
                </button>
              ))}
            </div>
            <input className="input" placeholder="Title (optional)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={120} aria-label="Review title" />
            <textarea className="input min-h-[6rem]" placeholder="What did you like or dislike?" required value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} maxLength={2000} aria-label="Review" />
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Posting…' : 'Post review'}</button>
          </form>
        ) : (
          <p className="text-sm text-stone-500"><Link to="/login" className="font-semibold text-brand-600">Log in</Link> to write a review.</p>
        )}

        {(data?.results || []).map((r) => (
          <article key={r.id} className="border-b border-stone-200 pb-6 dark:border-stone-800">
            <div className="flex items-center justify-between">
              <Stars value={r.rating} />
              <time className="text-xs text-stone-400">{formatDate(r.created_at)}</time>
            </div>
            {r.title && <h4 className="mt-2 font-semibold">{r.title}</h4>}
            <p className="mt-1 text-stone-600 dark:text-stone-400">{r.comment}</p>
            <p className="mt-2 text-xs text-stone-500">
              {r.user_name} {r.is_verified_purchase && <span className="ml-1 text-emerald-600">✓ Verified purchase</span>}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
