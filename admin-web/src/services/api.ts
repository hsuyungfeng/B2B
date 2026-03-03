import axios from 'axios';
import type { AuthResponse, LoginRequest, RegisterRequest, B2bProduct, B2cProduct, B2bOrder, B2cOrder, PickupPoint, Invitation, BonusLog, PlatformFee, Notification } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (data: LoginRequest) => api.post<AuthResponse>('/auth/login', data),
  register: (data: RegisterRequest) => api.post<AuthResponse>('/auth/register', data),
  me: () => api.get('/auth/me'),
};

export const b2bProductsApi = {
  list: (params?: { supplierId?: string }) => api.get<B2bProduct[]>('/b2b/products', { params }),
  get: (id: string) => api.get<B2bProduct>(`/b2b/products/${id}`),
  create: (data: Partial<B2bProduct>) => api.post<B2bProduct>('/b2b/products', data),
  update: (id: string, data: Partial<B2bProduct>) => api.put<B2bProduct>(`/b2b/products/${id}`, data),
  delete: (id: string) => api.delete(`/b2b/products/${id}`),
};

export const b2bOrdersApi = {
  list: (params?: { status?: string }) => api.get<B2bOrder[]>('/b2b/orders', { params }),
  supplierOrders: () => api.get<B2bOrder[]>('/b2b/orders/supplier-orders'),
  myOrders: () => api.get<B2bOrder[]>('/b2b/orders/my-orders'),
  get: (id: string) => api.get<B2bOrder>(`/b2b/orders/${id}`),
  confirm: (id: string) => api.put<B2bOrder>(`/b2b/orders/${id}/confirm`),
  complete: (id: string) => api.put<B2bOrder>(`/b2b/orders/${id}/complete`),
  cancel: (id: string) => api.put<B2bOrder>(`/b2b/orders/${id}/cancel`),
};

export const b2cProductsApi = {
  list: (params?: { leaderId?: string; status?: string }) => api.get<B2cProduct[]>('/b2c/products', { params }),
  my: () => api.get<B2cProduct[]>('/b2c/products/my'),
  get: (id: string) => api.get<B2cProduct>(`/b2c/products/${id}`),
  create: (data: Partial<B2cProduct>) => api.post<B2cProduct>('/b2c/products', data),
  update: (id: string, data: Partial<B2cProduct>) => api.put<B2cProduct>(`/b2c/products/${id}`, data),
  delete: (id: string) => api.delete(`/b2c/products/${id}`),
};

export const b2cOrdersApi = {
  list: (params?: { status?: string }) => api.get<B2cOrder[]>('/b2c/orders', { params }),
  leaderOrders: () => api.get<B2cOrder[]>('/b2c/orders/leader-orders'),
  myOrders: () => api.get<B2cOrder[]>('/b2c/orders/my-orders'),
  get: (id: string) => api.get<B2cOrder>(`/b2c/orders/${id}`),
  confirm: (id: string) => api.put<B2cOrder>(`/b2c/orders/${id}/confirm`),
  ship: (id: string) => api.put<B2cOrder>(`/b2c/orders/${id}/ship`),
  complete: (id: string) => api.put<B2cOrder>(`/b2c/orders/${id}/complete`),
  cancel: (id: string) => api.put<B2cOrder>(`/b2c/orders/${id}/cancel`),
  // 即時下單與撤銷功能
  createInstant: (data: {
    productId: string;
    quantity: number;
    pickupPointId?: string;
    autoCreatePriceLock?: boolean;
  }) => api.post<B2cOrder>('/b2c/orders/instant', data),
  canCancel: (id: string) => api.get<{ canCancel: boolean }>(`/b2c/orders/${id}/can-cancel`),
  autoCancel: (id: string) => api.delete<B2cOrder>(`/b2c/orders/${id}/auto-cancel`),
  getRealTimeStatus: (id: string) => api.get<any>(`/b2c/orders/${id}/real-time-status`),
  createCancellationRequest: (id: string, data: {
    reason?: string;
    proofDocuments?: string[];
  }) => api.post<any>(`/b2c/orders/${id}/cancellation-request`, data),
  getCancellationRequest: (id: string) => api.get<any>(`/b2c/orders/${id}/cancellation-request`),
  getPendingCancellationRequests: () => api.get<any[]>('/b2c/orders/cancellation-requests/pending'),
  reviewCancellationRequest: (requestId: string, data: {
    decision: 'approve' | 'reject';
    reviewNotes?: string;
  }) => api.put<any>(`/b2c/orders/cancellation-requests/${requestId}/review`, data),
  getCancellationStats: () => api.get<any>('/b2c/orders/cancellation-requests/stats'),
};

export const priceLockApi = {
  create: (data: {
    orderId: string;
    lockDurationMinutes?: number;
  }) => api.post<any>('/b2c/price-locks', data),
  getOrderPriceLock: (orderId: string) => api.get<any>(`/b2c/price-locks/order/${orderId}`),
  validate: (id: string) => api.get<{ isValid: boolean }>(`/b2c/price-locks/${id}/validate`),
  extend: (id: string, data: { additionalMinutes: number }) => api.put<any>(`/b2c/price-locks/${id}/extend`, data),
  cleanupExpired: () => api.delete<{ cleanedCount: number; message: string }>('/b2c/price-locks/cleanup-expired'),
  getStats: () => api.get<any>('/b2c/price-locks/stats'),
};

export const pickupPointsApi = {
  list: (leaderId?: string) => api.get<PickupPoint[]>('/b2c/pickup-points', { params: { leaderId } }),
  my: () => api.get<PickupPoint[]>('/b2c/pickup-points/my'),
  get: (id: string) => api.get<PickupPoint>(`/b2c/pickup-points/${id}`),
  create: (data: Partial<PickupPoint>) => api.post<PickupPoint>('/b2c/pickup-points', data),
  update: (id: string, data: Partial<PickupPoint>) => api.put<PickupPoint>(`/b2c/pickup-points/${id}`, data),
  delete: (id: string) => api.delete(`/b2c/pickup-points/${id}`),
};

export const invitationsApi = {
  list: () => api.get<Invitation[]>('/invitations'),
  myInvitations: () => api.get<Invitation[]>('/invitations/my'),
  pending: () => api.get<Invitation[]>('/invitations/pending'),
  search: (params: { name?: string; area?: string }) => api.get<any[]>('/invitations/search', { params }),
  respond: (id: string, status: 'accepted' | 'rejected') => api.put<Invitation>(`/invitations/${id}/respond`, { status }),
};

export const bonusApi = {
  list: (params?: { userId?: string }) => api.get<BonusLog[]>('/bonus', { params }),
  getAll: (params?: { dateRange?: [string, string]; userType?: string }) => api.get<BonusLog[]>('/bonus', { params }),
  myBalance: () => api.get<{ balance: number }>('/bonus/my-balance'),
  myStats: () => api.get('/bonus/my-stats'),
};

export const feesApi = {
  list: (params?: { userId?: string; status?: string }) => api.get<PlatformFee[]>('/fees', { params }),
  getAll: (params?: { dateRange?: [string, string]; userType?: string }) => api.get<PlatformFee[]>('/fees', { params }),
  myFees: () => api.get<PlatformFee[]>('/fees/my-fees'),
  myUnpaid: () => api.get<PlatformFee[]>('/fees/my-unpaid'),
};

export const notificationsApi = {
  list: (params?: { isRead?: boolean }) => api.get<Notification[]>('/notifications', { params }),
  my: () => api.get<Notification[]>('/notifications/my'),
  unreadCount: () => api.get<{ count: number }>('/notifications/unread-count'),
  markAsRead: (id: string) => api.put<Notification>(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
};

export const usersApi = {
  getAll: (params?: { role?: string; status?: string }) => api.get('/users', { params }),
  get: (id: string) => api.get(`/users/${id}`),
  create: (data: { email: string; password: string; role: string; phone?: string; status?: string }) => 
    api.post('/users', data),
  update: (id: string, data: { role?: string; status?: string; phone?: string }) => 
    api.put(`/users/${id}`, data),
  delete: (id: string) => api.delete(`/users/${id}`),
};

export const settingsApi = {
  getAll: () => api.get<{ key: string; value: string }[]>('/settings'),
  get: (key: string) => api.get(`/settings/${key}`),
  update: (key: string, value: string) => api.put(`/settings/${key}`, { value }),
  updateAll: (settings: { key: string; value: string }[]) => api.put('/settings', { settings }),
};

export const paymentsApi = {
  list: (params?: { 
    page?: number; 
    limit?: number; 
    status?: string; 
    payment_method?: string; 
    search?: string; 
    start_date?: string; 
    end_date?: string; 
  }) => api.get('/payments', { params }),
  get: (id: string) => api.get(`/payments/${id}`),
  my: (params?: { status?: string }) => api.get('/payments/my', { params }),
};

export const billingApi = {
  list: (params?: { 
    page?: number; 
    limit?: number; 
    status?: string; 
    period?: string; 
    start_date?: string; 
    end_date?: string; 
  }) => api.get('/billing', { params }),
  detail: (id: string) => api.get(`/billing/${id}`),
  my: () => api.get('/billing/my'),
  pay: (id: string) => api.post(`/billing/${id}/pay`),
};

export default api;
