import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { wishlistApi } from '../../api/services';
import { logout } from './authSlice';

export const fetchWishlist = createAsyncThunk('wishlist/fetch', () => wishlistApi.list());

export const toggleWishlist = createAsyncThunk('wishlist/toggle', async (product) => {
  const res = await wishlistApi.toggle(product.id);
  return { ...res, product };
});

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState: { items: [], loaded: false },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlist.fulfilled, (state, action) => {
        state.items = action.payload.map((w) => w.product);
        state.loaded = true;
      })
      .addCase(toggleWishlist.fulfilled, (state, action) => {
        const { added, product } = action.payload;
        if (added) state.items.unshift(product);
        else state.items = state.items.filter((p) => p.id !== product.id);
      })
      .addCase(logout.fulfilled, (state) => {
        state.items = [];
        state.loaded = false;
      });
  },
});

export const selectWishlist = (state) => state.wishlist.items;
export const selectIsWishlisted = (id) => (state) => state.wishlist.items.some((p) => p.id === id);
export default wishlistSlice.reducer;
