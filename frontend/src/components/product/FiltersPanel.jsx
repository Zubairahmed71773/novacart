import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaStar } from 'react-icons/fa';
import useT from '../../i18n/useT';

/**
 * Sidebar filters. Everything is stored in the URL (?min_price=..&brand=..),
 * so filtered pages can be bookmarked and shared.
 */
export default function FiltersPanel({ params, setParam, categories = [], facets, activeCategory }) {
  const t = useT();
  const [minPrice, setMinPrice] = useState(params.get('min_price') || '');
  const [maxPrice, setMaxPrice] = useState(params.get('max_price') || '');
  const brands = (params.get('brand') || '').split(',').filter(Boolean);

  useEffect(() => {
    setMinPrice(params.get('min_price') || '');
    setMaxPrice(params.get('max_price') || '');
  }, [params]);

  const toggleBrand = (brand) => {
    const next = brands.includes(brand) ? brands.filter((b) => b !== brand) : [...brands, brand];
    setParam('brand', next.join(','));
  };

  return (
    <div className="space-y-8">
      <FilterGroup title={t('categories')}>
        <ul className="space-y-1">
          <li>
            <Link to="/products" className={`block rounded-lg px-3 py-2 text-sm ${!activeCategory ? 'bg-stone-900 font-semibold text-white dark:bg-white dark:text-stone-900' : 'hover:bg-stone-100 dark:hover:bg-stone-800'}`}>
              All products
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                to={`/category/${c.slug}`}
                className={`flex justify-between rounded-lg px-3 py-2 text-sm ${activeCategory === c.slug ? 'bg-stone-900 font-semibold text-white dark:bg-white dark:text-stone-900' : 'hover:bg-stone-100 dark:hover:bg-stone-800'}`}
              >
                {c.name} <span className="opacity-60">{c.product_count}</span>
              </Link>
            </li>
          ))}
        </ul>
      </FilterGroup>

      <FilterGroup title={t('price')}>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setParam({ min_price: minPrice, max_price: maxPrice });
          }}
        >
          <label className="sr-only" htmlFor="min-price">Minimum price</label>
          <input id="min-price" type="number" min="0" inputMode="numeric" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder={facets ? `$${Math.floor(facets.price_min)}` : 'Min'} className="input !px-3" />
          <span className="text-stone-400">-</span>
          <label className="sr-only" htmlFor="max-price">Maximum price</label>
          <input id="max-price" type="number" min="0" inputMode="numeric" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder={facets ? `$${Math.ceil(facets.price_max)}` : 'Max'} className="input !px-3" />
          <button type="submit" className="btn-primary !px-3.5" aria-label="Apply price filter">Go</button>
        </form>
      </FilterGroup>

      <FilterGroup title={t('rating')}>
        <div className="space-y-1">
          {[4, 3, 2].map((r) => (
            <label key={r} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-stone-100 dark:hover:bg-stone-800">
              <input type="radio" name="rating" checked={params.get('rating') === String(r)} onChange={() => setParam('rating', String(r))} className="accent-brand-500" />
              <span className="flex text-brand-500">{[...Array(r)].map((_, i) => <FaStar key={i} />)}</span>& up
            </label>
          ))}
        </div>
      </FilterGroup>

      {facets?.brands?.length > 0 && (
        <FilterGroup title={t('brand')}>
          <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
            {facets.brands.map(({ brand, count }) => (
              <label key={brand} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-stone-100 dark:hover:bg-stone-800">
                <input type="checkbox" checked={brands.includes(brand)} onChange={() => toggleBrand(brand)} className="h-4 w-4 rounded accent-brand-500" />
                <span className="flex-1">{brand}</span>
                <span className="text-xs text-stone-400">{count}</span>
              </label>
            ))}
          </div>
        </FilterGroup>
      )}

      <FilterGroup title="Availability">
        <Toggle label="In stock only" checked={params.get('in_stock') === 'true'} onChange={(v) => setParam('in_stock', v ? 'true' : '')} />
        <Toggle label="On sale" checked={params.get('on_sale') === 'true'} onChange={(v) => setParam('on_sale', v ? 'true' : '')} />
      </FilterGroup>
    </div>
  );
}

function FilterGroup({ title, children }) {
  return (
    <fieldset>
      <legend className="mb-3 text-xs font-semibold uppercase tracking-wider text-stone-500">{title}</legend>
      {children}
    </fieldset>
  );
}

function Toggle({ label, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between py-1.5 text-sm">
      {label}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-brand-500' : 'bg-stone-300 dark:bg-stone-700'}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[1.375rem]' : 'left-0.5'}`} />
      </button>
    </label>
  );
}
