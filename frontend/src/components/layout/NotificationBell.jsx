import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { FiBell } from 'react-icons/fi';

import { fetchNotifications, markAllRead, markRead } from '../../store/slices/notificationSlice';
import { setChatOpen } from '../../store/slices/uiSlice';
import useT from '../../i18n/useT';
import { timeAgo } from '../../utils/format';

const POLL_MS = 20000; // check for new notifications every 20 seconds

/**
 * Real-time notifications using lightweight polling - works on any free host
 * (no WebSocket server needed). A toast pops up when something new arrives.
 */
export default function NotificationBell() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const t = useT();
  const { items, unread } = useSelector((s) => s.notifications);
  const [open, setOpen] = useState(false);
  const lastTopId = useRef(null);
  const boxRef = useRef(null);

  useEffect(() => {
    const load = () =>
      dispatch(fetchNotifications())
        .unwrap()
        .then((data) => {
          const newest = data.results[0];
          if (newest && lastTopId.current !== null && newest.id !== lastTopId.current && !newest.is_read) {
            toast(`🔔 ${newest.title}`);
          }
          lastTopId.current = newest ? newest.id : 0;
        })
        .catch(() => {});
    load();
    const timer = setInterval(() => document.visibilityState === 'visible' && load(), POLL_MS);
    return () => clearInterval(timer);
  }, [dispatch]);

  useEffect(() => {
    const close = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const openNotification = (n) => {
    dispatch(markRead(n.id));
    setOpen(false);
    if (n.link === '?chat=open') dispatch(setChatOpen(true));
    else if (n.link) navigate(n.link);
  };

  return (
    <div ref={boxRef} className="relative">
      <button type="button" className="icon-btn" onClick={() => setOpen((o) => !o)} aria-label={`${t('notifications')} (${unread} unread)`} aria-expanded={open}>
        <FiBell className="text-lg" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            className="card absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden shadow-soft"
          >
            <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3 dark:border-stone-800">
              <h3 className="font-semibold">{t('notifications')}</h3>
              {unread > 0 && (
                <button type="button" onClick={() => dispatch(markAllRead())} className="text-xs font-semibold text-brand-600 hover:underline">
                  {t('mark_all_read')}
                </button>
              )}
            </div>
            <ul className="max-h-96 overflow-y-auto">
              {items.length === 0 && <li className="px-4 py-10 text-center text-sm text-stone-500">{t('no_notifications')}</li>}
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => openNotification(n)}
                    className={`flex w-full gap-3 px-4 py-3 text-left transition hover:bg-stone-50 dark:hover:bg-stone-800 ${n.is_read ? '' : 'bg-brand-50/60 dark:bg-brand-500/5'}`}
                  >
                    <span className={`mt-1.5 h-2 w-2 flex-none rounded-full ${n.is_read ? 'bg-transparent' : 'bg-brand-500'}`} />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">{n.title}</span>
                      <span className="block text-sm text-stone-600 dark:text-stone-400">{n.message}</span>
                      <span className="mt-1 block text-xs text-stone-400">{timeAgo(n.created_at)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
