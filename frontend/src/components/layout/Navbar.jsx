import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiGlobe, FiGrid, FiHeart, FiLogOut, FiMenu, FiMoon, FiPackage, FiSearch, FiShoppingBag, FiSun, FiUser, FiX,
} from 'react-icons/fi';

import { Logo } from '../common';
import SearchBar from '../product/SearchBar';
import NotificationBell from './NotificationBell';
import { logout } from '../../store/slices/authSlice';
import { selectCartCount } from '../../store/slices/cartSlice';
import { setLang, toggleTheme } from '../../store/slices/uiSlice';
import { LANGUAGES } from '../../i18n/translations';
import useT from '../../i18n/useT';

const NAV_LINKS = [
  { to: '/home', key: 'home' },
  { to: '/products', key: 'shop' },
  { to: '/products?on_sale=true', key: 'sale' },
  { to: '/about', key: 'about' },
  { to: '/contact', key: 'contact' },
];

function useClickOutside(ref, onOutside) {
  useEffect(() => {
    const handler = (e) => ref.current && !ref.current.contains(e.target) && onOutside();
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [ref, onOutside]);
}

export default function Navbar() {
  const t = useT();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((s) => s.auth.user);
  const { theme, lang } = useSelector((s) => s.ui);
  const cartCount = useSelector(selectCartCount);
  const wishCount = useSelector((s) => s.wishlist.items.length);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef(null);
  const langRef = useRef(null);
  useClickOutside(menuRef, () => setMenuOpen(false));
  useClickOutside(langRef, () => setLangOpen(false));

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close menus when the page changes
  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await dispatch(logout());
    navigate('/');
  };

  return (
    <>
      {/* Announcement bar */}
      <div className="bg-stone-900 px-4 py-2 text-center text-xs font-medium text-stone-200 dark:bg-black">
        {t('free_shipping_banner')}
      </div>

      <header
        className={`sticky top-0 z-40 border-b transition-all duration-300 ${
          scrolled
            ? 'border-stone-200/80 bg-cream/85 shadow-sm backdrop-blur-xl dark:border-stone-800 dark:bg-stone-950/85'
            : 'border-transparent bg-cream dark:bg-stone-950'
        }`}
      >
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2">
          Skip to content
        </a>
        <div className="container-x flex h-16 items-center gap-4 lg:h-20">
          <button type="button" className="icon-btn lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu">
            <FiMenu className="text-xl" />
          </button>
          <Logo />

          <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Main">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end
                className={({ isActive }) =>
                  `rounded-full px-3.5 py-2 text-sm font-medium transition ${
                    isActive ? 'text-stone-900 dark:text-white' : 'text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white'
                  } ${link.key === 'sale' ? '!text-red-600 dark:!text-red-400' : ''}`
                }
              >
                {t(link.key)}
              </NavLink>
            ))}
          </nav>

          <SearchBar className="ml-auto hidden w-full max-w-sm md:block" />

          <div className="ml-auto flex items-center gap-0.5 md:ml-2">
            <button type="button" className="icon-btn md:hidden" onClick={() => setSearchOpen((s) => !s)} aria-label="Search">
              <FiSearch className="text-lg" />
            </button>

            <div ref={langRef} className="relative hidden sm:block">
              <button type="button" className="icon-btn" onClick={() => setLangOpen((o) => !o)} aria-label={t('language')} aria-expanded={langOpen}>
                <FiGlobe className="text-lg" />
              </button>
              {langOpen && (
                <div className="card absolute right-0 top-12 z-50 w-36 p-1 shadow-soft">
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => {
                        dispatch(setLang(l.code));
                        setLangOpen(false);
                      }}
                      className={`w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-stone-100 dark:hover:bg-stone-800 ${lang === l.code ? 'font-semibold text-brand-600' : ''}`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button type="button" className="icon-btn" onClick={() => dispatch(toggleTheme())} aria-label={theme === 'dark' ? t('light_mode') : t('dark_mode')}>
              {theme === 'dark' ? <FiSun className="text-lg" /> : <FiMoon className="text-lg" />}
            </button>

            {user && <NotificationBell />}

            <Link to="/wishlist" className="icon-btn hidden sm:inline-flex" aria-label={`${t('wishlist')} (${wishCount})`}>
              <FiHeart className="text-lg" />
              {wishCount > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500" />}
            </Link>

            <Link to="/cart" className="icon-btn" aria-label={`${t('cart')} (${cartCount} items)`}>
              <FiShoppingBag className="text-lg" />
              <AnimatePresence>
                {cartCount > 0 && (
                  <motion.span
                    key={cartCount}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white"
                  >
                    {cartCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </Link>

            {user ? (
              <div ref={menuRef} className="relative ml-1">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="grid h-9 w-9 place-items-center rounded-full bg-brand-500 text-sm font-bold uppercase text-white ring-2 ring-white dark:ring-stone-900"
                  aria-label="Account menu"
                  aria-expanded={menuOpen}
                >
                  {(user.full_name || user.email).charAt(0)}
                </button>
                <AnimatePresence>
                  {menuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="card absolute right-0 top-12 z-50 w-60 p-2 shadow-soft"
                    >
                      <div className="px-3 py-2">
                        <p className="truncate font-semibold">{user.full_name || 'My account'}</p>
                        <p className="truncate text-xs text-stone-500">{user.email}</p>
                      </div>
                      <hr className="my-1 border-stone-100 dark:border-stone-800" />
                      <MenuLink to="/profile" icon={FiUser}>{t('profile')}</MenuLink>
                      <MenuLink to="/orders" icon={FiPackage}>{t('orders')}</MenuLink>
                      <MenuLink to="/wishlist" icon={FiHeart}>{t('wishlist')}</MenuLink>
                      {user.is_staff && <MenuLink to="/admin" icon={FiGrid}>{t('admin')}</MenuLink>}
                      <hr className="my-1 border-stone-100 dark:border-stone-800" />
                      <button type="button" onClick={handleLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10">
                        <FiLogOut /> {t('logout')}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link to="/login" className="btn-primary ml-2 hidden !py-2 sm:inline-flex">
                {t('login')}
              </Link>
            )}
          </div>
        </div>

        {/* Mobile search */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-visible px-4 pb-3 md:hidden">
              <SearchBar onDone={() => setSearchOpen(false)} />
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 flex w-80 max-w-[85vw] flex-col bg-cream p-6 dark:bg-stone-950 lg:hidden"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              aria-label="Mobile menu"
            >
              <div className="mb-8 flex items-center justify-between">
                <Logo />
                <button type="button" className="icon-btn" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                  <FiX className="text-xl" />
                </button>
              </div>
              <nav className="flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <Link key={link.to} to={link.to} className="rounded-xl px-4 py-3 text-lg font-medium hover:bg-stone-100 dark:hover:bg-stone-900">
                    {t(link.key)}
                  </Link>
                ))}
                <Link to="/wishlist" className="rounded-xl px-4 py-3 text-lg font-medium hover:bg-stone-100 dark:hover:bg-stone-900">{t('wishlist')}</Link>
                <Link to="/track" className="rounded-xl px-4 py-3 text-lg font-medium hover:bg-stone-100 dark:hover:bg-stone-900">{t('track_order')}</Link>
              </nav>
              <div className="mt-6 flex flex-wrap gap-2">
                {LANGUAGES.map((l) => (
                  <button key={l.code} type="button" onClick={() => dispatch(setLang(l.code))} className={`badge border py-1.5 ${lang === l.code ? 'border-brand-500 text-brand-600' : 'border-stone-300 dark:border-stone-700'}`}>
                    {l.label}
                  </button>
                ))}
              </div>
              <div className="mt-auto">
                {user ? (
                  <button type="button" onClick={handleLogout} className="btn-outline w-full">{t('logout')}</button>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <Link to="/login" className="btn-outline">{t('login')}</Link>
                    <Link to="/register" className="btn-primary">{t('register')}</Link>
                  </div>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

function MenuLink({ to, icon: Icon, children }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-stone-100 dark:hover:bg-stone-800">
      <Icon className="text-stone-500" /> {children}
    </Link>
  );
}
