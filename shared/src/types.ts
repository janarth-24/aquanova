/**
 * Core domain roles and status types shared across Mobile, Admin, and Backend.
 */

export type UserRole = 'customer' | 'dealer' | 'admin';

export type DealerApprovalStatus = 'none' | 'pending' | 'approved' | 'rejected';

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export type ServiceType = 'installation' | 'repair' | 'filter_replacement' | 'amc_checkup';

export type ServiceStatus = 'requested' | 'assigned' | 'in_progress' | 'completed' | 'cancelled';

export interface Address {
  id: string;
  label: string; // e.g., "Home", "Office", "Warehouse"
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  latitude: number;
  longitude: number;
  isDefault: boolean;
}

export interface DealerDetails {
  businessName: string;
  gstNumber?: string;
  licenseNumber?: string;
  approvalStatus: DealerApprovalStatus;
  rejectionReason?: string;
  reviewedAt?: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  role: UserRole;
  dealerDetails?: DealerDetails;
  fcmTokens?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  specifications: Record<string, string>;
  retailPrice: number;
  wholesalePrice: number;
  minBulkQuantity: number;
  stock: number;
  imageUrls: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  productName: string;
  imageUrl: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  pricingTier: 'retail' | 'wholesale';
}

export interface Order {
  id: string;
  userId: string;
  userRole: 'customer' | 'dealer';
  items: OrderItem[];
  subtotal: number;
  taxAmount: number;
  deliveryFee: number;
  totalAmount: number;
  shippingAddress: Address;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceBooking {
  id: string;
  userId: string;
  productId?: string;
  productName?: string;
  serviceType: ServiceType;
  preferredDate: string;
  preferredTime?: string;
  notes?: string;
  address: Address;
  status: ServiceStatus;
  technicianName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'order' | 'dealer' | 'service' | 'system';
  isRead: boolean;
  createdAt: string;
}
