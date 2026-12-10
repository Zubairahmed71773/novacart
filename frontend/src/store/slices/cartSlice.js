import { createSlice } from '@reduxjs/toolkit';

/**
 * The cart lives in the browser (saved to localStorage), so guests can shop too.
 * Prices here are only for display - the server recalculates everything at checkout.
 */
const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [], coupon: null },
  reducers: {
    addToCart(state, action) {
      const { product, quantity = 1 } = action.payload;
      const existing = state.items.find((i) => i.id === product.id);
      const max = Math.min(product.stock ?? 20, 20);
      if (existing) {
        existing.quantity = Math.min(existing.quantity + quantity, max);
      } else {
        state.items.push({
          id: product.id,
          slug: product.slug,
          name: product.name,
          brand: product.brand,
          image: product.image,
          price: Number(product.price),
          stock: product.stock,
          quantity: Math.min(quantity, max),
        });
      }
    },
    updateQuantity(state, action) {
      const { id, quantity } = action.payload;
      const item = state.items.find((i) => i.id === id);
      if (item) item.quantity = Math.max(1, Math.min(quantity, Math.min(item.stock ?? 20, 20)));
    },
    removeFromCart(state, action) {
      state.items = state.items.filter((i) => i.id !== action.payload);
    },
    clearCart(state) {
      state.items = [];
      state.coupon = null;
    },
    applyCoupon(state, action) {
      state.coupon = action.payload;
    },
    removeCoupon(state) {
      state.coupon = null;
    },
  },
});

export const { addToCart, updateQuantity, removeFromCart, clearCart, applyCoupon, removeCoupon } = cartSlice.actions;

export const selectCartItems = (state) => state.cart.items;
export const selectCartCount = (state) => state.cart.items.reduce((sum, i) => sum + i.quantity, 0);
export const selectCartSubtotal = (state) => state.cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);

/** Same rules as the backend (apps/orders/services.py -> calculate_totals). */
export function calculateTotals(subtotal, coupon, config) {
  const cfg = config || { tax_rate: 0.05, shipping_fee: 9.99, free_shipping_threshold: 100 };
  let discount = 0;
  if (coupon) {
    discount = coupon.discount_type === 'percent' ? (subtotal * Number(coupon.value)) / 100 : Number(coupon.value);
    discount = Math.min(discount, subtotal);
  }
  const afterDiscount = subtotal - discount;
  const shipping = subtotal === 0 || afterDiscount >= cfg.free_shipping_threshold ? 0 : cfg.shipping_fee;
  const tax = afterDiscount * cfg.tax_rate;
  const round = (n) => Math.round(n * 100) / 100;
  return {
    subtotal: round(subtotal),
    discount: round(discount),
    shipping: round(shipping),
    tax: round(tax),
    total: round(afterDiscount + shipping + tax),
  };
}

export default cartSlice.reducer;
