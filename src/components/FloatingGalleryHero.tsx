import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import {
  Product,
  buildOrderMessage,
  buildWhatsAppUrl,
  formatPkr,
  getEffectivePrice,
  getSizeGridForProduct,
  hasActiveDiscount,
} from '../data/storeConfig';
import { recordWhatsAppClick } from '../lib/analytics';
import { SneakerVisual } from './BrandMarks';
import { processTransparentShoe } from '../utils/transparentShoeCache';

interface FloatingGalleryHeroProps {
  products: Product[];
  activeIndex: number;
  onChangeIndex: (nextIndex: number) => void;
  onOpenDetail: (product: Product, source: 'hero') => void;
  selectedDetailId: number | null;
  introComplete: boolean;
}

interface SlotPose {
  left: number; // % of stage width (center-anchored)
  top: number; // % of stage height (center-anchored)
  scale: number;
  opacity: number;
  blur: number;
  rotate: number;
}

/**
 * Sweeping spatial arc matching the lookbook reference:
 * bottom-left (-1) -> dominant center hero (0) -> upper-right (+1) -> far-right (+2)
 */
const DESKTOP_POSES: Record<number, SlotPose> = {
  [-2]: { left: 12, top: 88, scale: 0.28, opacity: 0, blur: 6, rotate: -6 },
  [-1]: { left: 25, top: 75, scale: 0.48, opacity: 0.92, blur: 0, rotate: -3 },
  [0]: { left: 47, top: 47, scale: 1.0, opacity: 1.0, blur: 0, rotate: -2 },
  [1]: { left: 70, top: 26, scale: 0.65, opacity: 0.96, blur: 0.2, rotate: -1 },
  [2]: { left: 89, top: 24, scale: 0.39, opacity: 0.86, blur: 0.8, rotate: 0 },
  [3]: { left: 102, top: 22, scale: 0.24, opacity: 0, blur: 5, rotate: 1 },
  [4]: { left: 110, top: 21, scale: 0.2, opacity: 0, blur: 6, rotate: 1 },
  [5]: { left: 114, top: 20, scale: 0.18, opacity: 0, blur: 6, rotate: 1 },
  [6]: { left: 118, top: 20, scale: 0.16, opacity: 0, blur: 6, rotate: 1 },
};

const MOBILE_POSES: Record<number, SlotPose> = {
  [-2]: { left: 8, top: 92, scale: 0.24, opacity: 0, blur: 6, rotate: -5 },
  [-1]: { left: 21, top: 80, scale: 0.44, opacity: 0.88, blur: 0, rotate: -3 },
  [0]: { left: 48, top: 53, scale: 0.96, opacity: 1.0, blur: 0, rotate: -2 },
  [1]: { left: 77, top: 27, scale: 0.56, opacity: 0.92, blur: 0.2, rotate: 0 },
  [2]: { left: 94, top: 22, scale: 0.34, opacity: 0.74, blur: 0.9, rotate: 1 },
  [3]: { left: 110, top: 20, scale: 0.22, opacity: 0, blur: 5, rotate: 2 },
  [4]: { left: 116, top: 20, scale: 0.18, opacity: 0, blur: 6, rotate: 2 },
  [5]: { left: 120, top: 20, scale: 0.16, opacity: 0, blur: 6, rotate: 2 },
  [6]: { left: 124, top: 20, scale: 0.16, opacity: 0, blur: 6, rotate: 2 },
};

const RULER_TICKS = 29;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function getPoseForOffset(offsetFloat: number, isMobile: boolean): SlotPose {
  const table = isMobile ? MOBILE_POSES : DESKTOP_POSES;
  const clamped = Math.max(-2, Math.min(6, offsetFloat));
  const lo = Math.floor(clamped);
  const hi = Math.ceil(clamped);
  const frac = clamped - lo;
  const p0 = table[lo] ?? table[6];
  const p1 = table[hi] ?? table[6];
  return {
    left: lerp(p0.left, p1.left, frac),
    top: lerp(p0.top, p1.top, frac),
    scale: lerp(p0.scale, p1.scale, frac),
    opacity: lerp(p0.opacity, p1.opacity, frac),
    blur: lerp(p0.blur, p1.blur, frac),
    rotate: lerp(p0.rotate, p1.rotate, frac),
  };
}

export const FloatingGalleryHero: React.FC<FloatingGalleryHeroProps> = ({
  products,
  activeIndex,
  onChangeIndex,
  onOpenDetail,
  selectedDetailId,
  introComplete,
}) => {
  const total = products.length;
  const activeProduct = products[activeIndex];
  const prevProduct = products[(activeIndex - 1 + total) % total];
  const reducedMotion = useReducedMotion();

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const scrubberRef = useRef<HTMLDivElement>(null);
  const parallaxLayerRef = useRef<HTMLDivElement>(null);

  const [isHoveredStage, setIsHoveredStage] = useState(false);
  const [hoveredBgId, setHoveredBgId] = useState<number | null>(null);
  const [isDraggingStage, setIsDraggingStage] = useState(false);
  const [dragFraction, setDragFraction] = useState(0); // continuous drag progress (-1..+1)
  const [isDraggingScrubber, setIsDraggingScrubber] = useState(false);
  const [isIdle, setIsIdle] = useState(false);
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440
  );

  const wheelAccumRef = useRef(0);
  const lastStepTimeRef = useRef(0);
  const dragStartXRef = useRef(0);
  const dragDeltaXRef = useRef(0);
  const didDragRef = useRef(false);
  const idleTimerRef = useRef<number | null>(null);
  const pendingOpenTimerRef = useRef<number | null>(null);
  const targetParallaxRef = useRef({ x: 0, y: 0 });
  const currentParallaxRef = useRef({ x: 0, y: 0 });

  const isMobile = viewportWidth < 768;

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Preload & process transparent cutouts for all 13 shoes
  useEffect(() => {
    products.forEach((p) => {
      if (p.fallbackImage) {
        processTransparentShoe(p.fallbackImage);
      }
    });
  }, [products]);

  const bumpActivity = useCallback(() => {
    setIsIdle(false);
    if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => {
      setIsIdle(true);
    }, 4200);
  }, []);

  useEffect(() => {
    bumpActivity();
    return () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      if (pendingOpenTimerRef.current) window.clearTimeout(pendingOpenTimerRef.current);
    };
  }, [bumpActivity]);

  const stepIndex = useCallback(
    (delta: number) => {
      bumpActivity();
      const next = (activeIndex + delta + total) % total;
      onChangeIndex(next);
    },
    [activeIndex, total, onChangeIndex, bumpActivity]
  );

  // Subtle rAF mouse parallax (desktop only)
  useEffect(() => {
    if (reducedMotion || isMobile) return;
    let rafId = 0;

    const tick = () => {
      const curr = currentParallaxRef.current;
      const target = targetParallaxRef.current;
      curr.x += (target.x - curr.x) * 0.08;
      curr.y += (target.y - curr.y) * 0.08;

      if (parallaxLayerRef.current) {
        const tx = curr.x * 7;
        const ty = curr.y * 4;
        const rx = -curr.y * 1.1;
        const ry = curr.x * 1.4;
        parallaxLayerRef.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [reducedMotion, isMobile]);

  // Wheel control while hovered inside the lookbook stage; releases cleanly at ends
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (!isHoveredStage || selectedDetailId !== null || !sectionRef.current) return;

      const isHorizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const delta = isHorizontal ? e.deltaX : e.deltaY;
      if (Math.abs(delta) < 2) return;

      if (!isHorizontal) {
        if (delta > 0 && activeIndex === total - 1) return;
        if (delta < 0 && activeIndex === 0) return;
      }

      e.preventDefault();
      wheelAccumRef.current += delta;

      const now = performance.now();
      if (Math.abs(wheelAccumRef.current) >= 34 && now - lastStepTimeRef.current > 165) {
        const dir = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        lastStepTimeRef.current = now;
        stepIndex(dir);
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => window.removeEventListener('wheel', handleWheel);
  }, [isHoveredStage, selectedDetailId, activeIndex, total, stepIndex]);

  // Keyboard arrow navigation when gallery section is visible
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedDetailId !== null || !sectionRef.current) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      const rect = sectionRef.current.getBoundingClientRect();
      const inView = rect.top < window.innerHeight * 0.75 && rect.bottom > 140;
      if (!inView) return;

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        stepIndex(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        stepIndex(-1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedDetailId, stepIndex]);

  // Continuous pointer drag across stage
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    bumpActivity();
    setIsDraggingStage(true);
    dragStartXRef.current = e.clientX;
    dragDeltaXRef.current = 0;
    didDragRef.current = false;
    setDragFraction(0);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stageRef.current && !isMobile) {
      const rect = stageRef.current.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetParallaxRef.current = {
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
      };
    }

    if (!isDraggingStage) return;
    const dx = e.clientX - dragStartXRef.current;
    dragDeltaXRef.current = dx;

    if (Math.abs(dx) > 6) {
      didDragRef.current = true;
    }

    const stepPx = isMobile ? 84 : 110;
    const rawFrac = dx / stepPx;
    if (Math.abs(rawFrac) >= 1) {
      const steps = rawFrac > 0 ? -Math.floor(rawFrac) : Math.ceil(-rawFrac);
      dragStartXRef.current += (rawFrac > 0 ? 1 : -1) * stepPx;
      dragDeltaXRef.current = e.clientX - dragStartXRef.current;
      stepIndex(steps);
      setDragFraction(dragDeltaXRef.current / stepPx);
    } else {
      setDragFraction(rawFrac);
    }
  };

  const handleStagePointerEnd = () => {
    if (!isDraggingStage) return;
    setIsDraggingStage(false);
    const stepPx = isMobile ? 84 : 110;
    const dx = dragDeltaXRef.current;
    if (Math.abs(dx) > stepPx * 0.24) {
      stepIndex(dx < 0 ? 1 : -1);
    }
    setDragFraction(0);
    dragDeltaXRef.current = 0;
  };

  // Capsule ruler scrubber drag & click
  const updateIndexFromScrubberClientX = useCallback(
    (clientX: number) => {
      if (!scrubberRef.current) return;
      const rect = scrubberRef.current.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const idx = Math.round(ratio * (total - 1));
      if (idx !== activeIndex) {
        bumpActivity();
        onChangeIndex(idx);
      }
    },
    [total, activeIndex, onChangeIndex, bumpActivity]
  );

  useEffect(() => {
    if (!isDraggingScrubber) return;
    const onMove = (e: PointerEvent) => updateIndexFromScrubberClientX(e.clientX);
    const onUp = () => setIsDraggingScrubber(false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [isDraggingScrubber, updateIndexFromScrubberClientX]);

  const handleShoeClick = (product: Product, index: number) => {
    if (didDragRef.current) return;
    bumpActivity();
    if (index === activeIndex) {
      onOpenDetail(product, 'hero');
    } else {
      onChangeIndex(index);
      if (pendingOpenTimerRef.current) window.clearTimeout(pendingOpenTimerRef.current);
      pendingOpenTimerRef.current = window.setTimeout(() => {
        onOpenDetail(product, 'hero');
      }, 340);
    }
  };

  const sizePreviewGrid = useMemo(() => getSizeGridForProduct(activeProduct), [activeProduct]);
  const counterLabel = `${String(activeIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  const continuousIndex = Math.max(0, Math.min(total - 1, activeIndex - dragFraction));
  const scrubberProgress = total > 1 ? (continuousIndex / (total - 1)) * 100 : 0;

  const getSignedOffset = (index: number): number => {
    let offset = (index - activeIndex) % total;
    if (offset < 0) offset += total;
    if (offset > Math.floor(total / 2)) offset -= total;
    return offset;
  };

  const quickWhatsAppUrl = buildWhatsAppUrl(buildOrderMessage(activeProduct));

  return (
    <section
      ref={sectionRef}
      id="gallery"
      aria-label="Interactive Sneaker Lookbook"
      className="relative min-h-[100svh] w-full border-b border-[var(--line)] pt-8 md:pt-12 pb-24 flex flex-col justify-between overflow-x-clip scroll-mt-16"
      style={{ backgroundColor: 'var(--bg)' }}
    >
      {/* Full-Width Lookbook Stage Container */}
      <div className="w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-20 flex-1 flex flex-col relative">
        {/* Clean Left-Anchored Title Block (Overlays upper-left on desktop, cleanly above stage on mobile) */}
        <div className="relative md:absolute md:top-6 lg:top-8 md:left-12 lg:left-20 z-30 flex flex-col items-start max-w-[300px] lg:max-w-[330px] mb-4 md:mb-0 pointer-events-auto">
          <div
            className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted)] tabular-nums mb-1.5 flex items-center gap-2"
            aria-live="polite"
          >
            <span className="text-[var(--ink)] font-semibold">{counterLabel}</span>
            <span aria-hidden="true">/</span>
            <span>{activeProduct.brand}</span>
          </div>

          <AnimatePresence mode="wait">
            <motion.h2
              key={activeProduct.id}
              initial={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 8, filter: 'blur(8px)' }
              }
              animate={
                reducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, y: 0, filter: 'blur(0px)' }
              }
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -6, filter: 'blur(8px)' }
              }
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="font-display text-[clamp(34px,4.3vw,66px)] leading-[0.94] text-[var(--ink)] uppercase"
              style={{ textWrap: 'balance' }}
            >
              {activeProduct.name}
            </motion.h2>
          </AnimatePresence>

          <AnimatePresence mode="wait">
            <motion.div
              key={`meta-${activeProduct.id}`}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, filter: 'blur(4px)' }}
              animate={{ opacity: 1, filter: 'blur(0px)' }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, filter: 'blur(4px)' }}
              transition={{ duration: 0.22 }}
              className="mt-2 flex flex-col items-start gap-1.5"
            >
              <div className="flex items-baseline gap-2.5">
                <span className="text-base md:text-lg font-medium tabular-nums text-[var(--ink)]">
                  {formatPkr(getEffectivePrice(activeProduct))}
                </span>
                {hasActiveDiscount(activeProduct) && (
                  <span className="text-xs line-through tabular-nums text-[var(--muted)]">
                    {formatPkr(activeProduct.price)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-4 pt-0.5">
                <button
                  type="button"
                  onClick={() => onOpenDetail(activeProduct, 'hero')}
                  className="group inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink)] hover:text-[var(--accent)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span className="border-b border-transparent group-hover:border-[var(--accent)] transition-colors">
                    View details
                  </span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </button>

                <a
                  href={quickWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => recordWhatsAppClick(activeProduct.id)}
                  className="text-[11px] uppercase tracking-[0.1em] text-[var(--muted)] hover:text-[var(--ink)] transition-colors whitespace-nowrap"
                >
                  Order via WhatsApp
                </a>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Full-Width Sweeping Arc Floating Gallery Stage */}
        <div
          ref={stageRef}
          data-cursor="drag"
          onPointerEnter={() => setIsHoveredStage(true)}
          onPointerLeave={() => {
            setIsHoveredStage(false);
            setIsDraggingStage(false);
            setDragFraction(0);
            targetParallaxRef.current = { x: 0, y: 0 };
          }}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerEnd}
          onPointerCancel={handleStagePointerEnd}
          className={`relative w-full h-[270px] sm:h-[340px] md:h-[460px] lg:h-[520px] xl:h-[calc(100svh-220px)] xl:min-h-[460px] max-h-[640px] select-none touch-pan-y overflow-visible ${
            isDraggingStage ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{ perspective: '1200px' }}
        >
          <div
            ref={parallaxLayerRef}
            className="absolute inset-0 will-change-transform overflow-visible"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {products.map((product, index) => {
              const baseOffset = getSignedOffset(index);
              const liveOffset = baseOffset + dragFraction;
              const pose = getPoseForOffset(liveOffset, isMobile);
              const isFront = baseOffset === 0;
              const isVisibleSlot = liveOffset >= -1.45 && liveOffset <= 2.65;
              const isHiddenForMorph = selectedDetailId === product.id;
              const isBgHovered = hoveredBgId === product.id && !isFront;

              const shadowOpacity = Math.max(0.06, 0.24 - Math.abs(liveOffset) * 0.05);
              const zIndex = Math.round(28 - Math.abs(liveOffset) * 4 + (isFront ? 6 : 0));
              const idleDelay = (index % 5) * 0.65;

              return (
                <motion.div
                  key={product.id}
                  initial={
                    reducedMotion
                      ? false
                      : {
                          opacity: 0,
                          scale: pose.scale * 0.88,
                          left: `${pose.left}%`,
                          top: `${pose.top}%`,
                        }
                  }
                  animate={
                    introComplete || reducedMotion
                      ? {
                          opacity: isHiddenForMorph
                            ? 0
                            : isBgHovered
                              ? Math.min(1, pose.opacity + 0.1)
                              : pose.opacity,
                          scale: isBgHovered ? pose.scale * 1.06 : pose.scale,
                          left: `${pose.left}%`,
                          top: `${pose.top}%`,
                          rotate: pose.rotate,
                        }
                      : undefined
                  }
                  transition={
                    isDraggingStage
                      ? { type: 'tween', duration: 0.04, ease: 'linear' }
                      : {
                          type: 'spring',
                          stiffness: 140,
                          damping: 22,
                          mass: 0.85,
                          delay: !introComplete && !reducedMotion ? Math.max(0, baseOffset + 1) * 0.04 : 0,
                        }
                  }
                  style={{
                    position: 'absolute',
                    x: '-50%',
                    y: '-50%',
                    zIndex,
                    transformOrigin: 'center center',
                    filter: pose.blur > 0.05 ? `blur(${pose.blur.toFixed(2)}px)` : undefined,
                    pointerEvents: isVisibleSlot && !isHiddenForMorph ? 'auto' : 'none',
                    willChange: 'transform, opacity, left, top',
                  }}
                  className="w-[54%] sm:w-[44%] md:w-[34%] lg:w-[30%] max-w-[440px] aspect-[4/3]"
                >
                  <motion.div
                    animate={
                      isIdle && !reducedMotion && isVisibleSlot && !isDraggingStage
                        ? { y: [0, -5, 0] }
                        : { y: 0 }
                    }
                    transition={
                      isIdle && !reducedMotion && isVisibleSlot && !isDraggingStage
                        ? {
                            duration: 6.2 + (index % 3) * 0.8,
                            repeat: Infinity,
                            ease: 'easeInOut',
                            delay: idleDelay,
                          }
                        : { duration: 0.25 }
                    }
                    className="relative w-full h-full"
                  >
                    <button
                      type="button"
                      tabIndex={isFront ? 0 : -1}
                      onMouseEnter={() => setHoveredBgId(product.id)}
                      onMouseLeave={() => setHoveredBgId(null)}
                      onClick={() => handleShoeClick(product, index)}
                      aria-label={`Inspect ${product.brand} ${product.name}, ${formatPkr(product.price)}`}
                      className="relative w-full h-full block text-left focus-visible:outline-2 cursor-pointer group"
                    >
                      <motion.div
                        layoutId={
                          isFront && selectedDetailId === null
                            ? `shoe-visual-${product.id}`
                            : undefined
                        }
                        className="w-full h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-[1.03]"
                      >
                        <SneakerVisual product={product} priority={baseOffset >= -1 && baseOffset <= 3} />
                      </motion.div>

                      <div
                        aria-hidden="true"
                        className="shoe-shadow absolute left-[16%] right-[16%] bottom-[5%] h-[13%] rounded-full pointer-events-none transition-opacity duration-300"
                        style={{ opacity: shadowOpacity }}
                      />
                    </button>
                  </motion.div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Controls Bar: Square Shoe Thumbnail (left), Capsule Ruler Scrubber (center), 4x2 UK Size Grid (right) */}
      <div className="w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-20 pt-3 z-20 grid grid-cols-1 md:grid-cols-3 items-end gap-5 md:gap-6">
        {/* Bottom-Left: Crisp Rounded-Square Thumbnail Preview (steps back/shows queue slot like reference) */}
        <div className="hidden md:flex items-center gap-3">
          <button
            type="button"
            onClick={() => stepIndex(-1)}
            aria-label={`Jump to previous pair: ${prevProduct.brand} ${prevProduct.name}`}
            title={`Previous: ${prevProduct.name}`}
            className="w-14 h-14 rounded-xl border border-[var(--line)] bg-[#FFFFFF] p-1.5 shadow-[0_2px_10px_rgba(0,0,0,0.04)] hover:border-[var(--ink)] transition-colors cursor-pointer flex items-center justify-center shrink-0"
          >
            <SneakerVisual product={prevProduct} />
          </button>
        </div>

        {/* Bottom-Center: Signature Capsule Pill Ruler Scrubber */}
        <div className="flex flex-col items-center justify-center w-full mx-auto">
          <div
            ref={scrubberRef}
            role="slider"
            tabIndex={0}
            aria-label="Scroll or drag to explore sneakers"
            aria-valuemin={1}
            aria-valuemax={total}
            aria-valuenow={activeIndex + 1}
            onPointerDown={(e) => {
              setIsDraggingScrubber(true);
              updateIndexFromScrubberClientX(e.clientX);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') stepIndex(1);
              if (e.key === 'ArrowLeft') stepIndex(-1);
            }}
            className="relative w-[250px] sm:w-[300px] md:w-[340px] h-8 rounded-full border border-[var(--line)] bg-[#FFFFFF]/92 shadow-[0_2px_12px_rgba(0,0,0,0.03)] px-4 flex items-center cursor-ew-resize touch-none select-none focus-visible:outline-2"
          >
            {/* 29 Vertical Ruler Tick Marks */}
            <div className="relative w-full flex items-center justify-between pointer-events-none">
              {Array.from({ length: RULER_TICKS }).map((_, tickIdx) => {
                const tickRatio = (tickIdx / (RULER_TICKS - 1)) * 100;
                const dist = Math.abs(tickRatio - scrubberProgress);
                const isMajor = tickIdx % 7 === 0;
                const isNear = dist < 7;
                return (
                  <span
                    key={tickIdx}
                    className={`w-[1.5px] rounded-full transition-all duration-150 ${
                      isNear
                        ? 'h-3.5 bg-[var(--ink)]'
                        : isMajor
                          ? 'h-3 bg-[var(--ink)]/35'
                          : 'h-2 bg-[var(--ink)]/20'
                    }`}
                  />
                );
              })}
            </div>

            {/* Active Sliding Pill Indicator */}
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-4 rounded-full bg-[var(--ink)] shadow-sm pointer-events-none transition-[left] duration-150 ease-out"
              style={{
                left: `calc(16px + ${(scrubberProgress / 100).toFixed(4)} * (100% - 32px))`,
              }}
            />
          </div>

          <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--muted)] mt-2 text-center select-none">
            Scroll or drag to explore
          </p>
        </div>

        {/* Bottom-Right: Compact 4x2 Rounded-Cell UK Size Grid */}
        <div className="flex flex-col items-center md:items-end">
          <div
            className="grid grid-cols-4 gap-1.5 w-[184px]"
            aria-label={`Available size UK ${activeProduct.ukSize}`}
          >
            {sizePreviewGrid.map((slot) => (
              <button
                key={slot.uk}
                type="button"
                onClick={() => onOpenDetail(activeProduct, 'hero')}
                className={`h-8 rounded-lg flex items-center justify-center text-[11px] tabular-nums border transition-all duration-200 cursor-pointer ${
                  slot.available
                    ? 'bg-[var(--ink)] text-white border-[var(--ink)] font-semibold shadow-xs'
                    : 'bg-[#FFFFFF]/70 text-[var(--muted)]/60 border-[var(--line)] hover:border-[var(--muted)]'
                }`}
              >
                {slot.uk}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
