import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  type CartItem,
  type CustomerDetails,
  type DeliverySlot,
  type GroceryCategory,
  type Order,
  type OrderStatus,
  type PaymentMethod,
  type Product,
} from './types.ts';
import { Header, type AppView } from './components/Header.tsx';
import { StorefrontView, type SortOption } from './components/StorefrontView.tsx';
import { CategoriesView } from './components/CategoriesView.tsx';
import { OrdersView } from './components/OrdersView.tsx';
import { InventoryView } from './components/InventoryView.tsx';
import { BagDrawer } from './components/BagDrawer.tsx';
import { ProductModal } from './components/ProductModal.tsx';

const CART_STORAGE_KEY = 'fieldstone_market_bag_v1';

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is CartItem =>
        typeof entry?.productId === 'string' &&
        typeof entry?.quantity === 'number' &&
        entry.quantity > 0,
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [view, setView] = useState<AppView>('shop');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [bagOpen, setBagOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<'All' | GroceryCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const fetchProducts = useCallback(async () => {
    try {
      setProductsError(null);
      const res = await fetch('/api/products');
      if (!res.ok) throw new Error('Unable to load groceries right now.');
      const data = (await res.json()) as { products: Product[] };
      setProducts(data.products);
    } catch (err) {
      setProductsError(err instanceof Error ? err.message : 'Unable to load groceries.');
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      setOrdersError(null);
      const res = await fetch('/api/orders');
      if (!res.ok) throw new Error('Unable to load order history right now.');
      const data = (await res.json()) as { orders: Order[] };
      setOrders(data.orders);
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : 'Unable to load orders.');
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    void fetchProducts();
    void fetchOrders();
  }, [fetchProducts, fetchOrders]);

  // Keep cart quantities valid if stock drops or an item is removed
  useEffect(() => {
    if (products.length === 0) return;
    setCart((prev) => {
      const next: CartItem[] = [];
      for (const item of prev) {
        const product = products.find((p) => p.id === item.productId);
        if (!product || product.stock <= 0) continue;
        next.push({
          productId: product.id,
          quantity: Math.min(item.quantity, product.stock),
        });
      }
      if (
        next.length === prev.length &&
        next.every((item, i) => item.productId === prev[i].productId && item.quantity === prev[i].quantity)
      ) {
        return prev;
      }
      return next;
    });
  }, [products]);

  const cartQuantities = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of cart) {
      map[item.productId] = item.quantity;
    }
    return map;
  }, [cart]);

  const bagCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const selectedProduct = useMemo(
    () => (selectedProductId ? products.find((p) => p.id === selectedProductId) ?? null : null),
    [products, selectedProductId],
  );

  const handleSetQuantity = useCallback(
    (product: Product, quantity: number) => {
      const clamped = Math.max(0, Math.min(Math.floor(quantity), product.stock));
      setCart((prev) => {
        const existing = prev.find((item) => item.productId === product.id);
        if (clamped <= 0) {
          return prev.filter((item) => item.productId !== product.id);
        }
        if (!existing) {
          showNotice(`Added ${product.name} to bag`);
          return [...prev, { productId: product.id, quantity: clamped }];
        }
        return prev.map((item) =>
          item.productId === product.id ? { ...item, quantity: clamped } : item,
        );
      });
    },
    [showNotice],
  );

  const handleRemoveFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const handleNavigate = (nextView: AppView) => {
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePickCategory = (category: GroceryCategory) => {
    setSelectedCategory(category);
    setSearchQuery('');
    setView('shop');
    window.setTimeout(() => {
      const el = document.getElementById('grocery-shelf');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleSubmitOrder = async (payload: {
    customer: CustomerDetails;
    deliverySlot: DeliverySlot;
    paymentMethod: PaymentMethod;
    promoCode?: string;
  }): Promise<Order> => {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        items: cart,
      }),
    });
    const data = (await res.json()) as { order?: Order; products?: Product[]; error?: string };
    if (!res.ok || !data.order) {
      throw new Error(data.error || 'Could not place order.');
    }
    if (data.products) {
      setProducts(data.products);
    }
    setOrders((prev) => [data.order!, ...prev]);
    setCart([]);
    showNotice(`Order ${data.order.id} confirmed`);
    return data.order;
  };

  const handleReorder = (order: Order) => {
    let addedCount = 0;
    setCart((prev) => {
      const next = [...prev];
      for (const orderItem of order.items) {
        const product = products.find((p) => p.id === orderItem.productId);
        if (!product || product.stock <= 0) continue;
        const idx = next.findIndex((entry) => entry.productId === product.id);
        const existingQty = idx >= 0 ? next[idx].quantity : 0;
        const desiredQty = Math.min(product.stock, existingQty + orderItem.quantity);
        if (desiredQty > existingQty) addedCount += desiredQty - existingQty;
        if (idx >= 0) {
          next[idx] = { productId: product.id, quantity: desiredQty };
        } else if (desiredQty > 0) {
          next.push({ productId: product.id, quantity: desiredQty });
        }
      }
      return next;
    });
    if (addedCount > 0) {
      setBagOpen(true);
      showNotice(`Added ${addedCount} items from ${order.id}`);
    } else {
      showNotice('Items from that order are currently out of stock.');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const data = (await res.json()) as { order?: Order; products?: Product[]; error?: string };
    if (!res.ok || !data.order) {
      showNotice(data.error || 'Could not update order status.');
      return;
    }
    setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order! : o)));
    if (data.products) setProducts(data.products);
    showNotice(`Order ${orderId} updated to ${status}`);
  };

  const handleCreateProduct = async (input: {
    name: string;
    category: GroceryCategory;
    price: number;
    unit: string;
    stock: number;
    origin: string;
    description: string;
  }) => {
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = (await res.json()) as { product?: Product; error?: string };
    if (!res.ok || !data.product) {
      throw new Error(data.error || 'Unable to add product.');
    }
    setProducts((prev) => [...prev, data.product!]);
    showNotice(`Added ${data.product.name} to catalog`);
  };

  const handleUpdateProduct = async (
    id: string,
    patch: Partial<Pick<Product, 'price' | 'stock'>>,
  ) => {
    const res = await fetch(`/api/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = (await res.json()) as { product?: Product; error?: string };
    if (!res.ok || !data.product) {
      showNotice(data.error || 'Unable to update item.');
      return;
    }
    setProducts((prev) => prev.map((p) => (p.id === id ? data.product! : p)));
    showNotice(`Updated ${data.product.name}`);
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await fetch(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!res.ok) {
      showNotice('Unable to delete item.');
      return;
    }
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setCart((prev) => prev.filter((entry) => entry.productId !== id));
    showNotice('Item removed from catalog');
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Header
        activeView={view}
        onNavigate={handleNavigate}
        bagCount={bagCount}
        onOpenBag={() => setBagOpen(true)}
      />

      <div className="flex-1">
        {view === 'shop' && (
          <StorefrontView
            products={products}
            isLoading={loadingProducts}
            error={productsError}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortBy={sortBy}
            onSortChange={setSortBy}
            cartQuantities={cartQuantities}
            onSetQuantity={handleSetQuantity}
            onInspectProduct={(p) => setSelectedProductId(p.id)}
            onViewOrders={() => handleNavigate('orders')}
          />
        )}

        {view === 'categories' && (
          <CategoriesView products={products} onPickCategory={handlePickCategory} />
        )}

        {view === 'orders' && (
          <OrdersView
            orders={orders}
            isLoading={loadingOrders}
            error={ordersError}
            onReorder={handleReorder}
            onCancelOrder={(id) => handleUpdateOrderStatus(id, 'Cancelled')}
            onStartShopping={() => handleNavigate('shop')}
          />
        )}

        {view === 'inventory' && (
          <InventoryView
            products={products}
            orders={orders}
            onCreateProduct={handleCreateProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            onUpdateOrderStatus={handleUpdateOrderStatus}
          />
        )}
      </div>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p className="font-display text-sm font-medium text-ink">Fieldstone Market</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              type="button"
              onClick={() => handleNavigate('shop')}
              className="cursor-pointer hover:text-ink settle"
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('categories')}
              className="cursor-pointer hover:text-ink settle"
            >
              Categories
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('orders')}
              className="cursor-pointer hover:text-ink settle"
            >
              Orders
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('inventory')}
              className="cursor-pointer hover:text-ink settle"
            >
              Inventory
            </button>
          </div>
          <p>© {new Date().getFullYear()} Fieldstone Market. Daily local delivery 8 AM – 8 PM.</p>
        </div>
      </footer>

      <ProductModal
        product={selectedProduct}
        cartQuantity={selectedProduct ? cartQuantities[selectedProduct.id] ?? 0 : 0}
        onClose={() => setSelectedProductId(null)}
        onSetQuantity={handleSetQuantity}
      />

      <BagDrawer
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        cart={cart}
        products={products}
        onSetQuantity={handleSetQuantity}
        onRemoveItem={handleRemoveFromCart}
        onSubmitOrder={handleSubmitOrder}
        onGoToOrders={() => handleNavigate('orders')}
      />

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-md bg-ink px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
