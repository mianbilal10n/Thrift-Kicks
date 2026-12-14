import React, { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import {
  Product,
  buildOrderMessage,
  buildWhatsAppUrl,
  formatPkr,
  getEffectivePrice,
  hasActiveDiscount,
} from '../data/storeConfig';
import { recordWhatsAppClick } from '../lib/analytics';
import { MagneticPill, SneakerVisual } from './BrandMarks';

interface HeroSectionProps {
  products: Product[];
  totalPairs: number;
  onOpenDetail: (product: Product, source: 'hero') => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  products,
  totalPairs,
  onOpenDetail,
}) => {
  const reducedMotion = useReducedMotion();
  // Curate 4 visually contrasting flagship pairs for instant above-the-fold switching
  const spotlightPairs = [
    products[3] ?? products[0], // Nike Metcon (grey/gum)
    products[0], // New Balance 574 (blue/grey)
    products[8] ?? products[0], // Adidas Runner (black/orange)
    products[12] ?? products[0], // Champion Sock-Runner (high-top)
  ];

  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const activeShoe = spotlightPairs[spotlightIdx] ?? products[0];

  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, tx: 0, ty: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setTilt({
      rx: -ny * 5,
      ry: nx * 6,
      tx: nx * 10,
      ty: ny * 8,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, tx: 0, ty: 0 });
  };

  const whatsappHeroUrl = buildWhatsAppUrl(
    'Hi Thrift Kicks! I am exploring your latest drop and would like help finding my UK size.'
  );

  return (
    <section
      id="hero"
      aria-label="Thrift Kicks Brand Hero"
      className="relative w-full min-h-[100svh] pt-24 pb-14 md:pt-28 md:pb-16 flex flex-col justify-between border-b border-[var(--line)] overflow-visible"
      style={{ backgroundColor: 'var(--bg)' }}
    >
      <div className="w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-20 flex-1 grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-8 my-auto">
        {/* Left Column: Monumental Type, CTAs, Proof Strip */}
        <div className="lg:col-span-6 flex flex-col items-start z-20">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-wrap items-center gap-2.5 text-[11px] uppercase tracking-[0.13em] text-[var(--muted)] mb-5"
          >
            <span
              className="w-1.5 h-1.5 rounded-full inline-block shrink-0"
              style={{ backgroundColor: 'var(--accent)' }}
              aria-hidden="true"
            />
            <span className="text-[var(--ink)] font-medium">
              New drop - starting 14th Dec
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{totalPairs} one-of-one pairs</span>
          </motion.div>

          <motion.h1
            initial={reducedMotion ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="font-display text-[clamp(54px,7.2vw,118px)] leading-[0.89] text-[var(--ink)] max-w-[11ch]"
            style={{ textWrap: 'balance' }}
          >
            BRANDED SHOES.{' '}
            <span style={{ color: 'var(--accent)' }}>SECOND</span> LIFE.
          </motion.h1>

          <motion.p
            initial={reducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 md:mt-6 text-sm sm:text-base text-[var(--muted)] max-w-lg leading-relaxed"
          >
            Authentic thrifted Nike, Adidas, Puma, New Balance, ASICS and Brooks sneakers. Hand-checked, deep-cleaned, and ordered straight to your door on WhatsApp across Pakistan.
          </motion.p>

          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 flex flex-wrap items-center gap-3.5"
          >
            <MagneticPill>
              <a
                href="#gallery"
                className="inline-flex items-center gap-2.5 rounded-full bg-[var(--ink)] text-white px-7 py-3.5 text-sm font-medium hover:scale-[1.02] transition-transform group whitespace-nowrap shrink-0"
              >
                <span>Explore the drop</span>
                <ArrowRight
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </a>
            </MagneticPill>

            <a
              href={whatsappHeroUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-full border border-[var(--ink)] text-[var(--ink)] px-7 py-3.5 text-sm font-medium hover:bg-[var(--ink)] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Order on WhatsApp
            </a>
          </motion.div>

          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.24 }}
            className="mt-10 md:mt-12 pt-6 border-t border-[var(--line)] w-full max-w-lg grid grid-cols-3 gap-6 tabular-nums"
          >
            <div>
              <span className="block font-display text-2xl sm:text-3xl text-[var(--ink)]">
                {totalPairs} PAIRS
              </span>
              <span className="text-[11px] uppercase tracking-[0.11em] text-[var(--muted)]">
                One-of-one stock
              </span>
            </div>
            <div>
              <span className="block font-display text-2xl sm:text-3xl text-[var(--ink)]">
                8 BRANDS
              </span>
              <span className="text-[11px] uppercase tracking-[0.11em] text-[var(--muted)]">
                100% Authentic
              </span>
            </div>
            <div>
              <span className="block font-display text-2xl sm:text-3xl text-[var(--ink)]">
                9/10 AVG
              </span>
              <span className="text-[11px] uppercase tracking-[0.11em] text-[var(--muted)]">
                Cleaned &amp; ready
              </span>
            </div>
          </motion.div>
        </div>

        {/* Right Column: Break-the-Frame 3D Interactive Spotlight Stage */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-6 flex flex-col"
        >
          <div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="relative bg-[#FFFFFF] border border-[var(--line)] p-6 sm:p-8 flex flex-col justify-between min-h-[380px] sm:min-h-[450px] lg:min-h-[500px] overflow-visible"
            style={{ perspective: '1000px' }}
          >
            {/* Top Bar Inside Stage */}
            <div className="flex items-center justify-between gap-4 text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] z-20">
              <span className="text-[var(--ink)] font-medium">
                Drop Spotlight · {activeShoe.brand}
              </span>
              <span className="tabular-nums">Condition {activeShoe.condition}</span>
            </div>

            {/* Center 3D Breaking-Frame Shoe + Bold Accent Target Disc */}
            <div className="relative flex-1 flex items-center justify-center my-2 overflow-visible">
              {/* Crisp orange architectural disc & rotating hairline ring behind shoe */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute w-[54%] aspect-square rounded-full transition-transform duration-500 ease-out"
                style={{
                  backgroundColor: 'var(--accent)',
                  opacity: 0.11,
                  transform: `translate3d(${(-tilt.tx * 0.6).toFixed(1)}px, ${(-tilt.ty * 0.6).toFixed(1)}px, 0)`,
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute w-[72%] aspect-square rounded-full border border-dashed border-[var(--line)]"
              />

              <button
                type="button"
                onClick={() => onOpenDetail(activeShoe, 'hero')}
                data-cursor="view"
                aria-label={`Inspect ${activeShoe.brand} ${activeShoe.name}`}
                className="relative w-[108%] sm:w-[112%] -mx-[4%] aspect-[4/3] max-h-[340px] flex items-center justify-center cursor-pointer group z-10"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeShoe.id}
                    initial={
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.9, rotate: -10, y: 16 }
                    }
                    animate={{
                      opacity: 1,
                      scale: 1.04,
                      rotate: -5,
                      y: 0,
                    }}
                    exit={
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.92, rotate: 4, y: -12 }
                    }
                    transition={{ type: 'spring', stiffness: 180, damping: 20 }}
                    style={{
                      transform: `translate3d(${tilt.tx}px, ${tilt.ty}px, 0) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
                    }}
                    className="w-full h-full flex items-center justify-center will-change-transform"
                  >
                    <SneakerVisual product={activeShoe} priority />
                  </motion.div>
                </AnimatePresence>

                <div
                  aria-hidden="true"
                  className="shoe-shadow absolute left-[18%] right-[18%] bottom-[4%] h-[12%] rounded-full opacity-25 group-hover:opacity-35 transition-opacity"
                />
              </button>
            </div>

            {/* Bottom Interactive Pair Switcher + Active Spec */}
            <div className="pt-4 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 z-20">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-semibold uppercase tracking-[0.02em] text-[var(--ink)]">
                    {activeShoe.name}
                  </h2>
                  <span className="text-[11px] text-[var(--muted)] tabular-nums">
                    UK {activeShoe.ukSize}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-3">
                  <span className="text-sm font-semibold tabular-nums text-[var(--ink)]">
                    {formatPkr(getEffectivePrice(activeShoe))}
                  </span>
                  {hasActiveDiscount(activeShoe) && (
                    <span className="text-xs line-through tabular-nums text-[var(--muted)]">
                      {formatPkr(activeShoe.price)}
                    </span>
                  )}
                  <a
                    href={buildWhatsAppUrl(buildOrderMessage(activeShoe))}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => recordWhatsAppClick(activeShoe.id)}
                    className="text-[11px] uppercase tracking-[0.11em] font-medium text-[var(--ink)] underline underline-offset-4 hover:text-[var(--accent)] transition-colors"
                  >
                    Order now
                  </a>
                </div>
              </div>

              {/* 4-pair live spotlight selector */}
              <div
                role="tablist"
                aria-label="Featured drop pairs"
                className="flex items-center gap-1.5"
              >
                {spotlightPairs.map((pair, idx) => {
                  const active = idx === spotlightIdx;
                  return (
                    <button
                      key={pair.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Preview ${pair.name}`}
                      onClick={() => setSpotlightIdx(idx)}
                      className={`h-8 px-2.5 rounded-full text-[11px] font-medium tabular-nums transition-all cursor-pointer border ${
                        active
                          ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                          : 'bg-transparent text-[var(--muted)] border-[var(--line)] hover:border-[var(--ink)] hover:text-[var(--ink)]'
                      }`}
                    >
                      0{idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Bottom Scroll Cue */}
      <div className="w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-20 pt-6 flex items-center justify-between">
        <a
          href="#gallery"
          className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] hover:text-[var(--ink)] transition-colors"
        >
          <ArrowDown className="w-3.5 h-3.5 animate-scroll-cue" aria-hidden="true" />
          <span>Interactive lookbook below</span>
        </a>
        <span className="hidden sm:inline-block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
          Nationwide delivery across Pakistan
        </span>
      </div>
    </section>
  );
};
