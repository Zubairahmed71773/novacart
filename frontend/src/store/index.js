import { configureStore } from '@reduxjs/toolkit';

import authReducer from './slices/authSlice';
import cartReducer from './slices/cartSlice';
import compareReducer from './slices/compareSlice';
import notificationReducer from './slices/notificationSlice';
import uiReducer from './slices/uiSlice';
import wishlistReducer from './slices/wishlistSlice';

// Parts of the state we keep after a page refresh.
const PERSISTED = { cart: 'lc_cart', compare: 'lc_compare', ui: 'lc_ui' };

function load(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

const preloadedState = {};
Object.entries(PERSISTED).forEach(([slice, key]) => {
  const saved = load(key);
  if (saved) preloadedState[slice] = saved;
});
if (preloadedState.ui) {
  // never restore temporary UI flags
  preloadedState.ui = { ...preloadedState.ui, chatOpen: false, storeConfig: null };
}

export const store = configureStore({
  reducer: {
    auth: authReducer,
    cart: cartReducer,
    wishlist: wishlistReducer,
    compare: compareReducer,
    ui: uiReducer,
    notifications: notificationReducer,
  },
  preloadedState,
});

let saveTimer;
store.subscribe(() => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const state = store.getState();
    try {
      localStorage.setItem(PERSISTED.cart, JSON.stringify(state.cart));
      localStorage.setItem(PERSISTED.compare, JSON.stringify(state.compare));
      localStorage.setItem(PERSISTED.ui, JSON.stringify({ theme: state.ui.theme, lang: state.ui.lang }));
    } catch {
      /* storage full or blocked - ignore */
    }
  }, 300);
});
