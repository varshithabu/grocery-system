import { useState } from 'react';
import { Coffee, Croissant, Egg, Leaf, Wheat } from 'lucide-react';
import type { GroceryCategory } from '../types.ts';

interface ProductVisualProps {
  src?: string;
  alt: string;
  category: GroceryCategory;
  className?: string;
  imgClassName?: string;
}

export function CategoryIcon({
  category,
  className = 'h-5 w-5 text-ink-subtle',
}: {
  category: GroceryCategory;
  className?: string;
}) {
  switch (category) {
    case 'Produce':
      return <Leaf className={className} strokeWidth={1.5} />;
    case 'Dairy & Eggs':
      return <Egg className={className} strokeWidth={1.5} />;
    case 'Bakery':
      return <Croissant className={className} strokeWidth={1.5} />;
    case 'Pantry':
      return <Wheat className={className} strokeWidth={1.5} />;
    case 'Beverages':
      return <Coffee className={className} strokeWidth={1.5} />;
  }
}

export function ProductVisual({
  src,
  alt,
  category,
  className = '',
  imgClassName = '',
}: ProductVisualProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-surface-muted text-ink-subtle ${className}`}
        role="img"
        aria-label={alt}
      >
        <CategoryIcon category={category} className="h-7 w-7 text-forest/65" />
        <span className="text-xs font-medium tracking-wide text-ink-muted">{category}</span>
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-surface-muted ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover settle ${imgClassName}`}
      />
    </div>
  );
}
