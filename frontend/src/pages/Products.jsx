import { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FiFilter, FiX, FiSearch } from 'react-icons/fi';

import { EmptyState, ErrorBox, Img, Page, Pagination, Seo } from '../components/common';
import ProductGrid from '../components/product/ProductGrid';
import FiltersPanel from '../components/product/FiltersPanel';
import { productApi } from '../api/services';
import useFetch from '../hooks/useFetch';
import useT from '../i18n/useT';

const SORT_OPTIONS = [
  ['', 'Most relevant'],
  ['-sold_count', 'Best selling'],
  ['-created_at', 'Newest'],
  ['price', 'Price: low to high'],
  ['-price', 'Price: high to low'],
  ['-rating_avg', 'Top rated'],
];
const FILTER_KEYS = ['search', 'min_price', 'max_price', 'rating', 'brand', 'in_stock', 'on_sale', 'featured'];

/** Used for both the Product Listing page (/products) and the Category page (/category/:slug). */
export default function Products() {
  const t = useT();
  const { slug: categorySlug } = useParams();
  const [params, setParams] = useSearchParams();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const query = useMemo(() => {
    const q = Object.fromEntries(params.entries());
    if (categorySlug) q.category = categorySlug;
    return q;
  }, [params, categorySlug]);
  const queryKey = JSON.stringify(query);

  const { data, loading, error, reload } = useFetch(() => productApi.list(query), [queryKey]);
  const { data: categories } = useFetch(() => productApi.categories(), []);
  const { data: facets } = useFetch(() => productApi.facets(categorySlug ? { category: categorySlug } : {}), [categorySlug]);
  const category = categories?.find((c) => c.slug === categorySlug);

  /** Update one or many URL params; resets to page 1. */
  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    const updates = typeof key === 'object' ? key : { [key]: value };
    Object.entries(updates).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    next.delete('page');
    setParams(next);
  };

  const activeFilters = FILTER_KEYS.filter((k) => params.get(k));
  const page = Number(params.get('page') || 1);
  const search = params.get('search');
  const title = category ? category.name : search ? `Results for "${search}"` : 'All products';

  return (
    <Page>
      <Seo title={title} description={category?.description || 'Browse premium products at NovaCart.'} />

      {/* Header (category pages get a banner image) */}
      {category ? (
        <section className="container-x pt-8">
          <div className="relative overflow-hidden rounded-[2rem] bg-stone-900 px-8 py-14 sm:px-12">
            <Img src={category.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
            <div className="relative">
              <p className="eyebrow !text-brand-300">Category</p>
              <h1 className="mt-2 font-display text-4xl font-semibold !text-white sm:text-5xl">{category.name}</h1>
              <p className="mt-3 max-w-lg text-stone-200">{category.description}</p>
            </div>
          </div>
        </section>
      ) : (
        <section className="container-x pt-10">
          <p className="eyebrow">{t('shop')}</p>
          <h1 className="mt-2 section-title">{title}</h1>
        </section>
      )}

      <div className="container-x mt-8 grid gap-10 lg:grid-cols-[16rem_1fr]">
        <aside className="hidden lg:block" aria-label={t('filters')}>
          <div className="sticky top-28">
            <FiltersPanel params={params} setParam={setParam} categories={categories || []} facets={facets} activeCategory={categorySlug} />
          </div>
        </aside>

        <div>
          {/* Toolbar */}
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <button type="button" className="btn-outline lg:hidden" onClick={() => setDrawerOpen(true)}>
              <FiFilter /> {t('filters')} {activeFilters.length > 0 && `(${activeFilters.length})`}
            </button>
            <p className="text-sm text-stone-500">
              {loading ? 'Loading…' : `${data?.count ?? 0} ${t('results')}`}
            </p>
            <div className="ml-auto flex items-center gap-2">
              <label htmlFor="sort" className="hidden text-sm text-stone-500 sm:block">{t('sort_by')}</label>
              <select id="sort" value={params.get('ordering') || ''} onChange={(e) => setParam('ordering', e.target.value)} className="input !w-auto !rounded-full !py-2 pr-8">
                {SORT_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
          </div>

          {/* Active filter chips */}
          {activeFilters.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center gap-2">
              {activeFilters.map((k) => (
                <button key={k} type="button" onClick={() => setParam(k, '')} className="badge border border-stone-300 py-1.5 pl-3 pr-2 text-stone-700 hover:border-stone-900 dark:border-stone-700 dark:text-stone-300">
                  {k.replace('_', ' ')}: {params.get(k)} <FiX />
                </button>
              ))}
              <button type="button" onClick={() => setParams({})} className="text-sm font-semibold text-brand-600 hover:underline">{t('clear_all')}</button>
            </div>
          )}

          {error ? (
            <ErrorBox message={error} onRetry={reload} />
          ) : !loading && data?.results?.length === 0 ? (
            <EmptyState icon={FiSearch} title="No products found" text="Try removing a filter or searching for something else." action={<button type="button" className="btn-primary" onClick={() => setParams({})}>{t('clear_all')}</button>} />
          ) : (
            <ProductGrid products={data?.results || []} loading={loading} columns={3} skeletons={9} />
          )}

          <Pagination
            page={page}
            totalPages={data?.total_pages}
            onChange={(p) => {
              const next = new URLSearchParams(params);
              next.set('page', p);
              setParams(next);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      </div>

      {/* Mobile filter drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div className="fixed inset-0 z-50 bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawerOpen(false)} />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              className="fixed inset-y-0 right-0 z-50 w-80 max-w-[90vw] overflow-y-auto bg-cream p-6 dark:bg-stone-950"
              aria-label={t('filters')}
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold">{t('filters')}</h2>
                <button type="button" className="icon-btn" onClick={() => setDrawerOpen(false)} aria-label="Close filters"><FiX /></button>
              </div>
              <FiltersPanel params={params} setParam={setParam} categories={categories || []} facets={facets} activeCategory={categorySlug} />
              <button type="button" className="btn-primary mt-8 w-full" onClick={() => setDrawerOpen(false)}>Show results</button>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </Page>
  );
}
