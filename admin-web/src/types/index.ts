export type UserRole = 'super_admin' | 'supplier' | 'leader' | 'consumer';

export interface User {
  id: string;
  email: string;
  phone?: string;
  role: UserRole;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  role: UserRole;
}

export interface B2bProduct {
  id: string;
  supplierId: string;
  categoryId?: string;
  title: string;
  description?: string;
  images?: string[];
  basePrice: number;
  capacity: number;
  totalOrdered: number;
  status: 'draft' | 'active' | 'closed' | 'paused';
  timeStart?: string;
  timeEnd?: string;
}

export interface B2cProduct {
  id: string;
  leaderId: string;
  sourceB2bProductId?: string;
  title: string;
  description?: string;
  images?: string[];
  retailPrice: number;
  capacity: number;
  totalOrdered: number;
  status: 'draft' | 'active' | 'closed' | 'paused';
}

export interface B2bOrder {
  id: string;
  productId: string;
  leaderId: string;
  supplierId: string;
  quantity: number;
  tierPriceAtOrder: number;
  finalPrice: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  settledAt?: string;
  createdAt: string;
  product?: { title: string };
}

export interface B2cOrder {
  id: string;
  productId: string;
  consumerId: string;
  leaderId: string;
  pickupPointId?: string;
  quantity: number;
  tierPrice: number;
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'shipped' | 'completed' | 'cancelled';
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
}

export interface PickupPoint {
  id: string;
  leaderId: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  contactPhone?: string;
  businessHours?: string;
}

export interface Invitation {
  id: string;
  consumerId: string;
  leaderId: string;
  status: 'pending' | 'accepted' | 'rejected';
  message?: string;
}

export interface BonusLog {
  id: string;
  userId: string;
  userType: UserRole;
  amount: number;
  balance: number;
  orderId?: string;
  reason?: string;
  status: 'pending' | 'completed' | 'cancelled';
}

export interface PlatformFee {
  id: string;
  userId: string;
  userType: UserRole;
  period: string;
  orderTotal: number;
  feeAmount: number;
  feeRate: number;
  status: 'unpaid' | 'paid' | 'overdue';
  dueDate?: string;
}

export interface Notification {
  id: string;
  userId: string;
  userType: UserRole;
  title: string;
  message?: string;
  isRead: boolean;
  createdAt: string;
}
