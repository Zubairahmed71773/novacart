import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { FiHeart } from 'react-icons/fi';
import { EmptyState, Page, Seo } from '../components/common';
import ProductGrid from '../components/product/ProductGrid';
import useT from '../i18n/useT';

export default function Wishlist() {
  const t = useT();
  const { items, loaded } = useSelector((s) => s.wishlist);

  return (
    <Page className="container-x py-10">
      <Seo title={t('wishlist')} />
      <h1 className="section-title">{t('wishlist')}</h1>
      <p className="mt-2 text-stone-500">{items.length} saved item{items.length === 1 ? '' : 's'}</p>
      <div className="mt-8">
        {loaded && items.length === 0 ? (
          <EmptyState icon={FiHeart} title="Your wishlist is empty" text="Tap the heart on any product to save it for later." action={<Link to="/products" className="btn-primary">Discover products</Link>} />
        ) : (
          <ProductGrid products={items} loading={!loaded} />
        )}
      </div>
    </Page>
  );
}
