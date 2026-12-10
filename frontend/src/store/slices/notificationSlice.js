import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { notificationApi } from '../../api/services';
import { logout } from './authSlice';

export const fetchNotifications = createAsyncThunk('notifications/fetch', () => notificationApi.list());
export const markAllRead = createAsyncThunk('notifications/readAll', () => notificationApi.readAll());
export const markRead = createAsyncThunk('notifications/read', async (id) => {
  await notificationApi.read(id);
  return id;
});

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: { items: [], unread: 0, lastSeenId: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.items = action.payload.results;
        state.unread = action.payload.unread;
      })
      .addCase(markAllRead.fulfilled, (state) => {
        state.items.forEach((n) => {
          n.is_read = true;
        });
        state.unread = 0;
      })
      .addCase(markRead.fulfilled, (state, action) => {
        const n = state.items.find((item) => item.id === action.payload);
        if (n && !n.is_read) {
          n.is_read = true;
          state.unread = Math.max(0, state.unread - 1);
        }
      })
      .addCase(logout.fulfilled, (state) => {
        state.items = [];
        state.unread = 0;
      });
  },
});

export default notificationSlice.reducer;
