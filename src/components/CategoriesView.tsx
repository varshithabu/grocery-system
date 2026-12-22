import { ArrowRight } from 'lucide-react';
import { GROCERY_CATEGORIES, type GroceryCategory, type Product } from '../types.ts';
import { CATEGORY_DESCRIPTIONS, CATEGORY_IMAGES, formatMoney } from '../lib/format.ts';
import { ProductVisual } from './ProductVisual.tsx';

interface CategoriesViewProps {
  products: Product[];
  onPickCategory: (category: GroceryCategory) => void;
}

export function CategoriesView({ products, onPickCategory }: CategoriesViewProps) {
  return (
    <main className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      <div className="max-w-xl">
        <h1 className="font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl [text-wrap:balance]">
          Browse by Aisle
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
          Select any grocery department to jump directly into its fresh arrivals and everyday
          staples.
        </p>
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
        {GROCERY_CATEGORIES.map((category) => {
          const items = products.filter((p) => p.category === category);
          const minPrice =
            items.length > 0 ? Math.min(...items.map((item) => item.price)) : null;

          return (
            <button
              key={category}
              type="button"
              onClick={() => onPickCategory(category)}
              className="group cursor-pointer flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface text-left settle hover:-translate-y-0.5 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
            >
              <ProductVisual
                src={CATEGORY_IMAGES[category]}
                alt={`${category} aisle showcase`}
                category={category}
                className="aspect-[4/3] w-full"
                imgClassName="group-hover:scale-[1.03]"
              />
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                    <span className="tabular-nums">{items.length} items</span>
                    {minPrice !== null && (
                      <span className="tabular-nums">From {formatMoney(minPrice)}</span>
                    )}
                  </div>
                  <h2 className="mt-2 font-display text-xl font-medium text-ink group-hover:text-forest settle">
                    {category}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                    {CATEGORY_DESCRIPTIONS[category]}
                  </p>
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-forest">
                  <span>Shop {category}</span>
                  <ArrowRight className="h-4 w-4 settle group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </main>
  );
}
