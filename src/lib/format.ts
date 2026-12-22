import type { GroceryCategory, OrderStatus } from '../types.ts';

export const HERO_IMAGE_URL = '/src/assets/images/hero_market_crate_1797959177642.jpg';

export const CATEGORY_IMAGES: Record<GroceryCategory, string> = {
  Produce: '/src/assets/images/product_honeycrisp_apples_1797959178122.jpg',
  Bakery: '/src/assets/images/product_sourdough_loaf_1797959178365.jpg',
  'Dairy & Eggs': '/src/assets/images/product_farm_eggs_1797959178378.jpg',
  Pantry: '/src/assets/images/product_olive_oil_1797959178478.jpg',
  Beverages: '/src/assets/images/product_orange_juice_1797959176928.jpg',
};

export const CATEGORY_DESCRIPTIONS: Record<GroceryCategory, string> = {
  Produce: 'Orchard fruit, leafy greens, and vine-ripened field vegetables.',
  'Dairy & Eggs': 'Pasture-raised eggs, cream-top milk, cultured butter, and yogurt.',
  Bakery: 'Slow-fermented country loaves and laminated morning pastries.',
  Pantry: 'Cold-pressed oils, raw honey, whole grains, and daily staples.',
  Beverages: 'Fresh-pressed juices, small-batch cold brew, and mineral water.',
};

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatOrderDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function getStatusTone(status: OrderStatus): string {
  switch (status) {
    case 'Delivered':
      return 'text-[#1e5233]';
    case 'Out for Delivery':
    case 'Packing':
      return 'text-[#7b4f12]';
    case 'Cancelled':
      return 'text-[#8b2c24]';
    case 'Confirmed':
    default:
      return 'text-[#1c201b]';
  }
}

export function getStockLabel(stock: number): { text: string; tone: string } {
  if (stock <= 0) {
    return { text: 'Out of stock', tone: 'text-[#8b2c24]' };
  }
  if (stock <= 6) {
    return { text: `Low stock · ${stock} left`, tone: 'text-[#7b4f12]' };
  }
  return { text: `In stock · ${stock} left`, tone: 'text-[#586054]' };
}
