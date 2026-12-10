import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { tokenStore, getErrorMessage } from '../../api/client';
import { authApi } from '../../api/services';

// Runs once when the app starts: if we have a token, load the profile.
export const loadUser = createAsyncThunk('auth/loadUser', async (_, { rejectWithValue }) => {
  if (!tokenStore.access && !tokenStore.refresh) return null;
  try {
    return await authApi.me();
  } catch (err) {
    return rejectWithValue(getErrorMessage(err));
  }
});

export const login = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await authApi.login(credentials);
    tokenStore.set(res);
    return res.user;
  } catch (err) {
    return rejectWithValue(getErrorMessage(err, 'Invalid email or password.'));
  }
});

export const register = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const res = await authApi.register(payload);
    tokenStore.set(res);
    return res.user;
  } catch (err) {
    return rejectWithValue(getErrorMessage(err));
  }
});

export const logout = createAsyncThunk('auth/logout', async () => {
  try {
    if (tokenStore.refresh) await authApi.logout(tokenStore.refresh);
  } catch {
    /* even if the server call fails we still log out locally */
  }
  tokenStore.clear();
});

export const updateProfile = createAsyncThunk('auth/updateProfile', async (payload, { rejectWithValue }) => {
  try {
    return await authApi.updateMe(payload);
  } catch (err) {
    return rejectWithValue(getErrorMessage(err));
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: { user: null, initialized: false, loading: false },
  reducers: {
    setUser(state, action) {
      state.user = action.payload;
    },
    sessionExpired(state) {
      state.user = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.initialized = true;
      })
      .addCase(loadUser.rejected, (state) => {
        state.user = null;
        state.initialized = true;
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload;
      });

    // login & register share the same loading logic
    [login, register].forEach((thunk) => {
      builder
        .addCase(thunk.pending, (state) => {
          state.loading = true;
        })
        .addCase(thunk.fulfilled, (state, action) => {
          state.loading = false;
          state.user = action.payload;
        })
        .addCase(thunk.rejected, (state) => {
          state.loading = false;
        });
    });
  },
});

export const { setUser, sessionExpired } = authSlice.actions;
export const selectUser = (state) => state.auth.user;
export const selectIsAdmin = (state) => Boolean(state.auth.user?.is_staff);
export default authSlice.reducer;
