import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FiSearch, FiArrowUpRight } from 'react-icons/fi';

import { productApi } from '../../api/services';
import useDebounce from '../../hooks/useDebounce';
import useT from '../../i18n/useT';
import { formatPrice } from '../../utils/format';
import { Img, Spinner } from '../common';

/**
 * Live search with suggestions.
 * Keyboard friendly: arrow keys to move, Enter to open, Escape to close.
 */
export default function SearchBar({ className = '', onDone }) {
  const t = useT();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ products: [], categories: [] });
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const debounced = useDebounce(query.trim(), 250);
  const boxRef = useRef(null);

  useEffect(() => {
    if (debounced.length < 2) {
      setResults({ products: [], categories: [] });
      return;
    }
    let cancelled = false;
    setLoading(true);
    productApi
      .suggest(debounced)
      .then((data) => !cancelled && setResults(data))
      .catch(() => {})
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [debounced]);

  // Close when clicking outside
  useEffect(() => {
    const close = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const finish = (path) => {
    setOpen(false);
    setQuery('');
    setActive(-1);
    navigate(path);
    onDone?.();
  };

  const submit = (e) => {
    e.preventDefault();
    if (active >= 0 && results.products[active]) return finish(`/products/${results.products[active].slug}`);
    if (query.trim()) finish(`/products?search=${encodeURIComponent(query.trim())}`);
  };

  const onKeyDown = (e) => {
    const count = results.products.length;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => (a + 1) % Math.max(count, 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => (a <= 0 ? count - 1 : a - 1));
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const showPanel = open && query.trim().length >= 2;

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <form onSubmit={submit} role="search">
        <label htmlFor="site-search" className="sr-only">Search products</label>
        <FiSearch className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" />
        <input
          id="site-search"
          type="search"
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={t('search_placeholder')}
          className="input rounded-full !bg-stone-100 pl-11 pr-10 dark:!bg-stone-900"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls="search-suggestions"
          aria-autocomplete="list"
        />
        {loading && <Spinner className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2" />}
      </form>

      <AnimatePresence>
        {showPanel && (
          <motion.div
            id="search-suggestions"
            role="listbox"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="card absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden p-2 shadow-soft"
          >
            {results.categories.length > 0 && (
              <div className="flex flex-wrap gap-2 px-2 pb-2 pt-1">
                {results.categories.map((c) => (
                  <button key={c.slug} type="button" onClick={() => finish(`/category/${c.slug}`)} className="badge bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-stone-800 dark:text-brand-300">
                    {c.name}
                  </button>
                ))}
              </div>
            )}
            {results.products.map((p, i) => (
              <button
                key={p.id}
                type="button"
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => finish(`/products/${p.slug}`)}
                className={`flex w-full items-center gap-3 rounded-xl p-2 text-left transition ${i === active ? 'bg-stone-100 dark:bg-stone-800' : ''}`}
              >
                <Img src={p.image} alt={p.name} className="h-12 w-12 flex-none rounded-lg object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{p.name}</span>
                  <span className="text-xs text-stone-500">{p.brand}</span>
                </span>
                <span className="text-sm font-semibold">{formatPrice(p.price)}</span>
              </button>
            ))}
            {!loading && results.products.length === 0 && (
              <p className="px-3 py-4 text-sm text-stone-500">No products match "{query}".</p>
            )}
            <button type="button" onClick={submit} className="mt-1 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-700 hover:bg-brand-50 dark:text-brand-400 dark:hover:bg-stone-800">
              See all results for "{query.trim()}" <FiArrowUpRight />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
