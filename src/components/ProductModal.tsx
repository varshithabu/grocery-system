import { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import type { Product } from '../types.ts';
import { formatMoney, getStockLabel } from '../lib/format.ts';
import { ProductVisual } from './ProductVisual.tsx';

interface ProductModalProps {
  product: Product | null;
  cartQuantity: number;
  onClose: () => void;
  onSetQuantity: (product: Product, quantity: number) => void;
}

export function ProductModal({
  product,
  cartQuantity,
  onClose,
  onSetQuantity,
}: ProductModalProps) {
  const [selectedQty, setSelectedQty] = useState(1);

  useEffect(() => {
    setSelectedQty(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const stockInfo = getStockLabel(product.stock);
  const availableToAdd = Math.max(0, product.stock - cartQuantity);

  const handleAdd = () => {
    if (availableToAdd <= 0) return;
    const qtyToAdd = Math.min(selectedQty, availableToAdd);
    onSetQuantity(product, cartQuantity + qtyToAdd);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
    >
      <div
        className="relative grid w-full max-w-3xl overflow-hidden rounded-lg border border-line bg-surface shadow-xl md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-md border border-line bg-surface/90 text-ink hover:bg-surface-muted settle"
          aria-label="Close product details"
        >
          <X className="h-4 w-4" />
        </button>

        <ProductVisual
          src={product.imageUrl}
          alt={product.name}
          category={product.category}
          className="aspect-[4/3] w-full md:aspect-auto md:h-full"
        />

        <div className="flex flex-col justify-between p-6 sm:p-8">
          <div>
            <div className="flex items-center gap-2 text-xs text-ink-muted">
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span>{product.origin}</span>
            </div>

            <h2
              id="product-modal-title"
              className="mt-2 font-display text-2xl font-semibold leading-snug text-ink"
            >
              {product.name}
            </h2>

            <div className="mt-3 flex items-baseline gap-3">
              <span className="tabular-nums text-xl font-semibold text-ink">
                {formatMoney(product.price)}
              </span>
              <span className="text-sm text-ink-muted">{product.unit}</span>
            </div>

            <p className={`mt-2 text-xs font-medium ${stockInfo.tone}`}>
              {stockInfo.text}
              {cartQuantity > 0 && ` · ${cartQuantity} currently in bag`}
            </p>

            <p className="mt-5 text-sm leading-relaxed text-ink-muted">{product.description}</p>

            <div className="mt-5 border-t border-line pt-4">
              <p className="text-xs font-medium text-ink">Storage</p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">{product.storageNote}</p>
            </div>
          </div>

          <div className="mt-8 flex items-center gap-3">
            <div className="inline-flex h-11 items-center rounded-md border border-line bg-canvas">
              <button
                type="button"
                onClick={() => setSelectedQty((q) => Math.max(1, q - 1))}
                disabled={availableToAdd <= 0 || selectedQty <= 1}
                className="cursor-pointer inline-flex h-full w-10 items-center justify-center text-ink disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-8 text-center text-sm font-medium tabular-nums text-ink">
                {availableToAdd <= 0 ? 0 : selectedQty}
              </span>
              <button
                type="button"
                onClick={() => setSelectedQty((q) => Math.min(availableToAdd, q + 1))}
                disabled={availableToAdd <= 0 || selectedQty >= availableToAdd}
                className="cursor-pointer inline-flex h-full w-10 items-center justify-center text-ink disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              disabled={availableToAdd <= 0}
              className="cursor-pointer h-11 flex-1 whitespace-nowrap rounded-md bg-forest px-5 text-sm font-medium text-white hover:bg-forest-hover disabled:cursor-not-allowed disabled:bg-line-strong disabled:text-ink-muted settle"
            >
              {product.stock <= 0
                ? 'Out of stock'
                : availableToAdd <= 0
                  ? 'Max available in bag'
                  : `Add to Bag · ${formatMoney(product.price * selectedQty)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
