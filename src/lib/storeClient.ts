import {
  FREE_DELIVERY_THRESHOLD,
  PROMO_CODE_KEY,
  PROMO_DISCOUNT_RATE,
  STANDARD_DELIVERY_FEE,
  type CartItem,
  type CustomerDetails,
  type DeliverySlot,
  type GroceryCategory,
  type Order,
  type OrderItem,
  type OrderStatus,
  type PaymentMethod,
  type Product,
  type StoreData,
} from '../types.ts';
import { createSeedData } from './seedData.ts';
import { resolveProductImage } from './format.ts';

const LOCAL_STORE_KEY = 'fieldstone_market_store_v1';

let backendAvailable: boolean | null = null;

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function hydrateProducts(products: Product[]): Product[] {
  return products.map((product) => ({
    ...product,
    imageUrl: resolveProductImage(product),
  }));
}

function readLocalStore(): StoreData {
  try {
    const raw = localStorage.getItem(LOCAL_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoreData;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.orders)) {
        return {
          ...parsed,
          products: hydrateProducts(parsed.products),
        };
      }
    }
  } catch {
    // Ignore storage read errors and re-seed in memory
  }
  const seed = createSeedData();
  const hydrated: StoreData = {
    ...seed,
    products: hydrateProducts(seed.products),
  };
  writeLocalStore(hydrated);
  return hydrated;
}

function writeLocalStore(data: StoreData): void {
  try {
    localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

async function tryFetchJson<T>(url: string, init?: RequestInit): Promise<T | null> {
  if (backendAvailable === false) return null;
  try {
    const res = await fetch(url, init);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      backendAvailable = false;
      return null;
    }
    const body = await res.json();
    if (!res.ok) {
      backendAvailable = true;
      const msg =
        body && typeof body.error === 'string' ? body.error : `Request failed (${res.status})`;
      throw new Error(msg);
    }
    backendAvailable = true;
    return body as T;
  } catch (err) {
    if (backendAvailable === true && err instanceof Error) {
      throw err;
    }
    backendAvailable = false;
    return null;
  }
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function listProducts(): Promise<Product[]> {
  const remote = await tryFetchJson<{ products: Product[] }>('./api/products');
  if (remote) return hydrateProducts(remote.products);
  return readLocalStore().products;
}

export async function listOrders(): Promise<Order[]> {
  const remote = await tryFetchJson<{ orders: Order[] }>('./api/orders');
  if (remote) return remote.orders;
  return [...readLocalStore().orders].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export async function createOrder(payload: {
  customer: CustomerDetails;
  deliverySlot: DeliverySlot;
  paymentMethod: PaymentMethod;
  promoCode?: string;
  items: CartItem[];
}): Promise<{ order: Order; products: Product[] }> {
  const remote = await tryFetchJson<{ order: Order; products: Product[] }>('./api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (remote) {
    return { order: remote.order, products: hydrateProducts(remote.products) };
  }

  const store = readLocalStore();
  const qtyByProduct = new Map<string, number>();
  for (const item of payload.items) {
    qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) ?? 0) + item.quantity);
  }

  let subtotal = 0;
  const orderItems: OrderItem[] = [];
  for (const [productId, quantity] of qtyByProduct.entries()) {
    const product = store.products.find((p) => p.id === productId);
    if (!product) throw new Error('One of the items in your bag is no longer available.');
    if (product.stock < quantity) {
      throw new Error(`Only ${product.stock} left in stock for ${product.name}.`);
    }
    const lineTotal = roundMoney(product.price * quantity);
    subtotal = roundMoney(subtotal + lineTotal);
    orderItems.push({
      productId: product.id,
      name: product.name,
      category: product.category,
      unit: product.unit,
      price: product.price,
      quantity,
      lineTotal,
    });
  }

  for (const [productId, quantity] of qtyByProduct.entries()) {
    const product = store.products.find((p) => p.id === productId);
    if (product) product.stock = Math.max(0, product.stock - quantity);
  }

  const promo = payload.promoCode?.trim().toUpperCase();
  const appliedPromo = promo === PROMO_CODE_KEY ? PROMO_CODE_KEY : undefined;
  const discount = appliedPromo ? roundMoney(subtotal * PROMO_DISCOUNT_RATE) : 0;
  const discountedSubtotal = roundMoney(subtotal - discount);
  const deliveryFee =
    discountedSubtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const total = roundMoney(discountedSubtotal + deliveryFee);

  const order: Order = {
    id: `FM-${store.nextOrderNumber++}`,
    createdAt: new Date().toISOString(),
    customer: payload.customer,
    deliverySlot: payload.deliverySlot,
    paymentMethod: payload.paymentMethod,
    ...(appliedPromo ? { promoCode: appliedPromo } : {}),
    items: orderItems,
    subtotal,
    discount,
    deliveryFee,
    total,
    status: 'Confirmed',
  };

  store.orders.unshift(order);
  writeLocalStore(store);
  return { order, products: store.products };
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<{ order: Order; products: Product[] }> {
  const remote = await tryFetchJson<{ order: Order; products: Product[] }>(
    `./api/orders/${encodeURIComponent(orderId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    },
  );
  if (remote) {
    return { order: remote.order, products: hydrateProducts(remote.products) };
  }

  const store = readLocalStore();
  const order = store.orders.find((o) => o.id === orderId);
  if (!order) throw new Error('Order not found');
  if (status === 'Cancelled' && order.status !== 'Cancelled') {
    for (const item of order.items) {
      const product = store.products.find((p) => p.id === item.productId);
      if (product) product.stock += item.quantity;
    }
  }
  order.status = status;
  writeLocalStore(store);
  return { order, products: store.products };
}

export async function createProduct(input: {
  name: string;
  category: GroceryCategory;
  price: number;
  unit: string;
  stock: number;
  origin: string;
  description: string;
}): Promise<Product> {
  const remote = await tryFetchJson<{ product: Product }>('./api/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (remote) return hydrateProducts([remote.product])[0];

  const store = readLocalStore();
  const baseId = `prod-${slugify(input.name) || 'item'}`;
  let id = baseId;
  let suffix = 2;
  while (store.products.some((p) => p.id === id)) {
    id = `${baseId}-${suffix++}`;
  }
  const product: Product = {
    id,
    name: input.name.trim(),
    category: input.category,
    price: roundMoney(input.price),
    unit: input.unit.trim(),
    stock: Math.max(0, Math.floor(input.stock)),
    origin: input.origin.trim() || 'Local Partner Farm',
    description: input.description.trim() || 'Freshly stocked neighborhood grocery staple.',
    storageNote: 'Store in a cool, dry place or refrigerate after opening.',
    featured: false,
  };
  store.products.push(product);
  writeLocalStore(store);
  return product;
}

export async function updateProduct(
  id: string,
  patch: Partial<Pick<Product, 'price' | 'stock'>>,
): Promise<Product> {
  const remote = await tryFetchJson<{ product: Product }>(
    `./api/products/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    },
  );
  if (remote) return hydrateProducts([remote.product])[0];

  const store = readLocalStore();
  const product = store.products.find((p) => p.id === id);
  if (!product) throw new Error('Product not found');
  if (patch.price !== undefined) product.price = roundMoney(patch.price);
  if (patch.stock !== undefined) product.stock = Math.max(0, Math.floor(patch.stock));
  writeLocalStore(store);
  return product;
}

export async function deleteProduct(id: string): Promise<void> {
  const remote = await tryFetchJson<{ deleted: string }>(
    `./api/products/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  );
  if (remote) return;

  const store = readLocalStore();
  store.products = store.products.filter((p) => p.id !== id);
  writeLocalStore(store);
}
