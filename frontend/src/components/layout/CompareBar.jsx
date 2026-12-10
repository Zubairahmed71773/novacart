import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FiX } from 'react-icons/fi';
import { clearCompare, toggleCompare } from '../../store/slices/compareSlice';
import { Img } from '../common';

/** Floating tray showing products picked for comparison. */
export default function CompareBar() {
  const dispatch = useDispatch();
  const items = useSelector((s) => s.compare.items);

  return (
    <AnimatePresence>
      {items.length > 0 && (
        <motion.div
          initial={{ y: 100 }}
          animate={{ y: 0 }}
          exit={{ y: 100 }}
          className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-20"
        >
          <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-stone-200 bg-white/95 p-2 pl-3 shadow-soft backdrop-blur dark:border-stone-800 dark:bg-stone-900/95">
          <div className="flex -space-x-2">
            {items.map((p) => (
              <button key={p.id} type="button" onClick={() => dispatch(toggleCompare(p))} className="group relative" aria-label={`Remove ${p.name} from compare`}>
                <Img src={p.image} alt={p.name} className="h-9 w-9 rounded-full border-2 border-white object-cover dark:border-stone-900" />
                <span className="absolute inset-0 hidden place-items-center rounded-full bg-black/50 text-white group-hover:grid"><FiX /></span>
              </button>
            ))}
          </div>
          <Link to="/compare" className="btn-primary whitespace-nowrap !py-2">Compare ({items.length})</Link>
          <button type="button" className="icon-btn !h-8 !w-8" onClick={() => dispatch(clearCompare())} aria-label="Clear compare list"><FiX /></button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
