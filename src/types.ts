export type GroceryCategory =
  | 'Produce'
  | 'Dairy & Eggs'
  | 'Bakery'
  | 'Pantry'
  | 'Beverages';

export const GROCERY_CATEGORIES: GroceryCategory[] = [
  'Produce',
  'Dairy & Eggs',
  'Bakery',
  'Pantry',
  'Beverages',
];

export type OrderStatus =
  | 'Confirmed'
  | 'Packing'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'Cash on Delivery' | 'Card';

export type DeliverySlot =
  | 'Today, 2:00 PM – 4:00 PM'
  | 'Today, 5:00 PM – 7:00 PM'
  | 'Tomorrow, 9:00 AM – 11:00 AM'
  | 'Tomorrow, 1:00 PM – 3:00 PM';

export interface Product {
  id: string;
  name: string;
  category: GroceryCategory;
  price: number;
  unit: string;
  stock: number;
  origin: string;
  description: string;
  storageNote: string;
  featured: boolean;
  imageUrl?: string;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  category: GroceryCategory;
  unit: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

export interface CustomerDetails {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  notes?: string;
}

export interface Order {
  id: string;
  createdAt: string;
  customer: CustomerDetails;
  deliverySlot: DeliverySlot;
  paymentMethod: PaymentMethod;
  promoCode?: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
}

export interface StoreData {
  nextOrderNumber: number;
  products: Product[];
  orders: Order[];
}

export const FREE_DELIVERY_THRESHOLD = 40;
export const STANDARD_DELIVERY_FEE = 4.99;
export const PROMO_CODE_KEY = 'FRESH10';
export const PROMO_DISCOUNT_RATE = 0.1;
