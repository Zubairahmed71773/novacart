import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { FiArrowRight, FiZap } from 'react-icons/fi';

import { Img, Page, SectionHeading, Seo } from '../components/common';
import ProductGrid from '../components/product/ProductGrid';
import { productApi } from '../api/services';
import useFetch from '../hooks/useFetch';
import useT from '../i18n/useT';

/** Personalised home: recommendations, trending, new arrivals and deals. */
export default function Home() {
  const t = useT();
  const user = useSelector((s) => s.auth.user);
  const { data: categories } = useFetch(() => productApi.categories(), []);
  const recs = useFetch(() => productApi.recommendations(8), [user?.id]);
  const arrivals = useFetch(() => productApi.list({ ordering: '-created_at', page_size: 8 }), []);
  const deals = useFetch(() => productApi.list({ on_sale: true, ordering: '-sold_count', page_size: 4 }), []);

  const firstName = user?.full_name?.split(' ')[0];

  return (
    <Page>
      <Seo title="Home" description="Your personalised NovaCart home - recommendations, new arrivals and today's deals." />

      <section className="container-x pt-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-stone-900 via-stone-800 to-brand-900 p-8 text-white sm:p-12"
        >
          <div className="relative z-10 max-w-xl">
            <p className="eyebrow !text-brand-300">{firstName ? `Welcome back, ${firstName}` : 'Welcome to NovaCart'}</p>
            <h1 className="mt-3 font-display text-4xl font-semibold !text-white sm:text-5xl">Picked just for you.</h1>
            <p className="mt-4 text-stone-300">
              Our recommendation engine learns from what you browse, save and buy, and refreshes your picks every visit.
            </p>
            <Link to="/products" className="btn-gold mt-7">Browse everything <FiArrowRight /></Link>
          </div>
          <Img
            src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=70"
            alt=""
            className="absolute inset-y-0 right-0 hidden w-1/2 object-cover opacity-50 [mask-image:linear-gradient(to_left,black,transparent)] md:block"
          />
        </motion.div>
      </section>

      {/* Category pills */}
      <section className="container-x mt-10">
        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2">
          {(categories || []).map((c) => (
            <Link key={c.id} to={`/category/${c.slug}`} className="flex flex-none items-center gap-3 rounded-full border border-stone-200 bg-white py-1.5 pl-1.5 pr-5 transition hover:border-stone-900 dark:border-stone-800 dark:bg-stone-900 dark:hover:border-stone-500">
              <Img src={c.image} alt="" className="h-9 w-9 rounded-full object-cover" />
              <span className="text-sm font-medium">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-x mt-14">
        <SectionHeading
          eyebrow={<span className="inline-flex items-center gap-1"><FiZap /> AI-powered</span>}
          title={t('recommended')}
        />
        <ProductGrid products={recs.data || []} loading={recs.loading} />
      </section>

      <section className="container-x mt-20">
        <SectionHeading eyebrow="Limited time" title="Today's deals" action={<Link to="/products?on_sale=true" className="btn-ghost">{t('view_all')} <FiArrowRight /></Link>} />
        <ProductGrid products={deals.data?.results || []} loading={deals.loading} skeletons={4} />
      </section>

      <section className="container-x mt-20">
        <SectionHeading eyebrow="Just landed" title={t('new_arrivals')} action={<Link to="/products?ordering=-created_at" className="btn-ghost">{t('view_all')} <FiArrowRight /></Link>} />
        <ProductGrid products={arrivals.data?.results || []} loading={arrivals.loading} />
      </section>
    </Page>
  );
}
