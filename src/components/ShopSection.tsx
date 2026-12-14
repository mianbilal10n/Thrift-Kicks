import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Heart, Shuffle } from 'lucide-react';
import {
  Product,
  buildOrderMessage,
  buildWhatsAppUrl,
  formatPkr,
  getEffectivePrice,
  getProductAvailableSizes,
  hasActiveDiscount,
} from '../data/storeConfig';
import { recordWhatsAppClick } from '../lib/analytics';
import { SneakerVisual } from './BrandMarks';

interface ShopSectionProps {
  products: Product[];
  savedIds: number[];
  onToggleSave: (id: number) => void;
  onOpenDetail: (product: Product, source: 'shop') => void;
}

type SortMode = 'newest' | 'price-asc' | 'price-desc';

export const ShopSection: React.FC<ShopSectionProps> = ({
  products,
  savedIds,
  onToggleSave,
  onOpenDetail,
}) => {
  const reducedMotion = useReducedMotion();
  const [selectedBrand, setSelectedBrand] = useState<string>('All');
  const [selectedUkSize, setSelectedUkSize] = useState<string>('All');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [onlySaved, setOnlySaved] = useState(false);

  const brands = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.brand)));
    return ['All', ...unique];
  }, [products]);

  const ukSizes = useMemo(() => {
    const unique = Array.from(
      new Set(products.flatMap((p) => getProductAvailableSizes(p)))
    ).sort((a, b) => a - b);
    return unique;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      if (selectedBrand !== 'All' && p.brand !== selectedBrand) return false;
      if (
        selectedUkSize !== 'All' &&
        !getProductAvailableSizes(p).includes(Number(selectedUkSize))
      ) {
        return false;
      }
      if (onlySaved && !savedIds.includes(p.id)) return false;
      return true;
    });

    if (sortMode === 'price-asc') {
      return [...list].sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
    }
    if (sortMode === 'price-desc') {
      return [...list].sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
    }
    return list;
  }, [products, selectedBrand, selectedUkSize, sortMode, onlySaved, savedIds]);

  const handleSurpriseMe = () => {
    const pool = filteredProducts.length > 0 ? filteredProducts : products;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) onOpenDetail(pick, 'shop');
  };

  return (
    <section
      id="shop"
      className="scroll-mt-24 py-[72px] lg:py-36 w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-20"
    >
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 md:pb-8 border-b border-[var(--line)]">
        <div>
          <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-2">
            Current Stock
          </p>
          <h2 className="font-display text-5xl sm:text-6xl lg:text-7xl leading-[0.94] text-[var(--ink)]">
            THE DROP
          </h2>
        </div>

        <div className="flex items-center gap-4">
          <p className="text-sm text-[var(--muted)] tabular-nums">
            {filteredProducts.length === products.length
              ? `${products.length} pairs, one of each.`
              : `${filteredProducts.length} of ${products.length} pairs shown.`}
          </p>
          <button
            type="button"
            onClick={handleSurpriseMe}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ink)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--ink)] hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Surprise me</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="py-5 md:py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--line)]">
        <div
          role="group"
          aria-label="Filter by brand"
          className="flex flex-wrap items-center gap-2"
        >
          {brands.map((brand) => {
            const active = selectedBrand === brand;
            return (
              <button
                key={brand}
                type="button"
                onClick={() => setSelectedBrand(brand)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                    : 'bg-transparent text-[var(--ink)] border-[var(--line)] hover:border-[var(--ink)]'
                }`}
              >
                {brand}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {savedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setOnlySaved((prev) => !prev)}
              className={`px-3.5 py-2 rounded-full text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                onlySaved
                  ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                  : 'bg-[#FFFFFF] text-[var(--ink)] border-[var(--line)] hover:border-[var(--ink)]'
              }`}
            >
              <Heart
                className="w-3.5 h-3.5"
                fill={onlySaved ? 'currentColor' : 'none'}
              />
              <span>Saved ({savedIds.length})</span>
            </button>
          )}

          <label className="sr-only" htmlFor="uk-size-filter">
            Filter by UK size
          </label>
          <select
            id="uk-size-filter"
            value={selectedUkSize}
            onChange={(e) => setSelectedUkSize(e.target.value)}
            className="h-9 px-3.5 rounded-full bg-[#FFFFFF] border border-[var(--line)] text-xs font-medium text-[var(--ink)] focus:border-[var(--ink)] cursor-pointer tabular-nums"
          >
            <option value="All">All UK sizes</option>
            {ukSizes.map((size) => (
              <option key={size} value={String(size)}>
                UK {size}
              </option>
            ))}
          </select>

          <label className="sr-only" htmlFor="sort-order">
            Sort shoes
          </label>
          <select
            id="sort-order"
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="h-9 px-3.5 rounded-full bg-[#FFFFFF] border border-[var(--line)] text-xs font-medium text-[var(--ink)] focus:border-[var(--ink)] cursor-pointer"
          >
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="py-16 text-center border-b border-[var(--line)]">
          <p className="font-display text-3xl text-[var(--ink)]">
            NO MATCHING PAIRS
          </p>
          <p className="text-sm text-[var(--muted)] mt-2">
            Thrifted stock is one-of-one. Reset filters to see all {products.length} pairs.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedBrand('All');
              setSelectedUkSize('All');
              setOnlySaved(false);
              setSortMode('newest');
            }}
            className="mt-6 rounded-full bg-[var(--ink)] text-white px-6 py-2.5 text-xs font-medium cursor-pointer hover:scale-[1.02] transition-transform"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <motion.div
          layout
          className="pt-8 md:pt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 md:gap-6"
        >
          <AnimatePresence mode="popLayout">
            {filteredProducts.map((product) => {
              const saved = savedIds.includes(product.id);
              const quickOrderUrl = buildWhatsAppUrl(buildOrderMessage(product));

              return (
                <motion.article
                  key={product.id}
                  layout={!reducedMotion}
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  data-cursor="view"
                  className="group relative bg-[#FFFFFF] border border-[var(--line)] p-5 md:p-6 flex flex-col justify-between transition-transform duration-300 ease-out hover:-translate-y-1.5"
                >
                  {/* Dedicated Top Row (Tag & Heart NEVER overlap shoe image) */}
                  <div className="flex items-center justify-between gap-2 mb-3 min-h-[32px]">
                    {product.tag ? (
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] uppercase tracking-[0.11em] font-medium border shrink-0"
                        style={{
                          borderColor:
                            product.tag === 'Just in'
                              ? 'rgba(255, 90, 31, 0.35)'
                              : 'var(--line)',
                          color:
                            product.tag === 'Just in'
                              ? 'var(--accent)'
                              : 'var(--ink)',
                        }}
                      >
                        {product.tag}
                      </span>
                    ) : (
                      <span className="text-[10px] uppercase tracking-[0.11em] text-[var(--muted)]">
                        {product.condition}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSave(product.id);
                      }}
                      aria-label={
                        saved
                          ? `Remove ${product.name} from saved`
                          : `Save ${product.name}`
                      }
                      aria-pressed={saved}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer shrink-0"
                    >
                      <Heart
                        className="w-4 h-4 transition-transform duration-200 group-hover:scale-105"
                        fill={saved ? 'var(--accent)' : 'none'}
                        stroke={saved ? 'var(--accent)' : 'currentColor'}
                      />
                    </button>
                  </div>

                  {/* Clickable Visual & Metadata Area -> opens Detail View */}
                  <button
                    type="button"
                    onClick={() => onOpenDetail(product, 'shop')}
                    aria-label={`View details for ${product.brand} ${product.name}`}
                    className="w-full text-left flex-1 flex flex-col cursor-pointer"
                  >
                    {/* Consistent 4:3 Shoe Image Container */}
                    <div className="relative w-full aspect-[4/3] bg-[#FFFFFF] flex items-center justify-center mb-4 overflow-visible">
                      <motion.div
                        layoutId={`shop-shoe-${product.id}`}
                        className="w-full h-full flex items-center justify-center transition-transform duration-300 ease-out group-hover:-rotate-6 group-hover:scale-[1.06]"
                      >
                        <SneakerVisual product={product} />
                      </motion.div>
                      <div
                        aria-hidden="true"
                        className="shoe-shadow absolute left-[16%] right-[16%] bottom-[5%] h-[13%] rounded-full opacity-22 transition-all duration-300 group-hover:opacity-32 group-hover:scale-95"
                      />
                    </div>

                    {/* Product Meta */}
                    <div className="pt-3 border-t border-[var(--line)] mt-auto w-full">
                      <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                        {product.brand}
                      </p>
                      <h3 className="mt-1 text-sm font-semibold uppercase tracking-[0.02em] text-[var(--ink)] leading-snug line-clamp-2">
                        {product.name}
                      </h3>
                      <div className="mt-2 flex items-baseline justify-between gap-2 tabular-nums">
                        <span className="text-xs text-[var(--muted)]">
                          UK {getProductAvailableSizes(product).join(', ')}
                        </span>
                        <div className="flex items-baseline gap-1.5">
                          {hasActiveDiscount(product) && (
                            <span className="text-[11px] line-through text-[var(--muted)]">
                              {formatPkr(product.price)}
                            </span>
                          )}
                          <span className="text-sm font-semibold text-[var(--ink)]">
                            {formatPkr(getEffectivePrice(product))}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>

                  {/* Slide-up Quick Order Pill */}
                  <div className="mt-4 overflow-hidden">
                    <a
                      href={quickOrderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        e.stopPropagation();
                        recordWhatsAppClick(product.id);
                      }}
                      className="w-full rounded-full bg-[var(--ink)] text-white py-2.5 px-4 text-xs font-medium inline-flex items-center justify-center gap-2 transition-all duration-300 lg:translate-y-2 lg:opacity-0 group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 hover:bg-[#1E1E1E]"
                    >
                      <span>Quick order</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}
    </section>
  );
};
