import api, { unwrap } from './api';

export const authApi = {
  login: (payload) => unwrap(api.post('/auth/login', payload)),
  me: () => unwrap(api.get('/auth/me'))
};

export const dashboardApi = {
  get: () => unwrap(api.get('/dashboard'))
};

export const productsApi = {
  list: (params) => unwrap(api.get('/products', { params })),
  get: (id) => unwrap(api.get(`/products/${id}`)),
  create: (payload) => unwrap(api.post('/products', payload)),
  update: (id, payload) => unwrap(api.put(`/products/${id}`, payload)),
  disable: (id) => unwrap(api.patch(`/products/${id}/disable`)),
  uploadImage: (id, file) => {
    const data = new FormData();
    data.append('image', file);
    return unwrap(api.post(`/products/${id}/image`, data));
  },
  categories: () => unwrap(api.get('/products/categories/list')),
  createCategory: (name) => unwrap(api.post('/products/categories', { name })),
};

export const customersApi = {
  list: (params) => unwrap(api.get('/customers', { params })),
  get: (id) => unwrap(api.get(`/customers/${id}`)),
  create: (payload) => unwrap(api.post('/customers', payload)),
  update: (id, payload) => unwrap(api.put(`/customers/${id}`, payload)),
  remove: (id) => unwrap(api.delete(`/customers/${id}`)),
  history: (id) => unwrap(api.get(`/customers/${id}/history`))
};

export const salesApi = {
  list: (params) => unwrap(api.get('/sales', { params })),
  get: (id) => unwrap(api.get(`/sales/${id}`)),
  create: (payload) => unwrap(api.post('/sales', payload)),
  returnSale: (id, reason) => unwrap(api.post(`/sales/${id}/return`, { reason })),
  invoice: (id) => unwrap(api.get(`/sales/${id}/invoice`))
};

export const ordersApi = {
  list: (params) => unwrap(api.get('/orders', { params })),
  get: (id) => unwrap(api.get(`/orders/${id}`)),
  create: (payload) => unwrap(api.post('/orders', payload)),
  update: (id, payload) => unwrap(api.put(`/orders/${id}`, payload)),
  updateStatus: (id, status) => unwrap(api.patch(`/orders/${id}/status`, { status })),
  deliveryCompanies: () => unwrap(api.get('/delivery-companies')),
  sendToDelivery: (id) => unwrap(api.post(`/delivery-actions/${id}/send`)),
  syncDeliveryStatus: (id) => unwrap(api.post(`/delivery-actions/${id}/sync`)),
  syncAllDelivery: () => unwrap(api.post('/delivery-actions/sync-all')),
  getDeliveryLabel: (id, format) => unwrap(api.get(`/delivery-actions/${id}/label`, { params: { format } })),
  getDeliveryLogs: (id) => unwrap(api.get(`/delivery-actions/${id}/logs`)),
  getDeliveryCompany: (id) => unwrap(api.get(`/delivery-companies/${id}`)),
  updateDeliveryCompanyConfig: (id, payload) => unwrap(api.patch(`/delivery-companies/${id}/config`, payload)),
};

export const shippingApi = {
  list: (params) => unwrap(api.get('/shipping-prices', { params })),
  upsert: (payload) => unwrap(api.post('/shipping-prices', payload)),
  remove: (id) => unwrap(api.delete(`/shipping-prices/${id}`)),
  calculate: (params) => unwrap(api.get('/shipping-prices/calculate', { params }))
};

export const printTemplatesApi = {
  list: () => unwrap(api.get('/print-templates')),
  get: (id) => unwrap(api.get(`/print-templates/${id}`)),
  create: (payload) => unwrap(api.post('/print-templates', payload)),
  update: (id, payload) => unwrap(api.put(`/print-templates/${id}`, payload)),
  remove: (id) => unwrap(api.delete(`/print-templates/${id}`)),
  setDefault: (id) => unwrap(api.patch(`/print-templates/${id}/default`))
};

export const inventoryApi = {
  movements: (params) => unwrap(api.get('/inventory/movements', { params })),
  lowStock: () => unwrap(api.get('/inventory/low-stock')),
  adjust: (payload) => unwrap(api.post('/inventory/adjustments', payload))
};

export const employeesApi = {
  list: (params) => unwrap(api.get('/employees', { params })),
  create: (payload) => unwrap(api.post('/employees', payload)),
  update: (id, payload) => unwrap(api.put(`/employees/${id}`, payload)),
  disable: (id) => unwrap(api.patch(`/employees/${id}/disable`)),
  resetPassword: (id, password) => unwrap(api.patch(`/employees/${id}/reset-password`, { password }))
};

export const reportsApi = {
  get: (type, params) => unwrap(api.get(`/reports/${type}`, { params })),
  csvUrl: (type) => `${api.defaults.baseURL}/reports/${type}?format=csv`
};

export const settingsApi = {
  get: () => unwrap(api.get('/settings')),
  update: (payload) => unwrap(api.put('/settings', payload))
};

export const backupsApi = {
  list: () => unwrap(api.get('/backups')),
  create: () => unwrap(api.post('/backups')),
  restore: (filename) => unwrap(api.post('/backups/restore', { filename }))
};
