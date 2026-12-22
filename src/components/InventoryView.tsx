import { type FormEvent, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  GROCERY_CATEGORIES,
  type GroceryCategory,
  type Order,
  type OrderStatus,
  type Product,
} from '../types.ts';
import { formatMoney, formatOrderDate, getStatusTone } from '../lib/format.ts';

interface InventoryViewProps {
  products: Product[];
  orders: Order[];
  onCreateProduct: (input: {
    name: string;
    category: GroceryCategory;
    price: number;
    unit: string;
    stock: number;
    origin: string;
    description: string;
  }) => Promise<void>;
  onUpdateProduct: (
    id: string,
    patch: Partial<Pick<Product, 'price' | 'stock'>>,
  ) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
}

const ORDER_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Packing',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export function InventoryView({
  products,
  orders,
  onCreateProduct,
  onUpdateProduct,
  onDeleteProduct,
  onUpdateOrderStatus,
}: InventoryViewProps) {
  const [activeTab, setActiveTab] = useState<'stock' | 'fulfillment'>('stock');
  const [showAddForm, setShowAddForm] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<GroceryCategory>('Produce');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('');
  const [stock, setStock] = useState('15');
  const [origin, setOrigin] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [editingPrice, setEditingPrice] = useState<Record<string, string>>({});
  const [editingStock, setEditingStock] = useState<Record<string, string>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const lowStockCount = products.filter((p) => p.stock > 0 && p.stock <= 6).length;
  const outOfStockCount = products.filter((p) => p.stock === 0).length;
  const activeOrdersCount = orders.filter(
    (o) => o.status !== 'Delivered' && o.status !== 'Cancelled',
  ).length;
  const totalRevenue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.total, 0);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    setFormError('');
    const parsedPrice = Number(price);
    const parsedStock = Math.floor(Number(stock));
    if (!name.trim() || !unit.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Please provide a product name, unit, and valid positive price.');
      return;
    }

    setSaving(true);
    try {
      await onCreateProduct({
        name: name.trim(),
        category,
        price: parsedPrice,
        unit: unit.trim(),
        stock: Number.isFinite(parsedStock) && parsedStock >= 0 ? parsedStock : 0,
        origin: origin.trim() || 'Local Partner Farm',
        description: description.trim() || 'Freshly stocked neighborhood grocery staple.',
      });
      setName('');
      setPrice('');
      setUnit('');
      setStock('15');
      setOrigin('');
      setDescription('');
      setShowAddForm(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to add item.');
    } finally {
      setSaving(false);
    }
  };

  const commitRowUpdate = async (product: Product) => {
    const rawPrice = editingPrice[product.id];
    const rawStock = editingStock[product.id];
    const patch: Partial<Pick<Product, 'price' | 'stock'>> = {};

    if (rawPrice !== undefined) {
      const parsed = Number(rawPrice);
      if (Number.isFinite(parsed) && parsed > 0 && parsed !== product.price) {
        patch.price = parsed;
      }
    }
    if (rawStock !== undefined) {
      const parsed = Math.floor(Number(rawStock));
      if (Number.isFinite(parsed) && parsed >= 0 && parsed !== product.stock) {
        patch.stock = parsed;
      }
    }

    if (Object.keys(patch).length > 0) {
      await onUpdateProduct(product.id, patch);
    }

    setEditingPrice((prev) => {
      const next = { ...prev };
      delete next[product.id];
      return next;
    });
    setEditingStock((prev) => {
      const next = { ...prev };
      delete next[product.id];
      return next;
    });
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            Store Inventory
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Manage live catalog prices, restock quantities, and customer order fulfillment.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setActiveTab('stock');
            setShowAddForm((prev) => !prev);
          }}
          className="cursor-pointer inline-flex items-center gap-1.5 self-start whitespace-nowrap rounded-md bg-forest px-4 py-2 text-sm font-medium text-white hover:bg-forest-hover sm:self-auto settle"
        >
          <Plus className="h-4 w-4" />
          <span>{showAddForm ? 'Close Form' : 'Add Product'}</span>
        </button>
      </div>

      {/* Quiet Summary Strip */}
      <dl className="mt-8 grid grid-cols-2 gap-6 border-y border-line py-5 sm:grid-cols-4">
        <div>
          <dt className="text-xs text-ink-muted">Catalog Items</dt>
          <dd className="mt-1 tabular-nums font-display text-2xl font-medium text-ink">
            {products.length}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Low / Out of Stock</dt>
          <dd className="mt-1 tabular-nums font-display text-2xl font-medium text-ink">
            {lowStockCount + outOfStockCount}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Active Orders</dt>
          <dd className="mt-1 tabular-nums font-display text-2xl font-medium text-ink">
            {activeOrdersCount}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Order Revenue</dt>
          <dd className="mt-1 tabular-nums font-display text-2xl font-medium text-ink">
            {formatMoney(totalRevenue)}
          </dd>
        </div>
      </dl>

      {/* Add Product Inline Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="mt-8 rounded-lg border border-line bg-surface p-5 sm:p-6"
        >
          <h2 className="font-display text-lg font-medium text-ink">New Grocery Item</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-ink" htmlFor="inv-name">
                Product Name *
              </label>
              <input
                id="inv-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Organic Strawberries"
                className="mt-1 h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink" htmlFor="inv-category">
                Category *
              </label>
              <select
                id="inv-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as GroceryCategory)}
                className="mt-1 h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink focus:border-forest focus:outline-none"
              >
                {GROCERY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink" htmlFor="inv-unit">
                Unit / Weight *
              </label>
              <input
                id="inv-unit"
                type="text"
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="1 lb clamshell"
                className="mt-1 h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink" htmlFor="inv-price">
                Price (USD) *
              </label>
              <input
                id="inv-price"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="4.95"
                className="mt-1 h-10 w-full rounded-md border border-line bg-canvas px-3 tabular-nums text-sm text-ink focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink" htmlFor="inv-stock">
                Opening Stock *
              </label>
              <input
                id="inv-stock"
                type="number"
                min="0"
                step="1"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="mt-1 h-10 w-full rounded-md border border-line bg-canvas px-3 tabular-nums text-sm text-ink focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink" htmlFor="inv-origin">
                Origin / Supplier
              </label>
              <input
                id="inv-origin"
                type="text"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="Valley Berry Farm"
                className="mt-1 h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink focus:border-forest focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-ink" htmlFor="inv-desc">
                Description
              </label>
              <input
                id="inv-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short note shown in the product detail drawer."
                className="mt-1 h-10 w-full rounded-md border border-line bg-canvas px-3 text-sm text-ink focus:border-forest focus:outline-none"
              />
            </div>
          </div>

          {formError && <p className="mt-3 text-xs text-[#8b2c24]">{formError}</p>}

          <div className="mt-5 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer rounded-md bg-forest px-5 py-2 text-sm font-medium text-white hover:bg-forest-hover disabled:opacity-60 settle"
            >
              {saving ? 'Saving...' : 'Save Product'}
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="cursor-pointer rounded-md border border-line px-4 py-2 text-sm font-medium text-ink-muted hover:text-ink settle"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Segmented Workspace Tabs */}
      <div className="mt-8 inline-flex items-center gap-1 rounded-lg bg-surface-muted p-1">
        <button
          type="button"
          onClick={() => setActiveTab('stock')}
          className={`cursor-pointer whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-medium settle ${
            activeTab === 'stock' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
          }`}
        >
          Catalog Stock ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('fulfillment')}
          className={`cursor-pointer whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-medium settle ${
            activeTab === 'fulfillment'
              ? 'bg-surface text-ink shadow-xs'
              : 'text-ink-muted hover:text-ink'
          }`}
        >
          Order Fulfillment ({orders.length})
        </button>
      </div>

      {activeTab === 'stock' ? (
        <div className="mt-6 overflow-x-auto border-t border-line">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs font-medium text-ink-muted">
                <th className="py-3 pr-4">Item</th>
                <th className="py-3 pr-4">Aisle</th>
                <th className="py-3 pr-4">Price</th>
                <th className="py-3 pr-4">Stock</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {products.map((product) => {
                const priceVal =
                  editingPrice[product.id] !== undefined
                    ? editingPrice[product.id]
                    : product.price.toFixed(2);
                const stockVal =
                  editingStock[product.id] !== undefined
                    ? editingStock[product.id]
                    : String(product.stock);
                const dirty =
                  (editingPrice[product.id] !== undefined &&
                    Number(editingPrice[product.id]) !== product.price) ||
                  (editingStock[product.id] !== undefined &&
                    Math.floor(Number(editingStock[product.id])) !== product.stock);

                return (
                  <tr key={product.id} className="align-middle">
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-ink">{product.name}</p>
                      <p className="text-xs text-ink-muted">{product.unit}</p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-ink-muted">{product.category}</td>
                    <td className="py-3.5 pr-4">
                      <div className="inline-flex items-center">
                        <span className="mr-1 text-xs text-ink-muted">$</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          value={priceVal}
                          onChange={(e) =>
                            setEditingPrice((prev) => ({
                              ...prev,
                              [product.id]: e.target.value,
                            }))
                          }
                          aria-label={`Price for ${product.name}`}
                          className="h-8 w-20 rounded-md border border-line bg-surface px-2 tabular-nums text-xs text-ink focus:border-forest focus:outline-none"
                        />
                      </div>
                    </td>
                    <td className="py-3.5 pr-4">
                      <input
                        type="number"
                        step="1"
                        min="0"
                        value={stockVal}
                        onChange={(e) =>
                          setEditingStock((prev) => ({
                            ...prev,
                            [product.id]: e.target.value,
                          }))
                        }
                        aria-label={`Stock for ${product.name}`}
                        className={`h-8 w-20 rounded-md border border-line bg-surface px-2 tabular-nums text-xs focus:border-forest focus:outline-none ${
                          product.stock === 0
                            ? 'text-[#8b2c24]'
                            : product.stock <= 6
                              ? 'text-[#7b4f12]'
                              : 'text-ink'
                        }`}
                      />
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {dirty ? (
                          <button
                            type="button"
                            onClick={() => void commitRowUpdate(product)}
                            className="cursor-pointer rounded-md bg-forest px-2.5 py-1.5 text-xs font-medium text-white hover:bg-forest-hover settle"
                          >
                            Save
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              void onUpdateProduct(product.id, { stock: product.stock + 10 })
                            }
                            className="cursor-pointer rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-surface-muted settle"
                          >
                            +10 Stock
                          </button>
                        )}

                        {confirmDeleteId === product.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                void onDeleteProduct(product.id);
                              }}
                              className="cursor-pointer rounded-md bg-[#8b2c24] px-2.5 py-1.5 text-xs font-medium text-white"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="cursor-pointer rounded-md px-2 py-1.5 text-xs text-ink-muted hover:text-ink"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(product.id)}
                            className="cursor-pointer rounded-md p-1.5 text-ink-subtle hover:bg-[#fbf2f1] hover:text-[#8b2c24] settle"
                            aria-label={`Delete ${product.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto border-t border-line">
          {orders.length === 0 ? (
            <p className="py-12 text-center text-sm text-ink-muted">No orders to manage yet.</p>
          ) : (
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs font-medium text-ink-muted">
                  <th className="py-3 pr-4">Order</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">Delivery Window</th>
                  <th className="py-3 pr-4">Total</th>
                  <th className="py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="py-3.5 pr-4">
                      <p className="font-mono text-xs font-medium text-ink">{order.id}</p>
                      <p className="text-xs text-ink-muted">{formatOrderDate(order.createdAt)}</p>
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-medium text-ink">{order.customer.fullName}</p>
                      <p className="text-xs text-ink-muted">
                        {order.paymentMethod} · {order.items.length} line items
                      </p>
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-ink-muted">{order.deliverySlot}</td>
                    <td className="py-3.5 pr-4 tabular-nums font-medium text-ink">
                      {formatMoney(order.total)}
                    </td>
                    <td className="py-3.5 text-right">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          void onUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                        }
                        aria-label={`Fulfillment status for order ${order.id}`}
                        className={`h-8 cursor-pointer rounded-md border border-line bg-surface px-2.5 text-xs font-medium focus:border-forest focus:outline-none ${getStatusTone(
                          order.status,
                        )}`}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st} className="text-ink">
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </main>
  );
}
