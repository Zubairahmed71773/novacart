import { createSlice } from '@reduxjs/toolkit';

const prefersDark = typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    theme: prefersDark ? 'dark' : 'light',
    lang: 'en',
    chatOpen: false,
    storeConfig: null,
  },
  reducers: {
    toggleTheme(state) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
    },
    setLang(state, action) {
      state.lang = action.payload;
    },
    setChatOpen(state, action) {
      state.chatOpen = action.payload;
    },
    setStoreConfig(state, action) {
      state.storeConfig = action.payload;
    },
  },
});

export const { toggleTheme, setLang, setChatOpen, setStoreConfig } = uiSlice.actions;
export default uiSlice.reducer;
