import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiArrowRight, FiShield, FiTruck, FiRefreshCw, FiHeadphones, FiStar } from 'react-icons/fi';

import { Img, Page, SectionHeading, Seo } from '../components/common';
import ProductGrid from '../components/product/ProductGrid';
import { productApi } from '../api/services';
import useFetch from '../hooks/useFetch';
import useT from '../i18n/useT';

const HERO_IMAGES = [
  'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
];

const PERKS = [
  { icon: FiTruck, title: 'Free shipping', text: 'On every order over $100' },
  { icon: FiRefreshCw, title: '30-day returns', text: 'Changed your mind? No problem' },
  { icon: FiShield, title: 'Secure checkout', text: 'JWT auth & encrypted connection' },
  { icon: FiHeadphones, title: 'Live support', text: 'Real people, real answers' },
];

const TESTIMONIALS = [
  { name: 'Ayesha M.', role: 'Sample review', text: 'The packaging felt like opening a gift. My headphones arrived in two days!' },
  { name: 'Daniel R.', role: 'Sample review', text: 'The recommendations are scary good - it found a lamp that matches my chair perfectly.' },
  { name: 'Hira S.', role: 'Sample review', text: 'Clean design, fast checkout and the order tracking actually updates. Love it.' },
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.6, ease: 'easeOut' } }),
};

export default function Landing() {
  const t = useT();
  const { data: categories } = useFetch(() => productApi.categories(), []);
  const { data: featured, loading } = useFetch(() => productApi.list({ featured: true, page_size: 4 }), []);

  return (
    <Page>
      <Seo title="Premium Online Store" description="Shop curated electronics, fashion, beauty and home essentials at NovaCart." />

      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-brand-200/40 blur-3xl dark:bg-brand-500/10" />
        <div className="container-x grid items-center gap-12 py-14 lg:grid-cols-2 lg:py-24">
          <motion.div initial="hidden" animate="show" className="relative">
            <motion.p variants={fadeUp} custom={0} className="eyebrow mb-4">New season · 2026 collection</motion.p>
            <motion.h1 variants={fadeUp} custom={1} className="font-display text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              {t('hero_title')}
            </motion.h1>
            <motion.p variants={fadeUp} custom={2} className="mt-6 max-w-lg text-lg leading-relaxed text-stone-600 dark:text-stone-400">
              {t('hero_subtitle')}
            </motion.p>
            <motion.div variants={fadeUp} custom={3} className="mt-9 flex flex-wrap gap-3">
              <Link to="/home" className="btn-primary px-7 py-3.5 text-base">
                {t('shop_now')} <FiArrowRight />
              </Link>
              <Link to="/products" className="btn-outline px-7 py-3.5 text-base">{t('explore')}</Link>
            </motion.div>
            <motion.div variants={fadeUp} custom={4} className="mt-10 flex items-center gap-6">
              <div className="flex -space-x-3">
                {['A', 'S', 'M', 'K'].map((l, i) => (
                  <span key={l} className="grid h-10 w-10 place-items-center rounded-full border-2 border-cream text-sm font-bold text-white dark:border-stone-950" style={{ background: ['#a86d1c', '#1c1917', '#c98a26', '#57534e'][i] }}>
                    {l}
                  </span>
                ))}
              </div>
              <div>
                <div className="flex items-center gap-1 text-brand-500">
                  {[...Array(5)].map((_, i) => <FiStar key={i} className="fill-current" />)}
                </div>
                <p className="text-sm text-stone-500">Quality-checked, curated products</p>
              </div>
            </motion.div>
          </motion.div>

          <div className="relative grid h-[28rem] grid-cols-2 grid-rows-2 gap-4 sm:h-[34rem]">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8 }} className="row-span-2 overflow-hidden rounded-[2rem]">
              <Img src={HERO_IMAGES[0]} alt="Elegant boutique interior" className="h-full w-full object-cover" fetchpriority="high" />
            </motion.div>
            {HERO_IMAGES.slice(1).map((src, i) => (
              <motion.div key={src} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2 + i * 0.15 }} className="overflow-hidden rounded-[2rem]">
                <Img src={src} alt={i === 0 ? 'Minimalist watch' : 'Wireless headphones'} className="h-full w-full object-cover" />
              </motion.div>
            ))}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.8 }}
              className="card absolute -left-4 bottom-10 flex items-center gap-3 px-4 py-3 shadow-soft sm:-left-8"
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-emerald-100 text-emerald-700"><FiTruck /></span>
              <div>
                <p className="text-sm font-semibold">Order shipped!</p>
                <p className="text-xs text-stone-500">Arriving in 2 days</p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ---------- Perks ---------- */}
      <section className="border-y border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900/40">
        <div className="container-x grid grid-cols-2 gap-6 py-10 lg:grid-cols-4">
          {PERKS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-center gap-4">
              <span className="grid h-12 w-12 flex-none place-items-center rounded-2xl bg-brand-50 text-xl text-brand-600 dark:bg-stone-800 dark:text-brand-400"><Icon /></span>
              <div>
                <p className="font-semibold">{title}</p>
                <p className="text-sm text-stone-500">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Categories ---------- */}
      <section className="container-x py-20">
        <SectionHeading eyebrow="Collections" title={t('shop_by_category')} action={<Link to="/products" className="btn-ghost">{t('view_all')} <FiArrowRight /></Link>} />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {(categories || []).slice(0, 6).map((c, i) => (
            <motion.div key={c.id} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07 }}>
              <Link to={`/category/${c.slug}`} className="group relative block aspect-[4/3] overflow-hidden rounded-3xl">
                <Img src={c.image} alt={c.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <div className="absolute bottom-0 p-5 text-white">
                  <h3 className="font-display text-xl font-semibold !text-white sm:text-2xl">{c.name}</h3>
                  <p className="text-sm text-white/80">{c.product_count} products</p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ---------- Featured ---------- */}
      <section className="container-x pb-20">
        <SectionHeading eyebrow="Hand-picked" title="Featured products" action={<Link to="/products?featured=true" className="btn-ghost">{t('view_all')} <FiArrowRight /></Link>} />
        <ProductGrid products={featured?.results || []} loading={loading} skeletons={4} />
      </section>

      {/* ---------- Banner ---------- */}
      <section className="container-x pb-20">
        <div className="relative overflow-hidden rounded-[2rem] bg-stone-900 px-8 py-16 text-white sm:px-14">
          <Img src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1600&q=70" alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
          <div className="relative max-w-xl">
            <p className="eyebrow !text-brand-300">Limited time</p>
            <h2 className="mt-3 font-display text-4xl font-semibold !text-white sm:text-5xl">Get 25% off with code NOVA25</h2>
            <p className="mt-4 text-stone-300">Treat yourself to something special. Valid on all categories for the first 100 orders.</p>
            <Link to="/products?on_sale=true" className="btn-gold mt-8 px-7 py-3.5">Shop the sale <FiArrowRight /></Link>
          </div>
        </div>
      </section>

      {/* ---------- Testimonials ---------- */}
      <section className="container-x pb-8">
        <SectionHeading eyebrow="Demo testimonials" title="What shoppers say" />
        <div className="grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((item, i) => (
            <motion.figure key={item.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="card p-7">
              <div className="flex gap-1 text-brand-500">{[...Array(5)].map((_, s) => <FiStar key={s} className="fill-current" />)}</div>
              <blockquote className="mt-4 leading-relaxed text-stone-700 dark:text-stone-300">"{item.text}"</blockquote>
              <figcaption className="mt-5 text-sm"><span className="font-semibold">{item.name}</span> <span className="text-stone-500">· {item.role}</span></figcaption>
            </motion.figure>
          ))}
        </div>
      </section>
    </Page>
  );
}
