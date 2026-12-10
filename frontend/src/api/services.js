/**
 * Every backend endpoint in one place, grouped by feature.
 * Components call these functions instead of writing URLs everywhere.
 */
import api from './client';

const data = (promise) => promise.then((res) => res.data);

export const authApi = {
  register: (payload) => data(api.post('/auth/register/', payload)),
  login: (payload) => data(api.post('/auth/login/', payload)),
  logout: (refresh) => data(api.post('/auth/logout/', { refresh })),
  me: () => data(api.get('/auth/me/')),
  updateMe: (payload) => data(api.patch('/auth/me/', payload)),
  changePassword: (payload) => data(api.post('/auth/change-password/', payload)),
  verifyEmail: (token) => data(api.post('/auth/verify-email/', { token })),
  resendVerification: () => data(api.post('/auth/resend-verification/')),
  requestReset: (email) => data(api.post('/auth/password-reset/', { email })),
  confirmReset: (payload) => data(api.post('/auth/password-reset/confirm/', payload)),
  addresses: () => data(api.get('/auth/addresses/')),
  addAddress: (payload) => data(api.post('/auth/addresses/', payload)),
  updateAddress: (id, payload) => data(api.patch(`/auth/addresses/${id}/`, payload)),
  deleteAddress: (id) => data(api.delete(`/auth/addresses/${id}/`)),
};

export const productApi = {
  list: (params) => data(api.get('/products/', { params })),
  get: (slug) => data(api.get(`/products/${slug}/`)),
  suggest: (q) => data(api.get('/products/suggest/', { params: { q } })),
  facets: (params) => data(api.get('/products/facets/', { params })),
  recommendations: (limit = 8) => data(api.get('/products/recommendations/', { params: { limit } })),
  trending: () => data(api.get('/products/trending/')),
  similar: (slug) => data(api.get(`/products/${slug}/similar/`)),
  reviews: (slug) => data(api.get(`/products/${slug}/reviews/`)),
  addReview: (slug, payload) => data(api.post(`/products/${slug}/reviews/`, payload)),
  categories: () => data(api.get('/categories/')),
  category: (slug) => data(api.get(`/categories/${slug}/`)),
  vendors: () => data(api.get('/vendors/')),
};

export const wishlistApi = {
  list: () => data(api.get('/wishlist/')),
  toggle: (productId) => data(api.post('/wishlist/toggle/', { product_id: productId })),
};

export const orderApi = {
  checkout: (payload) => data(api.post('/orders/checkout/', payload)),
  list: (params) => data(api.get('/orders/', { params })),
  get: (id) => data(api.get(`/orders/${id}/`)),
  cancel: (id) => data(api.post(`/orders/${id}/cancel/`)),
  track: (order_number, email) => data(api.get('/orders/track/', { params: { order_number, email } })),
  validateCoupon: (code, subtotal) => data(api.post('/coupons/validate/', { code, subtotal })),
  /** Downloads the PDF invoice and opens the browser's save dialog. */
  async downloadInvoice(id, orderNumber) {
    const res = await api.get(`/orders/${id}/invoice/`, { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `invoice-${orderNumber}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  },
};

export const notificationApi = {
  list: () => data(api.get('/notifications/')),
  read: (id) => data(api.post(`/notifications/${id}/read/`)),
  readAll: () => data(api.post('/notifications/read-all/')),
};

export const supportApi = {
  contact: (payload) => data(api.post('/support/contact/', payload)),
  chat: () => data(api.get('/support/chat/')),
  sendChat: (text) => data(api.post('/support/chat/', { text })),
};

export const storeApi = {
  config: () => data(api.get('/store-config/')),
};

/* ---------------- Admin ---------------- */
export const adminApi = {
  dashboard: (days = 30) => data(api.get('/analytics/dashboard/', { params: { days } })),
  // products & catalog
  products: (params) => data(api.get('/products/', { params: { all: 1, ...params } })),
  product: (slug) => data(api.get(`/products/${slug}/`, { params: { all: 1 } })),
  createProduct: (payload) => data(api.post('/products/', payload)),
  updateProduct: (slug, payload) => data(api.patch(`/products/${slug}/?all=1`, payload)),
  deleteProduct: (slug) => data(api.delete(`/products/${slug}/?all=1`)),
  categories: () => data(api.get('/categories/', { params: { all: 1 } })),
  createCategory: (payload) => data(api.post('/categories/', payload)),
  updateCategory: (slug, payload) => data(api.patch(`/categories/${slug}/?all=1`, payload)),
  deleteCategory: (slug) => data(api.delete(`/categories/${slug}/?all=1`)),
  vendors: () => data(api.get('/vendors/')),
  // orders
  orders: (params) => data(api.get('/admin/orders/', { params })),
  updateOrderStatus: (id, payload) => data(api.post(`/admin/orders/${id}/update-status/`, payload)),
  // users
  users: (params) => data(api.get('/auth/admin/users/', { params })),
  updateUser: (id, payload) => data(api.patch(`/auth/admin/users/${id}/`, payload)),
  deleteUser: (id) => data(api.delete(`/auth/admin/users/${id}/`)),
  // coupons
  coupons: () => data(api.get('/admin/coupons/')),
  createCoupon: (payload) => data(api.post('/admin/coupons/', payload)),
  updateCoupon: (id, payload) => data(api.patch(`/admin/coupons/${id}/`, payload)),
  deleteCoupon: (id) => data(api.delete(`/admin/coupons/${id}/`)),
  // support
  chats: () => data(api.get('/support/admin/chats/')),
  chat: (userId) => data(api.get(`/support/admin/chats/${userId}/`)),
  replyChat: (userId, text) => data(api.post(`/support/admin/chats/${userId}/reply/`, { text })),
  contacts: () => data(api.get('/support/admin/contacts/')),
  resolveContact: (id) => data(api.patch(`/support/admin/contacts/${id}/`, { is_resolved: true })),
};
