import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, ChevronDown, Heart, Loader2, X } from 'lucide-react';
import {
  Product,
  buildOrderMessage,
  buildWhatsAppUrl,
  formatPkr,
  getSizeGridForProduct,
} from '../data/storeConfig';
import { MagneticPill, SneakerVisual } from './BrandMarks';

interface ProductDetailOverlayProps {
  products: Product[];
  product: Product | null;
  source: 'hero' | 'shop';
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  isSaved: (id: number) => boolean;
  onToggleSave: (id: number) => void;
}

export const ProductDetailOverlay: React.FC<ProductDetailOverlayProps> = ({
  products,
  product,
  source,
  onClose,
  onSelectProduct,
  isSaved,
  onToggleSave,
}) => {
  const reducedMotion = useReducedMotion();
  const [selectedUk, setSelectedUk] = useState<number | null>(null);
  const [orderStatus, setOrderStatus] = useState<'idle' | 'loading' | 'opening'>('idle');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);

  const currentIndex = useMemo(
    () => (product ? products.findIndex((p) => p.id === product.id) : -1),
    [products, product]
  );

  const sizeGrid = useMemo(
    () => (product ? getSizeGridForProduct(product) : []),
    [product]
  );

  useEffect(() => {
    setSelectedUk(null);
    setOrderStatus('idle');
    setDetailsOpen(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSlideDirection(1);
        const nextIdx = (currentIndex + 1) % products.length;
        onSelectProduct(products[nextIdx]);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlideDirection(-1);
        const prevIdx = (currentIndex - 1 + products.length) % products.length;
        onSelectProduct(products[prevIdx]);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [product, currentIndex, products, onClose, onSelectProduct]);

  const handleThumbPick = (target: Product, idx: number) => {
    if (!product || target.id === product.id) return;
    setSlideDirection(idx > currentIndex ? 1 : -1);
    onSelectProduct(target);
  };

  const handleOrderClick = () => {
    if (!product || selectedUk === null || orderStatus !== 'idle') return;
    setOrderStatus('loading');

    const url = buildWhatsAppUrl(buildOrderMessage(product));
    window.setTimeout(() => {
      setOrderStatus('opening');
      window.open(url, '_blank', 'noopener,noreferrer');
      window.setTimeout(() => {
        setOrderStatus('idle');
      }, 1100);
    }, 800);
  };

  const notifyHref = product
    ? buildWhatsAppUrl(
        `Hi Thrift Kicks! Please notify me if you get ${product.brand} ${product.name} (or similar pairs) in another UK size.`
      )
    : '#';

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${product.brand} ${product.name} details`}
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, filter: 'blur(8px)' }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, filter: 'blur(0px)' }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, filter: 'blur(8px)' }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 overflow-y-auto bg-[#FFFFFF]"
        >
          <div className="min-h-[100svh] w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-20 pt-5 pb-24 lg:py-10 flex flex-col justify-between">
            {/* Top bar: counter, save, Close X */}
            <div className="flex items-center justify-between gap-4 pb-3">
              <div className="flex items-center gap-4">
                <span className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted)] tabular-nums">
                  {String(currentIndex + 1).padStart(2, '0')} / {String(products.length).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleSave(product.id)}
                  aria-label={isSaved(product.id) ? 'Remove from saved' : 'Save pair'}
                  className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
                >
                  <Heart
                    className="w-3.5 h-3.5"
                    fill={isSaved(product.id) ? 'var(--accent)' : 'none'}
                    stroke={isSaved(product.id) ? 'var(--accent)' : 'currentColor'}
                  />
                  <span>{isSaved(product.id) ? 'Saved' : 'Save'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close product details"
                className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] font-medium text-[var(--ink)] hover:text-[var(--accent)] transition-colors py-2 px-3 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Close</span>
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Main Content: Top half (mobile) / Left half (desktop) large shoe + Right details */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-14 py-2 md:py-6">
              <div className="lg:col-span-6 xl:col-span-7 flex items-center justify-center relative min-h-[250px] sm:min-h-[320px] lg:min-h-[480px]">
                <AnimatePresence mode="wait" custom={slideDirection}>
                  <motion.div
                    key={product.id}
                    layoutId={
                      source === 'hero'
                        ? `shoe-visual-${product.id}`
                        : `shop-shoe-${product.id}`
                    }
                    custom={slideDirection}
                    initial={
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.94, x: slideDirection * 24, filter: 'blur(16px)' }
                    }
                    animate={
                      reducedMotion
                        ? { opacity: 1 }
                        : { opacity: 1, scale: 1, x: 0, filter: 'blur(0px)' }
                    }
                    exit={
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 1.04, x: slideDirection * -24, filter: 'blur(16px)' }
                    }
                    transition={{
                      duration: 0.34,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="relative w-full max-w-[560px] aspect-[4/3] flex items-center justify-center will-change-transform"
                  >
                    <SneakerVisual product={product} priority />
                    <div
                      aria-hidden="true"
                      className="shoe-shadow absolute left-[14%] right-[14%] bottom-[6%] h-[13%] rounded-full pointer-events-none opacity-25"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center max-w-lg w-full mx-auto lg:mx-0">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`info-${product.id}`}
                    initial={
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 6, filter: 'blur(6px)' }
                    }
                    animate={
                      reducedMotion
                        ? { opacity: 1 }
                        : { opacity: 1, y: 0, filter: 'blur(0px)' }
                    }
                    exit={
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: -6, filter: 'blur(6px)' }
                    }
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted)] mb-2">
                      THRIFT KICKS / {product.brand.toUpperCase()}
                    </p>

                    <h2
                      className="font-display text-[clamp(32px,4.5vw,56px)] leading-[0.95] text-[var(--ink)] max-w-[16ch]"
                      style={{ textWrap: 'balance' }}
                    >
                      {product.name}
                    </h2>

                    <div className="mt-3.5 flex flex-wrap items-baseline gap-4">
                      <span className="text-2xl font-semibold tabular-nums text-[var(--ink)]">
                        {formatPkr(product.price)}
                      </span>
                      {product.tag && (
                        <span
                          className="text-[11px] uppercase tracking-[0.12em] font-medium"
                          style={{ color: 'var(--accent)' }}
                        >
                          {product.tag}
                        </span>
                      )}
                    </div>

                    <p className="mt-2 text-sm text-[var(--muted)]">
                      Condition {product.condition}. Cleaned and sanitized.
                    </p>
                    <p className="mt-1 text-xs font-medium text-[var(--ink)] tabular-nums">
                      One pair only. Size UK {product.ukSize} / USA {product.usSize}.
                    </p>
                  </motion.div>
                </AnimatePresence>

                {/* Size Grid Header */}
                <div className="mt-6 mb-2.5 flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] font-medium">
                    SELECT SIZE (UK / USA)
                  </span>
                  <span className="text-[11px] text-[var(--muted)]">
                    {selectedUk !== null ? `UK ${selectedUk} selected` : '1 size in stock'}
                  </span>
                </div>

                {/* 4x2 Rounded-Square Size Grid */}
                <div className="grid grid-cols-4 gap-2">
                  {sizeGrid.map((slot) => {
                    const isSelected = selectedUk === slot.uk;
                    return (
                      <button
                        key={slot.uk}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => slot.available && setSelectedUk(slot.uk)}
                        aria-label={
                          slot.available
                            ? `Select size UK ${slot.uk} / USA ${slot.us}`
                            : `Size UK ${slot.uk} not available`
                        }
                        className={`relative h-14 rounded-lg border flex flex-col items-center justify-center transition-all duration-150 tabular-nums overflow-hidden ${
                          !slot.available
                            ? 'border-[var(--line)] bg-transparent text-[var(--muted)]/55 cursor-not-allowed'
                            : isSelected
                              ? 'border-[var(--ink)] bg-[var(--ink)] text-white cursor-pointer shadow-sm'
                              : 'border-[var(--ink)] bg-[#FFFFFF] text-[var(--ink)] hover:bg-[var(--ink)]/5 cursor-pointer'
                        }`}
                      >
                        <span className="text-sm font-semibold leading-none">
                          UK {slot.uk}
                        </span>
                        <span
                          className={`text-[10px] mt-1 leading-none ${
                            isSelected ? 'text-white/80' : 'text-[var(--muted)]'
                          }`}
                        >
                          USA {slot.us}
                        </span>

                        {!slot.available && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-0 pointer-events-none"
                            style={{
                              background:
                                'linear-gradient(to top right, transparent calc(50% - 0.6px), rgba(138, 138, 134, 0.45) 50%, transparent calc(50% + 0.6px))',
                            }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2.5 flex items-center justify-between text-xs">
                  <a
                    href={notifyHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--muted)] hover:text-[var(--ink)] underline underline-offset-4 transition-colors"
                  >
                    Notify me for other sizes
                  </a>
                </div>

                {/* Primary WhatsApp Order Pill */}
                <div className="mt-5">
                  {selectedUk === null ? (
                    <button
                      type="button"
                      disabled
                      className="w-full h-14 rounded-full bg-[#E3E2DD] text-[#7A7A75] text-sm font-medium tracking-wide cursor-not-allowed transition-colors"
                    >
                      Select a size
                    </button>
                  ) : (
                    <MagneticPill className="w-full">
                      <button
                        type="button"
                        onClick={handleOrderClick}
                        className="w-full h-14 rounded-full bg-[var(--ink)] text-white text-sm font-medium tracking-wide hover:scale-[1.02] transition-all duration-200 flex items-center justify-center gap-2.5 cursor-pointer"
                      >
                        {orderStatus === 'loading' && (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                            <span>Preparing WhatsApp order...</span>
                          </>
                        )}
                        {orderStatus === 'opening' && (
                          <span>Opening WhatsApp...</span>
                        )}
                        {orderStatus === 'idle' && (
                          <>
                            <span>Order on WhatsApp</span>
                            <ArrowRight className="w-4 h-4" aria-hidden="true" />
                          </>
                        )}
                      </button>
                    </MagneticPill>
                  )}
                </div>

                {/* Expandable Full Details Accordion */}
                <div className="mt-5 border-t border-[var(--line)] pt-4">
                  <button
                    type="button"
                    onClick={() => setDetailsOpen((prev) => !prev)}
                    aria-expanded={detailsOpen}
                    className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                  >
                    <span>View full details</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        detailsOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {detailsOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <dl className="pt-4 space-y-2.5 text-xs text-[var(--muted)]">
                          <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-2">
                            <dt className="uppercase tracking-[0.1em]">Brand</dt>
                            <dd className="text-[var(--ink)] font-medium">{product.brand}</dd>
                          </div>
                          <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-2">
                            <dt className="uppercase tracking-[0.1em]">Size</dt>
                            <dd className="text-[var(--ink)] font-medium tabular-nums">
                              UK {product.ukSize} / USA {product.usSize}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-2">
                            <dt className="uppercase tracking-[0.1em]">Condition notes</dt>
                            <dd className="text-[var(--ink)] text-right max-w-[260px]">
                              {product.condition} — {product.notes}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-2">
                            <dt className="uppercase tracking-[0.1em]">Authenticity</dt>
                            <dd className="text-[var(--ink)] font-medium">
                              Genuine branded pair
                            </dd>
                          </div>
                          <div className="flex justify-between gap-4">
                            <dt className="uppercase tracking-[0.1em]">Delivery</dt>
                            <dd className="text-[var(--ink)] text-right">
                              Nationwide shipping across Pakistan (2–4 working days)
                            </dd>
                          </div>
                        </dl>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Bottom: Horizontal scrolling 13-thumbnail switcher + Prev/Next arrows */}
            <div className="pt-5 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 w-full sm:w-auto">
                {products.map((item, idx) => {
                  const isActive = item.id === product.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleThumbPick(item, idx)}
                      aria-label={`View ${item.brand} ${item.name}`}
                      className={`w-14 h-14 shrink-0 rounded-md bg-[#FFFFFF] p-0.5 border transition-all cursor-pointer flex items-center justify-center ${
                        isActive
                          ? 'border-[var(--ink)] ring-1 ring-[var(--ink)]'
                          : 'border-[var(--line)] opacity-70 hover:opacity-100'
                      }`}
                    >
                      <SneakerVisual product={item} />
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => {
                    setSlideDirection(-1);
                    const prevIdx = (currentIndex - 1 + products.length) % products.length;
                    onSelectProduct(products[prevIdx]);
                  }}
                  aria-label="Previous shoe"
                  className="w-9 h-9 rounded-full border border-[var(--line)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] tabular-nums min-w-[54px] text-center">
                  {String(currentIndex + 1).padStart(2, '0')} / {String(products.length).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSlideDirection(1);
                    const nextIdx = (currentIndex + 1) % products.length;
                    onSelectProduct(products[nextIdx]);
                  }}
                  aria-label="Next shoe"
                  className="w-9 h-9 rounded-full border border-[var(--line)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
