import { type FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Minus, Plus, Trash2, X } from 'lucide-react';
import {
  FREE_DELIVERY_THRESHOLD,
  PROMO_CODE_KEY,
  PROMO_DISCOUNT_RATE,
  STANDARD_DELIVERY_FEE,
  type CartItem,
  type CustomerDetails,
  type DeliverySlot,
  type Order,
  type PaymentMethod,
  type Product,
} from '../types.ts';
import { formatMoney } from '../lib/format.ts';
import { CategoryIcon } from './ProductVisual.tsx';

type DrawerStep = 'bag' | 'checkout' | 'confirmed';

const DELIVERY_SLOTS: DeliverySlot[] = [
  'Today, 2:00 PM – 4:00 PM',
  'Today, 5:00 PM – 7:00 PM',
  'Tomorrow, 9:00 AM – 11:00 AM',
  'Tomorrow, 1:00 PM – 3:00 PM',
];

interface BagDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: Product[];
  onSetQuantity: (product: Product, qty: number) => void;
  onRemoveItem: (productId: string) => void;
  onSubmitOrder: (payload: {
    customer: CustomerDetails;
    deliverySlot: DeliverySlot;
    paymentMethod: PaymentMethod;
    promoCode?: string;
  }) => Promise<Order>;
  onGoToOrders: () => void;
}

export function BagDrawer({
  open,
  onClose,
  cart,
  products,
  onSetQuantity,
  onRemoveItem,
  onSubmitOrder,
  onGoToOrders,
}: BagDrawerProps) {
  const [step, setStep] = useState<DrawerStep>('bag');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [promoError, setPromoError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [notes, setNotes] = useState('');
  const [deliverySlot, setDeliverySlot] = useState<DeliverySlot>(DELIVERY_SLOTS[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (open && step === 'confirmed' && cart.length > 0) {
      setStep('bag');
      setConfirmedOrder(null);
    }
  }, [open, cart.length, step]);

  if (!open) return null;

  const lineItems = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      return { product, quantity: item.quantity, lineTotal: product.price * item.quantity };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const subtotal = Math.round(lineItems.reduce((sum, item) => sum + item.lineTotal, 0) * 100) / 100;
  const discount =
    appliedPromo === PROMO_CODE_KEY
      ? Math.round(subtotal * PROMO_DISCOUNT_RATE * 100) / 100
      : 0;
  const discountedSubtotal = Math.round((subtotal - discount) * 100) / 100;
  const deliveryFee =
    lineItems.length === 0
      ? 0
      : discountedSubtotal >= FREE_DELIVERY_THRESHOLD
        ? 0
        : STANDARD_DELIVERY_FEE;
  const total = Math.round((discountedSubtotal + deliveryFee) * 100) / 100;
  const remainingForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - discountedSubtotal);
  const progressPct = Math.min(100, (discountedSubtotal / FREE_DELIVERY_THRESHOLD) * 100);

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setAppliedPromo('');
      setPromoError('');
      return;
    }
    if (code === PROMO_CODE_KEY) {
      setAppliedPromo(code);
      setPromoError('');
    } else {
      setAppliedPromo('');
      setPromoError(`Unknown code. Try ${PROMO_CODE_KEY} for 10% off.`);
    }
  };

  const handleCheckoutSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitError('');

    if (!fullName.trim() || !phone.trim() || !address.trim() || !city.trim() || !postalCode.trim()) {
      setSubmitError('Please fill in all required delivery fields.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await onSubmitOrder({
        customer: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          address: address.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
          notes: notes.trim() || undefined,
        },
        deliverySlot,
        paymentMethod,
        promoCode: appliedPromo || undefined,
      });
      setConfirmedOrder(order);
      setAppliedPromo('');
      setPromoInput('');
      setStep('confirmed');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to place order right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('bag');
      setConfirmedOrder(null);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/35 backdrop-blur-[1px]"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag and checkout"
    >
      <aside
        className="flex h-full w-full max-w-md flex-col bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex items-center gap-2">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => {
                  setSubmitError('');
                  setStep('bag');
                }}
                className="cursor-pointer rounded-md p-1 text-ink-muted hover:bg-surface-muted hover:text-ink settle"
                aria-label="Back to bag"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <h2 className="font-display text-xl font-medium text-ink">
              {step === 'bag'
                ? 'Your Bag'
                : step === 'checkout'
                  ? 'Delivery & Checkout'
                  : 'Order Confirmed'}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="cursor-pointer rounded-md p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink settle"
            aria-label="Close bag drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Drawer Body */}
        {step === 'bag' && (
          <>
            {lineItems.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <p className="font-display text-xl text-ink">Your bag is empty</p>
                <p className="mt-2 max-w-xs text-sm text-ink-muted">
                  Add seasonal produce, fresh bakery loaves, or pantry staples to start an order.
                </p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="cursor-pointer mt-6 rounded-md bg-forest px-5 py-2.5 text-sm font-medium text-white hover:bg-forest-hover settle"
                >
                  Browse Groceries
                </button>
              </div>
            ) : (
              <>
                <div className="border-b border-line bg-canvas px-5 py-3">
                  <p className="text-xs text-ink-muted">
                    {remainingForFreeDelivery <= 0 ? (
                      <span className="font-medium text-forest">
                        Your order qualifies for free local delivery.
                      </span>
                    ) : (
                      <>
                        Add{' '}
                        <span className="font-semibold tabular-nums text-ink">
                          {formatMoney(remainingForFreeDelivery)}
                        </span>{' '}
                        more for free delivery.
                      </>
                    )}
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full bg-forest settle"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-2">
                  <ul className="divide-y divide-line">
                    {lineItems.map(({ product, quantity, lineTotal }) => (
                      <li key={product.id} className="flex items-start gap-3 py-4">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-surface-muted text-forest/75">
                          <CategoryIcon category={product.category} className="h-5 w-5" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-medium text-ink">{product.name}</p>
                              <p className="text-xs text-ink-muted">
                                {product.unit} · {formatMoney(product.price)} each
                              </p>
                            </div>
                            <span className="tabular-nums text-sm font-semibold text-ink">
                              {formatMoney(lineTotal)}
                            </span>
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <div className="inline-flex h-8 items-center rounded-md border border-line bg-canvas">
                              <button
                                type="button"
                                onClick={() => onSetQuantity(product, quantity - 1)}
                                className="cursor-pointer inline-flex h-full w-7 items-center justify-center text-ink hover:bg-surface-muted"
                                aria-label={`Decrease quantity of ${product.name}`}
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="w-7 text-center tabular-nums text-xs font-medium text-ink">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onSetQuantity(product, Math.min(product.stock, quantity + 1))
                                }
                                disabled={quantity >= product.stock}
                                className="cursor-pointer inline-flex h-full w-7 items-center justify-center text-ink hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40"
                                aria-label={`Increase quantity of ${product.name}`}
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => onRemoveItem(product.id)}
                              className="cursor-pointer inline-flex items-center gap-1 text-xs text-ink-muted hover:text-[#8b2c24] settle"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-line bg-canvas px-5 py-5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Promo code (e.g. FRESH10)"
                      aria-label="Promo code"
                      className="h-9 flex-1 rounded-md border border-line bg-surface px-3 text-xs uppercase text-ink placeholder:normal-case placeholder:text-ink-subtle focus:border-forest focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      className="cursor-pointer h-9 whitespace-nowrap rounded-md border border-line-strong bg-surface px-3.5 text-xs font-medium text-ink hover:bg-surface-muted settle"
                    >
                      Apply
                    </button>
                  </div>
                  {promoError && <p className="mt-1.5 text-xs text-[#8b2c24]">{promoError}</p>}
                  {appliedPromo && (
                    <p className="mt-1.5 text-xs font-medium text-forest">
                      Code {appliedPromo} applied — 10% off items.
                    </p>
                  )}

                  <dl className="mt-4 space-y-1.5 text-sm">
                    <div className="flex justify-between text-ink-muted">
                      <dt>Subtotal</dt>
                      <dd className="tabular-nums text-ink">{formatMoney(subtotal)}</dd>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between text-forest">
                        <dt>Discount ({appliedPromo})</dt>
                        <dd className="tabular-nums">−{formatMoney(discount)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between text-ink-muted">
                      <dt>Local Delivery</dt>
                      <dd className="tabular-nums text-ink">
                        {deliveryFee === 0 ? 'Free' : formatMoney(deliveryFee)}
                      </dd>
                    </div>
                    <div className="flex justify-between border-t border-line pt-2.5 text-base font-semibold text-ink">
                      <dt>Total</dt>
                      <dd className="tabular-nums">{formatMoney(total)}</dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="cursor-pointer mt-4 h-11 w-full rounded-md bg-forest text-sm font-medium text-white hover:bg-forest-hover settle"
                  >
                    Proceed to Checkout
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {step === 'checkout' && (
          <form onSubmit={handleCheckoutSubmit} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
              <div>
                <label className="block text-xs font-medium text-ink" htmlFor="checkout-name">
                  Full Name *
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Jordan Lee"
                  className="mt-1 h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink" htmlFor="checkout-phone">
                  Phone Number *
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="555-0192"
                  className="mt-1 h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink" htmlFor="checkout-address">
                  Street Address *
                </label>
                <input
                  id="checkout-address"
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="245 Oak Avenue, Apt 2"
                  className="mt-1 h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink" htmlFor="checkout-city">
                    City *
                  </label>
                  <input
                    id="checkout-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Portland"
                    className="mt-1 h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink" htmlFor="checkout-postal">
                    Postal Code *
                  </label>
                  <input
                    id="checkout-postal"
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="97205"
                    className="mt-1 h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink" htmlFor="checkout-slot">
                  Delivery Window
                </label>
                <select
                  id="checkout-slot"
                  value={deliverySlot}
                  onChange={(e) => setDeliverySlot(e.target.value as DeliverySlot)}
                  className="mt-1 h-10 w-full cursor-pointer rounded-md border border-line bg-surface px-3 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                >
                  {DELIVERY_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <fieldset>
                <legend className="text-xs font-medium text-ink">Payment Method</legend>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(['Cash on Delivery', 'Card'] as PaymentMethod[]).map((method) => {
                    const active = paymentMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`cursor-pointer h-10 rounded-md border text-xs font-medium settle ${
                          active
                            ? 'border-forest bg-forest-soft text-forest'
                            : 'border-line bg-surface text-ink-muted hover:text-ink'
                        }`}
                      >
                        {method}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <label className="block text-xs font-medium text-ink" htmlFor="checkout-notes">
                  Delivery Notes (optional)
                </label>
                <textarea
                  id="checkout-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Gate code, drop-off preference..."
                  className="mt-1 w-full rounded-md border border-line bg-surface p-3 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
                />
              </div>

              {submitError && (
                <p className="rounded-md bg-[#fbf2f1] px-3 py-2 text-xs text-[#8b2c24]">
                  {submitError}
                </p>
              )}
            </div>

            <div className="border-t border-line bg-canvas px-5 py-4">
              <div className="flex items-center justify-between text-sm font-semibold text-ink">
                <span>Order Total ({lineItems.length} items)</span>
                <span className="tabular-nums">{formatMoney(total)}</span>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="cursor-pointer mt-3 h-11 w-full rounded-md bg-forest text-sm font-medium text-white hover:bg-forest-hover disabled:opacity-60 settle"
              >
                {submitting ? 'Placing Order...' : `Place Order · ${formatMoney(total)}`}
              </button>
            </div>
          </form>
        )}

        {step === 'confirmed' && confirmedOrder && (
          <div className="flex flex-1 flex-col justify-between overflow-y-auto px-5 py-6">
            <div>
              <div className="flex items-center gap-2 text-forest">
                <CheckCircle2 className="h-6 w-6" strokeWidth={1.75} />
                <span className="text-sm font-medium">Order received</span>
              </div>

              <h3 className="mt-3 font-display text-2xl font-medium text-ink">
                Order {confirmedOrder.id} Confirmed
              </h3>
              <p className="mt-2 text-sm text-ink-muted">
                Thank you, {confirmedOrder.customer.fullName}. Your groceries are scheduled for{' '}
                {confirmedOrder.deliverySlot}.
              </p>

              <div className="mt-6 border-t border-line pt-4 text-sm">
                <p className="text-xs font-medium text-ink-muted">Delivering to</p>
                <p className="mt-1 text-ink">
                  {confirmedOrder.customer.address}, {confirmedOrder.customer.city}{' '}
                  {confirmedOrder.customer.postalCode}
                </p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Payment: {confirmedOrder.paymentMethod}
                </p>
              </div>

              <div className="mt-5 border-t border-line pt-4">
                <p className="text-xs font-medium text-ink-muted">Receipt summary</p>
                <ul className="mt-2 space-y-2 text-sm">
                  {confirmedOrder.items.map((item) => (
                    <li key={item.productId} className="flex justify-between gap-2">
                      <span className="text-ink-muted">
                        {item.quantity} × {item.name}
                      </span>
                      <span className="tabular-nums text-ink">{formatMoney(item.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
                <dl className="mt-4 space-y-1 border-t border-line pt-3 text-sm">
                  {confirmedOrder.discount > 0 && (
                    <div className="flex justify-between text-forest">
                      <dt>Discount ({confirmedOrder.promoCode})</dt>
                      <dd className="tabular-nums">−{formatMoney(confirmedOrder.discount)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between text-ink-muted">
                    <dt>Delivery</dt>
                    <dd className="tabular-nums text-ink">
                      {confirmedOrder.deliveryFee === 0
                        ? 'Free'
                        : formatMoney(confirmedOrder.deliveryFee)}
                    </dd>
                  </div>
                  <div className="flex justify-between font-semibold text-ink">
                    <dt>Total Paid / Due</dt>
                    <dd className="tabular-nums">{formatMoney(confirmedOrder.total)}</dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="mt-8 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onGoToOrders();
                }}
                className="cursor-pointer h-11 w-full rounded-md bg-forest text-sm font-medium text-white hover:bg-forest-hover settle"
              >
                View Order History
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="cursor-pointer h-10 w-full rounded-md border border-line bg-surface text-sm font-medium text-ink hover:bg-surface-muted settle"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
