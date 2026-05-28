/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'customer' | 'vendor' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  role: UserRole;
  name: string;
  restaurantName?: string;
  commissionRate?: number; // decimal e.g. 0.10 for 10%
  balance?: number; // outstanding balance for vendors
  revenue?: number; // historical total revenue
  createdAt: string;
}

export interface MenuItem {
  id: string;
  vendorId: string;
  vendorName: string;
  name: string;
  description: string;
  price: number;
  category: 'Breakfast' | 'Lunch' | 'Dinner';
  imageUrl: string;
  customizationOptions: string; // JSON string of CustomizationGroup[]
  createdAt: string;
}

export interface CustomizationOption {
  name: string;
  priceModifier: number;
}

export interface CustomizationGroup {
  id: string;
  title: string;
  required: boolean;
  options: CustomizationOption[];
}

export interface Subscription {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  vendorId: string;
  vendorName: string;
  menuItemId: string;
  menuItemName: string;
  price: number;
  planDuration: '14_days' | '30_days';
  totalPaid: number;
  commissionAmount: number;
  vendorPayout: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  customizations: string; // JSON string of selected options
  status: 'active' | 'completed' | 'cancelled';
  paymentReference: string;
  qrCodeData: string;
  mealsRemaining?: number;
  totalMeals?: number;
  createdAt: string;
}

export interface Delivery {
  id: string;
  subscriptionId: string;
  customerId: string;
  vendorId: string;
  date: string; // YYYY-MM-DD
  status: 'scheduled' | 'delivered' | 'cancelled' | 'claimed';
  menuItemId: string;
  menuItemName: string;
  customizations: string; // Selected customizations JSON
  notes: string;
  verifiedByVendorAt?: string;
  createdAt: string;
}
