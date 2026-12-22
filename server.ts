import fs from 'fs';
import path from 'path';
import express, { type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { createSeedData } from './server/seedData.ts';
import {
  FREE_DELIVERY_THRESHOLD,
  GROCERY_CATEGORIES,
  PROMO_CODE_KEY,
  PROMO_DISCOUNT_RATE,
  STANDARD_DELIVERY_FEE,
  type GroceryCategory,
  type Order,
  type OrderItem,
  type OrderStatus,
  type PaymentMethod,
  type Product,
  type StoreData,
} from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'grocery-store.json');

const VALID_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Packing',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const VALID_PAYMENTS: PaymentMethod[] = ['Cash on Delivery', 'Card'];

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function readStore(): StoreData {
  try {
    if (!fs.existsSync(STORE_FILE)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const seed = createSeedData();
      fs.writeFileSync(STORE_FILE, JSON.stringify(seed, null, 2), 'utf-8');
      return seed;
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as StoreData;
    if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.orders)) {
      throw new Error('Invalid store format');
    }
    return parsed;
  } catch {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const seed = createSeedData();
    fs.writeFileSync(STORE_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
}

function writeStore(data: StoreData): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempFile = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempFile, STORE_FILE);
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isValidCategory(value: unknown): value is GroceryCategory {
  return typeof value === 'string' && GROCERY_CATEGORIES.includes(value as GroceryCategory);
}

function createApp() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Ensure initial seed file exists on boot
  readStore();

  // Products API
  app.get('/api/products', (req: Request, res: Response) => {
    const store = readStore();
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const search = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'featured';

    let items = [...store.products];

    if (category && category !== 'All') {
      items = items.filter((item) => item.category === category);
    }

    if (search) {
      items = items.filter(
        (item) =>
          item.name.toLowerCase().includes(search) ||
          item.category.toLowerCase().includes(search) ||
          item.origin.toLowerCase().includes(search) ||
          item.description.toLowerCase().includes(search),
      );
    }

    if (sort === 'price_asc') {
      items.sort((a, b) => a.price - b.price);
    } else if (sort === 'price_desc') {
      items.sort((a, b) => b.price - a.price);
    } else if (sort === 'name_asc') {
      items.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      items.sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name));
    }

    res.json({ products: items });
  });

  app.get('/api/products/:id', (req: Request, res: Response) => {
    const store = readStore();
    const product = store.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    res.json({ product });
  });

  app.post('/api/products', (req: Request, res: Response) => {
    const body = req.body ?? {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const category = body.category;
    const price = Number(body.price);
    const unit = typeof body.unit === 'string' ? body.unit.trim() : '';
    const stock = Math.floor(Number(body.stock));
    const origin = typeof body.origin === 'string' ? body.origin.trim() : 'Local Partner Farm';
    const description =
      typeof body.description === 'string' && body.description.trim()
        ? body.description.trim()
        : 'Freshly stocked neighborhood grocery staple.';
    const storageNote =
      typeof body.storageNote === 'string' && body.storageNote.trim()
        ? body.storageNote.trim()
        : 'Store in a cool, dry place or refrigerate after opening.';

    if (!name || name.length > 80) {
      res.status(400).json({ error: 'Please provide a valid product name (1–80 characters).' });
      return;
    }
    if (!isValidCategory(category)) {
      res.status(400).json({ error: 'Please choose a valid grocery category.' });
      return;
    }
    if (!Number.isFinite(price) || price <= 0 || price > 1000) {
      res.status(400).json({ error: 'Price must be a positive number up to $1,000.' });
      return;
    }
    if (!unit || unit.length > 40) {
      res.status(400).json({ error: 'Please provide a valid unit label (e.g., 1 lb bag).' });
      return;
    }
    if (!Number.isFinite(stock) || stock < 0 || stock > 10000) {
      res.status(400).json({ error: 'Stock must be a whole number between 0 and 10,000.' });
      return;
    }

    const store = readStore();
    const baseId = `prod-${slugify(name) || 'item'}`;
    let id = baseId;
    let suffix = 2;
    while (store.products.some((p) => p.id === id)) {
      id = `${baseId}-${suffix++}`;
    }

    const product: Product = {
      id,
      name,
      category,
      price: roundMoney(price),
      unit,
      stock,
      origin,
      description,
      storageNote,
      featured: false,
    };

    store.products.push(product);
    writeStore(store);
    res.status(201).json({ product });
  });

  app.patch('/api/products/:id', (req: Request, res: Response) => {
    const store = readStore();
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    const existing = store.products[idx];
    const body = req.body ?? {};
    const updated: Product = { ...existing };

    if (body.name !== undefined) {
      const name = typeof body.name === 'string' ? body.name.trim() : '';
      if (!name || name.length > 80) {
        res.status(400).json({ error: 'Product name must be 1–80 characters.' });
        return;
      }
      updated.name = name;
    }

    if (body.category !== undefined) {
      if (!isValidCategory(body.category)) {
        res.status(400).json({ error: 'Invalid grocery category.' });
        return;
      }
      updated.category = body.category;
    }

    if (body.price !== undefined) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price <= 0 || price > 1000) {
        res.status(400).json({ error: 'Price must be between $0.01 and $1,000.' });
        return;
      }
      updated.price = roundMoney(price);
    }

    if (body.stock !== undefined) {
      const stock = Math.floor(Number(body.stock));
      if (!Number.isFinite(stock) || stock < 0 || stock > 10000) {
        res.status(400).json({ error: 'Stock must be a whole number between 0 and 10,000.' });
        return;
      }
      updated.stock = stock;
    }

    if (body.unit !== undefined) {
      const unit = typeof body.unit === 'string' ? body.unit.trim() : '';
      if (!unit || unit.length > 40) {
        res.status(400).json({ error: 'Unit must be 1–40 characters.' });
        return;
      }
      updated.unit = unit;
    }

    if (body.origin !== undefined && typeof body.origin === 'string' && body.origin.trim()) {
      updated.origin = body.origin.trim();
    }

    store.products[idx] = updated;
    writeStore(store);
    res.json({ product: updated });
  });

  app.delete('/api/products/:id', (req: Request, res: Response) => {
    const store = readStore();
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const [removed] = store.products.splice(idx, 1);
    writeStore(store);
    res.json({ deleted: removed.id });
  });

  // Orders API
  app.get('/api/orders', (_req: Request, res: Response) => {
    const store = readStore();
    const orders = [...store.orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    res.json({ orders });
  });

  app.post('/api/orders', (req: Request, res: Response) => {
    const body = req.body ?? {};
    const customer = body.customer ?? {};
    const fullName = typeof customer.fullName === 'string' ? customer.fullName.trim() : '';
    const phone = typeof customer.phone === 'string' ? customer.phone.trim() : '';
    const address = typeof customer.address === 'string' ? customer.address.trim() : '';
    const city = typeof customer.city === 'string' ? customer.city.trim() : '';
    const postalCode = typeof customer.postalCode === 'string' ? customer.postalCode.trim() : '';
    const notes = typeof customer.notes === 'string' ? customer.notes.trim().slice(0, 240) : '';
    const deliverySlot = typeof body.deliverySlot === 'string' ? body.deliverySlot.trim() : '';
    const paymentMethod = body.paymentMethod;
    const rawPromo = typeof body.promoCode === 'string' ? body.promoCode.trim().toUpperCase() : '';
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!fullName || !phone || !address || !city || !postalCode) {
      res.status(400).json({ error: 'Please complete all required delivery address fields.' });
      return;
    }
    if (!deliverySlot) {
      res.status(400).json({ error: 'Please choose a delivery time window.' });
      return;
    }
    if (!VALID_PAYMENTS.includes(paymentMethod)) {
      res.status(400).json({ error: 'Please choose a valid payment method.' });
      return;
    }
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Your grocery bag is empty.' });
      return;
    }

    const store = readStore();
    const orderItems: OrderItem[] = [];
    const qtyByProduct = new Map<string, number>();

    for (const entry of rawItems) {
      const productId = typeof entry?.productId === 'string' ? entry.productId : '';
      const quantity = Math.floor(Number(entry?.quantity));
      if (!productId || !Number.isFinite(quantity) || quantity <= 0) {
        res.status(400).json({ error: 'Invalid item quantity in order.' });
        return;
      }
      qtyByProduct.set(productId, (qtyByProduct.get(productId) ?? 0) + quantity);
    }

    // Validate stock and compute authoritative pricing server-side
    let subtotal = 0;
    for (const [productId, quantity] of qtyByProduct.entries()) {
      const product = store.products.find((p) => p.id === productId);
      if (!product) {
        res.status(400).json({ error: 'One of the items in your bag is no longer available.' });
        return;
      }
      if (product.stock < quantity) {
        res.status(409).json({
          error: `Only ${product.stock} left in stock for ${product.name}.`,
        });
        return;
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

    // Deduct stock
    for (const [productId, quantity] of qtyByProduct.entries()) {
      const product = store.products.find((p) => p.id === productId);
      if (product) {
        product.stock = Math.max(0, product.stock - quantity);
      }
    }

    const appliedPromo = rawPromo === PROMO_CODE_KEY ? PROMO_CODE_KEY : undefined;
    const discount = appliedPromo ? roundMoney(subtotal * PROMO_DISCOUNT_RATE) : 0;
    const discountedSubtotal = roundMoney(subtotal - discount);
    const deliveryFee =
      discountedSubtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
    const total = roundMoney(discountedSubtotal + deliveryFee);

    const order: Order = {
      id: `FM-${store.nextOrderNumber++}`,
      createdAt: new Date().toISOString(),
      customer: {
        fullName,
        phone,
        address,
        city,
        postalCode,
        ...(notes ? { notes } : {}),
      },
      deliverySlot: deliverySlot as Order['deliverySlot'],
      paymentMethod,
      ...(appliedPromo ? { promoCode: appliedPromo } : {}),
      items: orderItems,
      subtotal,
      discount,
      deliveryFee,
      total,
      status: 'Confirmed',
    };

    store.orders.unshift(order);
    writeStore(store);
    res.status(201).json({ order, products: store.products });
  });

  app.patch('/api/orders/:id', (req: Request, res: Response) => {
    const status = req.body?.status as OrderStatus;
    if (!VALID_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const store = readStore();
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    // Restore stock once if an active order is cancelled
    if (status === 'Cancelled' && order.status !== 'Cancelled') {
      for (const item of order.items) {
        const product = store.products.find((p) => p.id === item.productId);
        if (product) {
          product.stock += item.quantity;
        }
      }
    }

    order.status = status;
    writeStore(store);
    res.json({ order, products: store.products });
  });

  return app;
}

async function startServer() {
  const app = createApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Fieldstone Market running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
