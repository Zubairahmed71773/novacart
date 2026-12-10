import ProductCard from './ProductCard';
import { ProductCardSkeleton } from '../common';

/** Responsive grid: 2 columns on phones, 3 on tablets, 4 on desktops. */
export default function ProductGrid({ products = [], loading = false, skeletons = 8, columns = 4 }) {
  const cols = columns === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4';
  return (
    <div className={`grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 ${cols}`}>
      {loading
        ? Array.from({ length: skeletons }).map((_, i) => <ProductCardSkeleton key={i} />)
        : products.map((product, i) => <ProductCard key={product.id} product={product} index={i} />)}
    </div>
  );
}
