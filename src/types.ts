import type { Timestamp } from 'firebase/firestore';

export type PaymentMethod = 'cash' | 'bkash' | 'nagad' | 'rocket' | 'baki';
export type DuePaymentMethod = 'cash' | 'bkash' | 'nagad' | 'rocket';
export type SaleStatus = 'completed' | 'voided';
export type ExpenseType = 'expense' | 'purchase';

export type NavTab =
  | 'pos'
  | 'products'
  | 'customers'
  | 'sales'
  | 'expenses'
  | 'dashboard'
  | 'settings';

export interface StoreProfile {
  ownerId: string;
  storeName: string;
  ownerName: string;
  phone: string;
  address: string;
  receiptFooter: string;
  vatPercent: number;
  useBanglaDigits: boolean;
  lowStockDefault: number;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface Product {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  unit: string;
  sku: string;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  lowStockAlert: number;
  imageUrl?: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface Customer {
  id: string;
  ownerId: string;
  name: string;
  phone: string;
  address: string;
  dueAmount: number;
  totalPurchase: number;
  note: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface SaleItem {
  productId: string;
  name: string;
  unit: string;
  qty: number;
  buyPrice: number;
  sellPrice: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  ownerId: string;
  invoiceNo: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  vatAmount: number;
  total: number;
  totalCost: number;
  paidAmount: number;
  changeAmount: number;
  dueAmount: number;
  paymentMethod: PaymentMethod;
  customerId: string;
  customerName: string;
  note: string;
  status: SaleStatus;
  dateKey: string;
  createdAt?: Timestamp | Date | null;
  updatedAt?: Timestamp | Date | null;
}

export interface DuePayment {
  id: string;
  ownerId: string;
  customerId: string;
  customerName: string;
  amount: number;
  method: DuePaymentMethod;
  note: string;
  dateKey: string;
  createdAt?: Timestamp | Date | null;
}

export interface Expense {
  id: string;
  ownerId: string;
  title: string;
  category: string;
  entryType: ExpenseType;
  amount: number;
  supplier: string;
  note: string;
  dateKey: string;
  createdAt?: Timestamp | Date | null;
}

export interface CartItem {
  product: Product;
  qty: number;
  customPrice?: number;
}

export const PRODUCT_CATEGORIES = [
  'চাল ও ডাল',
  'তেল ও ঘি',
  'মসলা ও লবণ',
  'আটা, ময়দা ও সুজি',
  'চিনি ও গুড়',
  'দুগ্ধ ও ডিম',
  'চা ও পানীয়',
  'বিস্কুট ও স্ন্যাকস',
  'সাবান ও পরিচ্ছন্নতা',
  'অন্যান্য',
] as const;

export const PRODUCT_UNITS = [
  'কেজি',
  'গ্রাম',
  'লিটার',
  'পিস',
  'প্যাকেট',
  'বোতল',
  'ডজন',
  'বস্তা',
  'হালি',
] as const;

export const EXPENSE_CATEGORIES = [
  'পাইকারি ক্রয়',
  'দোকান ভাড়া',
  'বিদ্যুৎ বিল',
  'কর্মচারী বেতন',
  'পরিবহন ও ভ্যান',
  'প্যাকেজিং ও পলি',
  'নাস্তা ও আপ্যায়ন',
  'অন্যান্য খরচ',
] as const;

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'নগদ',
  bkash: 'বিকাশ',
  nagad: 'নগদ (অ্যাপ)',
  rocket: 'রকেট',
  baki: 'বাকি',
};

export const DUE_PAYMENT_LABELS: Record<DuePaymentMethod, string> = {
  cash: 'নগদ',
  bkash: 'বিকাশ',
  nagad: 'নগদ (অ্যাপ)',
  rocket: 'রকেট',
};
