import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'customer' | 'shop_owner' | 'admin';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  preferredLocationName?: string;
  preferredLat?: number;
  preferredLng?: number;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface Shop {
  id: string;
  ownerUid: string;
  ownerName: string;
  shopName: string;
  businessPhone: string;
  address: string;
  area: string;
  lat: number;
  lng: number;
  photoUrl: string;
  status: ApprovalStatus;
  rejectionReason?: string;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  unit: string;
  imageUrl: string;
  imageFocalPoint?: string;
  isPopular: boolean;
  isActive: boolean;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface ShopPrice {
  id: string;
  shopId: string;
  shopName: string;
  shopOwnerUid: string;
  productId: string;
  productName: string;
  unit: string;
  price: number;
  priceImageUrl?: string;
  status: ApprovalStatus;
  rejectionReason?: string;
  expiresAt: Timestamp | Date | string;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface ShoppingList {
  id: string;
  ownerUid: string;
  name: string;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface ShoppingListItem {
  id: string;
  listId: string;
  ownerUid: string;
  productId: string;
  productName: string;
  unit: string;
  quantity: number;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}

export interface GeoLocation {
  label: string;
  lat: number;
  lng: number;
  source: 'gps' | 'manual' | 'default';
}

export interface ChennaiArea {
  name: string;
  lat: number;
  lng: number;
  pincode: string;
}

export type SampleShopKey = 'quickart' | 'freshmart' | 'dailymart';

export interface SampleShopInfo {
  key: SampleShopKey;
  name: 'Quickart' | 'Freshmart' | 'Dailymart';
  area: string;
  tagline: string;
}

export interface SampleShopPrice {
  id: string;
  shopKey: SampleShopKey;
  shopName: 'Quickart' | 'Freshmart' | 'Dailymart';
  productId: string;
  productName: string;
  unit: string;
  price: number;
  pendingPrice?: number;
  approvalStatus: 'approved' | 'pending';
  isSample: true;
  updatedByUid: string;
  createdAt?: Timestamp | Date | string;
  updatedAt?: Timestamp | Date | string;
}
