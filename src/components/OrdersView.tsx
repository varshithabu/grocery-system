import { RotateCcw } from 'lucide-react';
import type { Order } from '../types.ts';
import { formatMoney, formatOrderDate, getStatusTone } from '../lib/format.ts';

interface OrdersViewProps {
  orders: Order[];
  isLoading: boolean;
  error: string | null;
  onReorder: (order: Order) => void;
  onCancelOrder: (orderId: string) => Promise<void>;
  onStartShopping: () => void;
}

export function OrdersView({
  orders,
  isLoading,
  error,
  onReorder,
  onCancelOrder,
  onStartShopping,
}: OrdersViewProps) {
  return (
    <main className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">
            Order History
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Track current deliveries, inspect receipts, or reorder past grocery baskets in one
            click.
          </p>
        </div>
        <span className="tabular-nums text-xs text-ink-muted">
          {orders.length} {orders.length === 1 ? 'order' : 'orders'}
        </span>
      </div>

      <div className="mt-10 border-t border-line">
        {isLoading ? (
          <div className="space-y-4 py-8">
            {[1, 2].map((idx) => (
              <div key={idx} className="h-36 animate-pulse rounded-lg bg-surface-muted" />
            ))}
          </div>
        ) : error ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-[#8b2c24]">{error}</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="py-20 text-center">
            <p className="font-display text-xl text-ink">No orders placed yet</p>
            <p className="mt-2 text-sm text-ink-muted">
              Once you place a grocery order, its receipt and delivery status will appear here.
            </p>
            <button
              type="button"
              onClick={onStartShopping}
              className="cursor-pointer mt-6 rounded-md bg-forest px-5 py-2.5 text-sm font-medium text-white hover:bg-forest-hover settle"
            >
              Shop Groceries
            </button>
          </div>
        ) : (
          <div className="divide-y divide-line">
            {orders.map((order) => (
              <article key={order.id} className="py-8">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted">
                      <span className="font-mono font-medium text-ink">{order.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatOrderDate(order.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-medium ${getStatusTone(order.status)}`}>
                        {order.status}
                      </span>
                    </div>
                    <h2 className="mt-2 text-base font-semibold text-ink">
                      {order.customer.fullName} — {order.customer.address}, {order.customer.city}{' '}
                      {order.customer.postalCode}
                    </h2>
                    <p className="mt-1 text-xs text-ink-muted">
                      Window: {order.deliverySlot} · Payment: {order.paymentMethod}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="tabular-nums text-lg font-semibold text-ink">
                      {formatMoney(order.total)}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {order.items.reduce((sum, i) => sum + i.quantity, 0)} units
                    </p>
                  </div>
                </div>

                <ul className="mt-5 grid gap-2 border-t border-line pt-4 sm:grid-cols-2">
                  {order.items.map((item) => (
                    <li
                      key={`${order.id}-${item.productId}`}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="truncate text-ink-muted">
                        {item.quantity} × {item.name}{' '}
                        <span className="text-xs text-ink-subtle">({item.unit})</span>
                      </span>
                      <span className="tabular-nums shrink-0 text-ink">
                        {formatMoney(item.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                {order.customer.notes && (
                  <p className="mt-3 text-xs text-ink-muted">
                    Delivery note: {order.customer.notes}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onReorder(order)}
                    className="cursor-pointer inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3.5 py-2 text-xs font-medium text-ink hover:border-forest hover:text-forest settle"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reorder Items</span>
                  </button>

                  {order.status === 'Confirmed' && (
                    <button
                      type="button"
                      onClick={() => void onCancelOrder(order.id)}
                      className="cursor-pointer rounded-md px-3 py-2 text-xs font-medium text-[#8b2c24] hover:bg-[#fbf2f1] settle"
                    >
                      Cancel Order
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
