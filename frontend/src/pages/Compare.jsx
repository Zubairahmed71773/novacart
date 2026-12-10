import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { FiRepeat, FiX } from 'react-icons/fi';

import { EmptyState, Img, Page, PageLoader, Price, Seo, Stars } from '../components/common';
import { productApi } from '../api/services';
import useFetch from '../hooks/useFetch';
import { addToCart } from '../store/slices/cartSlice';
import { toggleCompare } from '../store/slices/compareSlice';

/** Side-by-side product comparison (up to 4 products). */
export default function Compare() {
  const dispatch = useDispatch();
  const picked = useSelector((s) => s.compare.items);
  const slugs = picked.map((p) => p.slug).join(',');
  // Load full details (with specifications) for every picked product.
  const { data: products, loading } = useFetch(() => Promise.all(picked.map((p) => productApi.get(p.slug))), [slugs]);

  if (picked.length === 0) {
    return (
      <Page className="container-x">
        <Seo title="Compare products" />
        <EmptyState icon={FiRepeat} title="Nothing to compare yet" text="Click the compare icon on up to 4 products to see them side by side." action={<Link to="/products" className="btn-primary">Browse products</Link>} />
      </Page>
    );
  }
  if (loading || !products) return <PageLoader />;

  const specKeys = [...new Set(products.flatMap((p) => Object.keys(p.specifications || {})))];
  const rows = [
    ['Price', (p) => <Price price={p.price} compareAt={p.compare_at_price} />],
    ['Rating', (p) => <Stars value={Number(p.rating_avg)} count={p.rating_count} />],
    ['Brand', (p) => p.brand],
    ['Category', (p) => p.category.name],
    ['Sold by', (p) => p.vendor?.name || '-'],
    ['Availability', (p) => (p.in_stock ? <span className="text-emerald-600">In stock ({p.stock})</span> : <span className="text-red-600">Out of stock</span>)],
    ...specKeys.map((k) => [k, (p) => p.specifications?.[k] || '-']),
  ];

  return (
    <Page className="container-x py-10">
      <Seo title="Compare products" />
      <h1 className="section-title">Compare products</h1>
      <div className="mt-8 overflow-x-auto rounded-2xl border border-stone-200 dark:border-stone-800">
        <table className="w-full min-w-[40rem] text-sm">
          <thead>
            <tr>
              <th className="w-40 bg-stone-50 p-4 text-left dark:bg-stone-900" scope="col"><span className="sr-only">Feature</span></th>
              {products.map((p) => (
                <th key={p.id} scope="col" className="relative p-4 align-top font-normal">
                  <button type="button" className="icon-btn absolute right-2 top-2 !h-8 !w-8" onClick={() => dispatch(toggleCompare(p))} aria-label={`Remove ${p.name}`}><FiX /></button>
                  <Img src={p.image} alt={p.name} className="mx-auto aspect-square w-32 rounded-xl object-cover" />
                  <Link to={`/products/${p.slug}`} className="mt-3 block font-semibold hover:text-brand-600">{p.name}</Link>
                  <button type="button" className="btn-primary mt-3 !py-2" disabled={!p.in_stock} onClick={() => { dispatch(addToCart({ product: p })); toast.success('Added to cart'); }}>
                    Add to cart
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, render]) => (
              <tr key={label} className="border-t border-stone-200 dark:border-stone-800">
                <th scope="row" className="bg-stone-50 p-4 text-left font-medium text-stone-500 dark:bg-stone-900">{label}</th>
                {products.map((p) => <td key={p.id} className="p-4 text-center">{render(p)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Page>
  );
}
