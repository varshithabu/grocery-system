import heroMarketCrate from '../assets/images/hero_market_crate_1797959177642.jpg';
import honeycrispApples from '../assets/images/product_honeycrisp_apples_1797959178122.jpg';
import sourdoughLoaf from '../assets/images/product_sourdough_loaf_1797959178365.jpg';
import farmEggs from '../assets/images/product_farm_eggs_1797959178378.jpg';
import oliveOil from '../assets/images/product_olive_oil_1797959178478.jpg';
import orangeJuice from '../assets/images/product_orange_juice_1797959176928.jpg';
import type { GroceryCategory, OrderStatus, Product } from '../types.ts';

export const HERO_IMAGE_URL = heroMarketCrate;

export const CATEGORY_IMAGES: Record<GroceryCategory, string> = {
  Produce: honeycrispApples,
  Bakery: sourdoughLoaf,
  'Dairy & Eggs': farmEggs,
  Pantry: oliveOil,
  Beverages: orangeJuice,
};

const PRODUCT_IMAGE_BY_ID: Record<string, string> = {
  'prod-honeycrisp-apples': honeycrispApples,
  'prod-country-sourdough': sourdoughLoaf,
  'prod-pasture-eggs': farmEggs,
  'prod-olive-oil': oliveOil,
  'prod-valencia-oj': orangeJuice,
};

const BUNDLED_IMAGE_BY_PATH: Record<string, string> = {
  '/src/assets/images/hero_market_crate_1797959177642.jpg': heroMarketCrate,
  '/src/assets/images/product_honeycrisp_apples_1797959178122.jpg': honeycrispApples,
  '/src/assets/images/product_sourdough_loaf_1797959178365.jpg': sourdoughLoaf,
  '/src/assets/images/product_farm_eggs_1797959178378.jpg': farmEggs,
  '/src/assets/images/product_olive_oil_1797959178478.jpg': oliveOil,
  '/src/assets/images/product_orange_juice_1797959176928.jpg': orangeJuice,
};

export function resolveProductImage(product: Product): string | undefined {
  if (PRODUCT_IMAGE_BY_ID[product.id]) return PRODUCT_IMAGE_BY_ID[product.id];
  if (product.imageUrl && BUNDLED_IMAGE_BY_PATH[product.imageUrl]) {
    return BUNDLED_IMAGE_BY_PATH[product.imageUrl];
  }
  return product.imageUrl;
}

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
