import { createSlice } from '@reduxjs/toolkit';

export const MAX_COMPARE = 4;

const compareSlice = createSlice({
  name: 'compare',
  initialState: { items: [] },
  reducers: {
    toggleCompare(state, action) {
      const product = action.payload;
      const exists = state.items.some((p) => p.id === product.id);
      if (exists) state.items = state.items.filter((p) => p.id !== product.id);
      else if (state.items.length < MAX_COMPARE) state.items.push({ id: product.id, slug: product.slug, name: product.name, image: product.image });
    },
    clearCompare(state) {
      state.items = [];
    },
  },
});

export const { toggleCompare, clearCompare } = compareSlice.actions;
export default compareSlice.reducer;
