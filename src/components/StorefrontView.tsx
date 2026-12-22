import { ArrowRight, Minus, Plus, Search, X } from 'lucide-react';
import { GROCERY_CATEGORIES, type GroceryCategory, type Product } from '../types.ts';
import { formatMoney, getStockLabel, HERO_IMAGE_URL } from '../lib/format.ts';
import { CategoryIcon, ProductVisual } from './ProductVisual.tsx';

export type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'name_asc';

interface StorefrontViewProps {
  products: Product[];
  isLoading: boolean;
  error: string | null;
  selectedCategory: 'All' | GroceryCategory;
  onSelectCategory: (category: 'All' | GroceryCategory) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  cartQuantities: Record<string, number>;
  onSetQuantity: (product: Product, qty: number) => void;
  onInspectProduct: (product: Product) => void;
  onViewOrders: () => void;
}

export function StorefrontView({
  products,
  isLoading,
  error,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  cartQuantities,
  onSetQuantity,
  onInspectProduct,
  onViewOrders,
}: StorefrontViewProps) {
  const featuredProducts = products.filter((p) => p.featured && p.imageUrl).slice(0, 5);
  const topFeatured = featuredProducts.slice(0, 3);
  const bottomFeatured = featuredProducts.slice(3, 5);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredCatalog = [...products]
    .filter((p) => selectedCategory === 'All' || p.category === selectedCategory)
    .filter((p) => {
      if (!normalizedQuery) return true;
      return (
        p.name.toLowerCase().includes(normalizedQuery) ||
        p.category.toLowerCase().includes(normalizedQuery) ||
        p.origin.toLowerCase().includes(normalizedQuery) ||
        p.description.toLowerCase().includes(normalizedQuery)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'name_asc') return a.name.localeCompare(b.name);
      return Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name);
    });

  const scrollToShelf = () => {
    const el = document.getElementById('grocery-shelf');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      {/* Section 1: Storefront Hero */}
      <section className="grid items-stretch gap-8 pb-14 lg:grid-cols-12 lg:gap-12 lg:pb-20">
        <div className="flex flex-col justify-center lg:col-span-5">
          <p className="text-xs font-medium tracking-wide text-ink-muted">
            Same-day neighborhood delivery · Free over $40
          </p>
          <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-medium leading-[1.08] tracking-tight text-ink [text-wrap:balance]">
            Fresh groceries gathered from nearby farms.
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-ink-muted">
            Order seasonal produce, morning-baked sourdough, pasture-raised eggs, and daily
            pantry staples for doorstep delivery in two-hour windows.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={scrollToShelf}
              className="cursor-pointer inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-forest px-5 py-2.5 text-sm font-medium text-white hover:bg-forest-hover settle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2"
            >
              <span>Shop Catalog</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={onViewOrders}
              className="cursor-pointer whitespace-nowrap border-b border-line-strong pb-0.5 text-sm font-medium text-ink hover:border-forest hover:text-forest settle"
            >
              View Order History
            </button>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-lg bg-surface-muted lg:h-full">
            <img
              src={HERO_IMAGE_URL}
              alt="Wooden market crate filled with heirloom tomatoes, lacinato kale, apples, sourdough bread, and farm eggs"
              referrerPolicy="no-referrer"
              className="aspect-[16/10] h-full w-full object-cover lg:aspect-auto"
            />
          </div>
        </div>
      </section>

      {/* Section 2: Featured Fresh Picks (5 unique studio photos, zero duplication) */}
      {featuredProducts.length > 0 && (
        <section className="border-t border-line py-14 lg:py-16">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
                Featured Fresh Picks
              </h2>
              <p className="mt-1.5 text-sm text-ink-muted">
                Five daily favorites delivered straight from our partner orchards, bakehouse, and
                dairy.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('All');
                scrollToShelf();
              }}
              className="cursor-pointer self-start whitespace-nowrap border-b border-line-strong pb-0.5 text-sm font-medium text-ink hover:border-forest hover:text-forest sm:self-auto settle"
            >
              Browse all {products.length} items
            </button>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {topFeatured.map((product) => (
              <FeaturedProductCard
                key={product.id}
                product={product}
                qtyInBag={cartQuantities[product.id] ?? 0}
                onSetQuantity={onSetQuantity}
                onInspect={onInspectProduct}
              />
            ))}
          </div>

          {bottomFeatured.length > 0 && (
            <div className="mt-8 grid gap-6 md:grid-cols-2 lg:gap-8">
              {bottomFeatured.map((product) => {
                const qty = cartQuantities[product.id] ?? 0;
                const stockInfo = getStockLabel(product.stock);
                return (
                  <article
                    key={product.id}
                    className="group grid overflow-hidden rounded-lg border border-line bg-surface settle hover:-translate-y-0.5 hover:shadow-sm sm:grid-cols-5"
                  >
                    <button
                      type="button"
                      onClick={() => onInspectProduct(product)}
                      className="cursor-pointer block overflow-hidden text-left sm:col-span-2"
                    >
                      <ProductVisual
                        src={product.imageUrl}
                        alt={product.name}
                        category={product.category}
                        className="aspect-[4/3] h-full w-full sm:aspect-auto"
                        imgClassName="group-hover:scale-[1.03]"
                      />
                    </button>

                    <div className="flex flex-col justify-between p-5 sm:col-span-3">
                      <div>
                        <p className="text-xs text-ink-muted">
                          {product.category} · {product.unit}
                        </p>
                        <button
                          type="button"
                          onClick={() => onInspectProduct(product)}
                          className="cursor-pointer mt-1.5 block text-left font-display text-lg font-medium leading-snug text-ink hover:text-forest settle"
                        >
                          {product.name}
                        </button>
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                          {product.description}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between gap-4 border-t border-line pt-4">
                        <div>
                          <p className="tabular-nums text-base font-semibold text-ink">
                            {formatMoney(product.price)}
                          </p>
                          <p className={`text-xs ${stockInfo.tone}`}>{stockInfo.text}</p>
                        </div>
                        <QuantityAction
                          product={product}
                          qty={qty}
                          onSetQuantity={onSetQuantity}
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Section 3: Full Grocery Shelf */}
      <section id="grocery-shelf" className="scroll-mt-20 border-t border-line py-14 lg:py-16">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-medium tracking-tight text-ink sm:text-3xl">
              Full Grocery Shelf
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted">
              Search or filter by aisle to build your weekly basket. Use code{' '}
              <span className="font-mono font-medium text-ink">FRESH10</span> at checkout for 10%
              off.
            </p>
          </div>
          <p className="tabular-nums text-xs text-ink-muted">
            Showing {filteredCatalog.length} of {products.length} items
          </p>
        </div>

        {/* Inline search, category filter, and sort toolbar */}
        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            className="flex flex-wrap items-center gap-1 rounded-lg bg-surface-muted p-1"
            role="tablist"
            aria-label="Filter groceries by category"
          >
            {(['All', ...GROCERY_CATEGORIES] as const).map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectCategory(cat)}
                  className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium settle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest ${
                    active
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:w-64 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search produce, bread, eggs..."
                aria-label="Search groceries"
                className="h-10 w-full rounded-md border border-line bg-surface pl-9 pr-8 text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="cursor-pointer absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-subtle hover:text-ink"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              aria-label="Sort groceries"
              className="h-10 cursor-pointer rounded-md border border-line bg-surface px-3 text-sm text-ink focus:border-forest focus:outline-none focus:ring-1 focus:ring-forest"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>
        </div>

        {/* Loading, Error, Empty, or Catalog Rows */}
        <div className="mt-6 border-t border-line">
          {isLoading ? (
            <div className="space-y-4 py-8">
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="h-14 animate-pulse rounded-md bg-surface-muted" />
              ))}
            </div>
          ) : error ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-[#8b2c24]">{error}</p>
            </div>
          ) : filteredCatalog.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-display text-lg text-ink">No matching items found</p>
              <p className="mt-1 text-sm text-ink-muted">
                Try clearing your search or selecting another aisle.
              </p>
              <button
                type="button"
                onClick={() => {
                  onSelectCategory('All');
                  onSearchChange('');
                }}
                className="cursor-pointer mt-4 rounded-md border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted settle"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {filteredCatalog.map((product) => {
                const qty = cartQuantities[product.id] ?? 0;
                const stockInfo = getStockLabel(product.stock);
                return (
                  <li
                    key={product.id}
                    className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <button
                      type="button"
                      onClick={() => onInspectProduct(product)}
                      className="cursor-pointer flex flex-1 items-center gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-surface-muted text-forest/75">
                        <CategoryIcon category={product.category} className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink hover:text-forest settle">
                          {product.name}
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-ink-muted">
                          <span>{product.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{product.unit}</span>
                          <span aria-hidden="true">·</span>
                          <span className={stockInfo.tone}>{stockInfo.text}</span>
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center justify-between gap-6 pl-15 sm:justify-end sm:pl-0">
                      <span className="tabular-nums text-sm font-semibold text-ink">
                        {formatMoney(product.price)}
                      </span>
                      <QuantityAction
                        product={product}
                        qty={qty}
                        onSetQuantity={onSetQuantity}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Section 4: Market Terms Strip */}
      <section className="grid gap-8 border-t border-line pt-12 sm:grid-cols-3">
        <div>
          <h3 className="font-display text-base font-medium text-ink">Two-Hour Delivery</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
            Choose a morning, afternoon, or evening slot packed cool right before dispatch.
          </p>
        </div>
        <div>
          <h3 className="font-display text-base font-medium text-ink">Free Over $40</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
            Orders reaching $40 qualify for complimentary local delivery ($4.99 flat fee below).
          </p>
        </div>
        <div>
          <h3 className="font-display text-base font-medium text-ink">Flexible Checkout</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
            Pay securely on delivery with Cash on Delivery or select Card checkout at confirmation.
          </p>
        </div>
      </section>
    </main>
  );
}

function FeaturedProductCard({
  product,
  qtyInBag,
  onSetQuantity,
  onInspect,
}: {
  product: Product;
  qtyInBag: number;
  onSetQuantity: (product: Product, qty: number) => void;
  onInspect: (product: Product) => void;
}) {
  const stockInfo = getStockLabel(product.stock);
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface settle hover:-translate-y-0.5 hover:shadow-sm">
      <button
        type="button"
        onClick={() => onInspect(product)}
        className="cursor-pointer block w-full overflow-hidden text-left"
      >
        <ProductVisual
          src={product.imageUrl}
          alt={product.name}
          category={product.category}
          className="aspect-[4/3] w-full"
          imgClassName="group-hover:scale-[1.03]"
        />
      </button>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <p className="text-xs text-ink-muted">
            {product.category} · {product.unit}
          </p>
          <button
            type="button"
            onClick={() => onInspect(product)}
            className="cursor-pointer mt-1.5 block text-left font-display text-lg font-medium leading-snug text-ink hover:text-forest settle"
          >
            {product.name}
          </button>
          <p className={`mt-1 text-xs ${stockInfo.tone}`}>{stockInfo.text}</p>
        </div>

        <div className="mt-5 flex items-center justify-between gap-4 border-t border-line pt-4">
          <span className="tabular-nums text-base font-semibold text-ink">
            {formatMoney(product.price)}
          </span>
          <QuantityAction product={product} qty={qtyInBag} onSetQuantity={onSetQuantity} />
        </div>
      </div>
    </article>
  );
}

export function QuantityAction({
  product,
  qty,
  onSetQuantity,
}: {
  product: Product;
  qty: number;
  onSetQuantity: (product: Product, qty: number) => void;
}) {
  if (product.stock <= 0) {
    return (
      <span className="whitespace-nowrap px-2 py-1.5 text-xs font-medium text-[#8b2c24]">
        Out of stock
      </span>
    );
  }

  if (qty <= 0) {
    return (
      <button
        type="button"
        onClick={() => onSetQuantity(product, 1)}
        className="cursor-pointer inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md border border-line-strong bg-surface px-3.5 text-xs font-medium text-ink hover:border-forest hover:bg-forest hover:text-white settle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
      >
        <Plus className="h-3.5 w-3.5" strokeWidth={2} />
        <span>Add</span>
      </button>
    );
  }

  return (
    <div className="inline-flex h-9 items-center rounded-md border border-forest bg-forest-soft">
      <button
        type="button"
        onClick={() => onSetQuantity(product, qty - 1)}
        className="cursor-pointer inline-flex h-full w-8 items-center justify-center text-forest hover:bg-forest/10 settle"
        aria-label={`Remove one ${product.name}`}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className="w-7 text-center tabular-nums text-xs font-semibold text-forest">{qty}</span>
      <button
        type="button"
        onClick={() => onSetQuantity(product, Math.min(product.stock, qty + 1))}
        disabled={qty >= product.stock}
        className="cursor-pointer inline-flex h-full w-8 items-center justify-center text-forest hover:bg-forest/10 disabled:cursor-not-allowed disabled:opacity-40 settle"
        aria-label={`Add one more ${product.name}`}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
