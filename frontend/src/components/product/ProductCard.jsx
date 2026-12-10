import { memo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiHeart, FiShoppingBag, FiRepeat } from 'react-icons/fi';
import { FaHeart } from 'react-icons/fa';

import { Img, Price, Stars } from '../common';
import { addToCart } from '../../store/slices/cartSlice';
import { toggleWishlist } from '../../store/slices/wishlistSlice';
import { toggleCompare, MAX_COMPARE } from '../../store/slices/compareSlice';
import useT from '../../i18n/useT';

function ProductCard({ product, index = 0 }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const t = useT();
  const user = useSelector((s) => s.auth.user);
  const wished = useSelector((s) => s.wishlist.items.some((p) => p.id === product.id));
  const compareItems = useSelector((s) => s.compare.items);
  const comparing = compareItems.some((p) => p.id === product.id);

  const handleAdd = () => {
    dispatch(addToCart({ product }));
    toast.success(t('added_to_cart'));
  };

  const handleWish = () => {
    if (!user) {
      toast('Log in to save items to your wishlist');
      navigate('/login');
      return;
    }
    dispatch(toggleWishlist(product))
      .unwrap()
      .then((res) => toast.success(res.added ? 'Saved to wishlist' : 'Removed from wishlist'))
      .catch(() => toast.error('Could not update wishlist'));
  };

  const handleCompare = () => {
    if (!comparing && compareItems.length >= MAX_COMPARE) {
      toast.error(`You can compare up to ${MAX_COMPARE} products`);
      return;
    }
    dispatch(toggleCompare(product));
    toast.success(comparing ? 'Removed from compare' : 'Added to compare');
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.4, delay: (index % 4) * 0.06 }}
      className="group relative flex flex-col"
    >
      <div className="relative overflow-hidden rounded-2xl bg-stone-100 dark:bg-stone-900">
        <Link to={`/products/${product.slug}`} aria-label={product.name}>
          <Img
            src={product.image}
            alt={product.name}
            className="aspect-[4/5] w-full object-cover transition duration-700 group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {product.discount_percent > 0 && <span className="badge bg-red-600 text-white">-{product.discount_percent}%</span>}
          {product.is_featured && <span className="badge bg-stone-900/85 text-white backdrop-blur">{t('featured')}</span>}
          {!product.in_stock && <span className="badge bg-white/90 text-stone-700">{t('out_of_stock')}</span>}
        </div>

        {/* Quick actions */}
        <div className="absolute right-3 top-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={handleWish}
            aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}
            className="grid h-9 w-9 place-items-center rounded-full bg-white/90 text-stone-800 shadow-sm backdrop-blur transition hover:scale-110 dark:bg-stone-900/90 dark:text-white"
          >
            {wished ? <FaHeart className="text-red-500" /> : <FiHeart />}
          </button>
          <button
            type="button"
            onClick={handleCompare}
            aria-label="Compare"
            aria-pressed={comparing}
            className={`grid h-9 w-9 place-items-center rounded-full shadow-sm backdrop-blur transition hover:scale-110 sm:opacity-0 sm:group-hover:opacity-100 ${
              comparing ? 'bg-brand-500 text-white sm:opacity-100' : 'bg-white/90 text-stone-800 dark:bg-stone-900/90 dark:text-white'
            }`}
          >
            <FiRepeat />
          </button>
        </div>

        {/* Add to cart slides up on hover (always visible on touch screens) */}
        <div className="absolute inset-x-3 bottom-3 transition duration-300 sm:translate-y-3 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100">
          <button type="button" onClick={handleAdd} disabled={!product.in_stock} className="btn-primary w-full shadow-lg">
            <FiShoppingBag /> {product.in_stock ? t('add_to_cart') : t('out_of_stock')}
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-1 flex-col gap-1 px-1">
        <p className="text-xs font-medium uppercase tracking-wider text-stone-500">{product.brand || product.category?.name}</p>
        <Link to={`/products/${product.slug}`} className="line-clamp-1 font-semibold text-stone-900 hover:text-brand-600 dark:text-white">
          {product.name}
        </Link>
        <Stars value={Number(product.rating_avg)} count={product.rating_count} size={12} />
        <Price price={product.price} compareAt={product.compare_at_price} />
      </div>
    </motion.article>
  );
}

export default memo(ProductCard);
