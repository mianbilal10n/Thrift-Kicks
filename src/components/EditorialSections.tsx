import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react';
import { ArrowRight, Plus, Minus } from 'lucide-react';
import {
  INSTAGRAM_URL,
  Product,
  SIZE_GUIDE_ROWS,
  TESTIMONIALS,
  buildWhatsAppUrl,
  formatPkr,
  getEffectivePrice,
  ukToEu,
  ukToUsa,
} from '../data/storeConfig';
import { recordWhatsAppClick } from '../lib/analytics';
import {
  MagneticPill,
  SneakerCircleIcon,
  SneakerStrokeIcon,
  SneakerVisual,
  ThriftKicksWordmark,
} from './BrandMarks';

const MARQUEE_BRANDS = [
  'NIKE',
  'ADIDAS',
  'PUMA',
  'NEW BALANCE',
  'ASICS',
  'BROOKS',
  'CHAMPION',
  'A-ROCK',
];

export const MarqueeStrip: React.FC = () => {
  const items = [...MARQUEE_BRANDS, ...MARQUEE_BRANDS];

  return (
    <section
      aria-label="Featured brands"
      className="w-full bg-[var(--ink)] text-[var(--bg)] py-6 md:py-8 overflow-hidden select-none"
    >
      <div className="animate-marquee items-center">
        {items.map((brand, idx) => (
          <div key={`${brand}-${idx}`} className="flex items-center shrink-0">
            <span
              className={`font-display text-4xl sm:text-5xl md:text-6xl tracking-tight px-6 md:px-10 ${
                idx % 2 === 0 ? 'text-[var(--bg)]' : 'marquee-outline-light'
              }`}
            >
              {brand}
            </span>
            <SneakerStrokeIcon className="text-[var(--accent)] shrink-0" />
          </div>
        ))}
      </div>
    </section>
  );
};

const AnimatedMetric: React.FC<{
  target: number;
  suffix?: string;
  label: string;
  dark?: boolean;
}> = ({ target, suffix = '', label, dark = false }) => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });
  const reducedMotion = useReducedMotion();
  const [val, setVal] = useState(reducedMotion ? target : 0);

  useEffect(() => {
    if (!inView || reducedMotion) {
      if (reducedMotion) setVal(target);
      return;
    }
    let start: number | null = null;
    const duration = 900;
    let raf = 0;

    const step = (ts: number) => {
      if (start === null) start = ts;
      const progress = Math.min(1, (ts - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(eased * target));
      if (progress < 1) {
        raf = window.requestAnimationFrame(step);
      }
    };

    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [inView, target, reducedMotion]);

  return (
    <div
      ref={ref}
      className={`py-6 border-t ${dark ? 'border-white/15' : 'border-[var(--line)]'}`}
    >
      <div
        className={`font-display text-4xl sm:text-5xl lg:text-6xl tabular-nums ${
          dark ? 'text-[var(--bg)]' : 'text-[var(--ink)]'
        }`}
      >
        {val}
        {suffix}
      </div>
      <p
        className={`mt-1.5 text-xs uppercase tracking-[0.12em] ${
          dark ? 'text-white/60' : 'text-[var(--muted)]'
        }`}
      >
        {label}
      </p>
    </div>
  );
};

const REASONS = [
  {
    num: '01',
    title: 'Genuine branded pairs only.',
    body: 'We source real Nike, Adidas, Puma, New Balance and more.',
  },
  {
    num: '02',
    title: 'Hand-checked and cleaned.',
    body: 'Every pair is inspected, sanitized and photographed as-is.',
  },
  {
    num: '03',
    title: 'One of one.',
    body: 'Each pair is a single piece, so what you see is the exact pair you get.',
  },
  {
    num: '04',
    title: 'Honest condition ratings.',
    body: 'No filters, no surprises.',
  },
];

export const WhyThriftKicks: React.FC<{ totalPairs?: number }> = ({
  totalPairs = 13,
}) => {
  const reducedMotion = useReducedMotion();

  return (
    <section className="w-full bg-[var(--ink)] text-[var(--bg)] py-[72px] lg:py-36">
      <div className="w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5"
          >
            <p
              className="text-[11px] uppercase tracking-[0.12em] mb-3 font-medium"
              style={{ color: 'var(--accent)' }}
            >
              Why Thrift Kicks
            </p>
            <h2
              className="font-display text-5xl sm:text-6xl lg:text-[68px] leading-[0.94] text-[var(--bg)]"
              style={{ textWrap: 'balance' }}
            >
              WEAR THE BRAND. SKIP THE BRAND PRICE.
            </h2>
            <p className="mt-5 text-sm md:text-base text-white/70 max-w-md leading-relaxed">
              We deal in all kinds of thrifted branded shoes. DM us to get yourself wear brand.
            </p>
          </motion.div>

          <div className="lg:col-span-7 divide-y divide-white/15 border-y border-white/15">
            {REASONS.map((item, idx) => (
              <motion.div
                key={item.num}
                initial={reducedMotion ? false : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{
                  duration: 0.45,
                  delay: reducedMotion ? 0 : idx * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="py-6 md:py-7 grid grid-cols-12 gap-4 items-baseline"
              >
                <span
                  className="col-span-2 sm:col-span-1 text-xs uppercase tracking-[0.12em] tabular-nums font-semibold"
                  style={{ color: 'var(--accent)' }}
                >
                  {item.num}
                </span>
                <div className="col-span-10 sm:col-span-11">
                  <h3 className="text-lg font-semibold text-[var(--bg)]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-white/65 leading-relaxed">
                    {item.body}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Counter Row */}
        <div className="mt-12 md:mt-16 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-10">
          <AnimatedMetric dark target={totalPairs} label={`${totalPairs} pairs live`} />
          <AnimatedMetric dark target={8} label="8 brands" />
          <AnimatedMetric dark target={9} suffix="/10" label="9/10 average condition" />
        </div>
      </div>
    </section>
  );
};

export const HowItWorks: React.FC = () => {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });
  const reducedMotion = useReducedMotion();
  const [hoveredStep, setHoveredStep] = useState<number>(1);

  const whatsappDirectUrl = buildWhatsAppUrl(
    'Hi Thrift Kicks! I found a pair on your site and would like to order.'
  );

  const steps = [
    {
      num: '01',
      title: 'Pick your pair',
      copy: 'Browse the drop and check your exact UK/USA size before someone else claims it.',
    },
    {
      num: '02',
      title: 'Message us',
      copy: 'Tap Order on WhatsApp — the shoe name, size, and price are already written for you.',
      cta: true,
    },
    {
      num: '03',
      title: 'Get it delivered',
      copy: 'Confirm payment and address. We ship across Pakistan (cash on delivery available where possible).',
    },
  ];

  return (
    <section
      ref={ref}
      id="how"
      className="scroll-mt-24 py-[72px] lg:py-36 w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-20 border-t border-[var(--line)]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12 md:mb-16">
        <div>
          <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-2">
            Simple Ordering
          </p>
          <h2 className="font-display text-5xl sm:text-6xl leading-[0.94] text-[var(--ink)]">
            HOW IT WORKS
          </h2>
        </div>
        <p className="text-sm text-[var(--muted)] max-w-sm">
          No carts, no checkouts, no guesswork. Direct personal service from our rack to your doorstep.
        </p>
      </div>

      <div className="relative">
        <div
          aria-hidden="true"
          className="hidden lg:block absolute top-6 left-0 right-0 h-[1px] bg-[var(--line)] overflow-hidden"
        >
          <motion.div
            initial={{ scaleX: reducedMotion ? 1 : 0 }}
            animate={inView ? { scaleX: 1 } : undefined}
            transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'left center' }}
            className="w-full h-full bg-[var(--ink)]"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 relative">
          {steps.map((step, idx) => {
            const active = hoveredStep === idx;
            return (
              <motion.div
                key={step.num}
                onMouseEnter={() => setHoveredStep(idx)}
                initial={reducedMotion ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{
                  duration: 0.45,
                  delay: reducedMotion ? 0 : idx * 0.08,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="flex flex-col items-start group"
              >
                <div
                  className={`w-12 h-12 rounded-full border flex items-center justify-center text-xs font-semibold tabular-nums mb-5 relative z-10 transition-colors duration-200 ${
                    active
                      ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                      : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--ink)]'
                  }`}
                >
                  {step.num}
                </div>
                <h3 className="font-display text-3xl text-[var(--ink)]">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm text-[var(--muted)] leading-relaxed max-w-sm">
                  {step.copy}
                </p>

              {step.cta && (
                <div className="mt-5">
                  <MagneticPill>
                    <a
                      href={whatsappDirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] text-white px-5 py-2.5 text-xs font-medium hover:scale-[1.02] transition-transform group"
                    >
                      <span>Start on WhatsApp</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                    </a>
                  </MagneticPill>
                </div>
              )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export const SizeGuide: React.FC = () => {
  const [selectedUk, setSelectedUk] = useState<number>(9);
  const reducedMotion = useReducedMotion();

  const displayRows = SIZE_GUIDE_ROWS.filter(
    (r) => r.uk >= 5 && r.uk <= 13 && (Number.isInteger(r.uk) || r.uk === 5.5 || r.uk === 6.5 || r.uk === 7.5 || r.uk === 8.5 || r.uk === 9.5)
  );

  const convertedUsa = ukToUsa(selectedUk);
  const convertedEu = ukToEu(selectedUk);
  const matchedRow = SIZE_GUIDE_ROWS.find((r) => r.uk === selectedUk);

  const footHelpUrl = buildWhatsAppUrl(
    'Hi Thrift Kicks! I am not sure of my UK shoe size. Can I send my foot length in cm for a recommendation?'
  );

  return (
    <section
      id="size"
      className="scroll-mt-24 py-[72px] lg:py-36 w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-20 border-t border-[var(--line)]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-5"
        >
          <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-2">
            Fit Reference
          </p>
          <h2 className="font-display text-5xl sm:text-6xl leading-[0.94] text-[var(--ink)]">
            SIZE GUIDE
          </h2>
          <p className="mt-4 text-sm text-[var(--muted)] leading-relaxed max-w-md">
            Every thrifted sneaker shows the exact UK and USA tag size. Pick your UK size below for instant conversion.
          </p>

          <div className="mt-7 bg-[#FFFFFF] border border-[var(--line)] p-6">
            <label
              htmlFor="size-converter-select"
              className="block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-3"
            >
              Quick UK to USA / EU Converter
            </label>
            <select
              id="size-converter-select"
              value={selectedUk}
              onChange={(e) => setSelectedUk(Number(e.target.value))}
              className="w-full h-11 px-4 rounded-lg border border-[var(--ink)] bg-[#FFFFFF] text-sm font-semibold text-[var(--ink)] tabular-nums cursor-pointer"
            >
              {SIZE_GUIDE_ROWS.map((row) => (
                <option key={row.uk} value={row.uk}>
                  UK {row.uk}
                </option>
              ))}
            </select>

            <div className="mt-5 grid grid-cols-3 gap-3 pt-5 border-t border-[var(--line)] tabular-nums">
              <div>
                <span className="block text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                  USA (Men)
                </span>
                <span className="mt-1 block font-display text-3xl text-[var(--ink)]">
                  {convertedUsa}
                </span>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                  EU Approx
                </span>
                <span className="mt-1 block font-display text-3xl text-[var(--ink)]">
                  {convertedEu}
                </span>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
                  Foot CM
                </span>
                <span className="mt-1 block font-display text-3xl text-[var(--ink)]">
                  {matchedRow ? matchedRow.cm : '—'}
                </span>
              </div>
            </div>
          </div>

          <a
            href={footHelpUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex items-center gap-2 text-xs font-medium text-[var(--ink)] underline underline-offset-4 hover:text-[var(--accent)] transition-colors"
          >
            <span>Not sure of your size? Send us your foot length on WhatsApp</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </motion.div>

        <div className="lg:col-span-7 overflow-x-auto">
          <table className="w-full border-collapse text-left tabular-nums">
            <thead>
              <tr className="border-b border-[var(--ink)] text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
                <th className="py-3.5 pr-4 font-medium">UK</th>
                <th className="py-3.5 px-4 font-medium">USA</th>
                <th className="py-3.5 px-4 font-medium">EU Approx</th>
                <th className="py-3.5 pl-4 font-medium text-right">Foot Length (cm)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)] text-sm">
              {displayRows.map((row) => {
                const active = row.uk === selectedUk;
                return (
                  <tr
                    key={row.uk}
                    onClick={() => setSelectedUk(row.uk)}
                    className={`cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#FFFFFF] font-semibold text-[var(--ink)]'
                        : 'hover:bg-[#FFFFFF]/60 text-[var(--ink)]'
                    }`}
                  >
                    <td className="py-3 pr-4">UK {row.uk}</td>
                    <td className="py-3 px-4">USA {row.usMen}</td>
                    <td className="py-3 px-4">EU {row.eu}</td>
                    <td className="py-3 pl-4 text-right">{row.cm.toFixed(1)} cm</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export const InstagramStrip: React.FC<{ products: Product[] }> = ({ products }) => {
  const railRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, scrollLeft: 0 });
  const movedRef = useRef(false);

  const tiles = products.slice(0, 8);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!railRef.current) return;
    setIsDragging(true);
    movedRef.current = false;
    dragStartRef.current = {
      x: e.clientX,
      scrollLeft: railRef.current.scrollLeft,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !railRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    if (Math.abs(dx) > 6) movedRef.current = true;
    railRef.current.scrollLeft = dragStartRef.current.scrollLeft - dx;
  };

  const onPointerUp = () => setIsDragging(false);

  return (
    <section className="py-[72px] lg:py-32 border-t border-[var(--line)] overflow-hidden">
      <div className="w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-20 flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
              71 followers
            </span>
          </div>
          <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl leading-[0.95] text-[var(--ink)]">
            FRESH ON INSTAGRAM @thriftkicks19
          </h2>
        </div>

        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center rounded-full border border-[var(--ink)] px-6 py-2.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--ink)] hover:text-white transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          Follow on Instagram
        </a>
      </div>

      {/* Horizontal draggable row of 8 square tiles (pure white bg so zero white box) */}
      <div
        ref={railRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        className={`flex gap-4 px-5 md:px-12 lg:px-20 overflow-x-auto no-scrollbar select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {tiles.map((shoe) => (
          <a
            key={shoe.id}
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (movedRef.current) e.preventDefault();
            }}
            aria-label={`View ${shoe.name} on Instagram @thriftkicks19`}
            className="group shrink-0 w-[220px] sm:w-[250px] aspect-square bg-[#FFFFFF] border border-[var(--line)] p-5 flex flex-col justify-between hover:border-[var(--ink)] transition-colors"
          >
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.12em] text-[var(--muted)]">
              <span>@thriftkicks19</span>
              <span className="tabular-nums">UK {shoe.ukSize}</span>
            </div>
            <div className="relative flex-1 flex items-center justify-center my-2">
              <div className="w-full h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                <SneakerVisual product={shoe} />
              </div>
              <div
                aria-hidden="true"
                className="shoe-shadow absolute left-[18%] right-[18%] bottom-[4%] h-[13%] rounded-full opacity-20"
              />
            </div>
            <div className="flex items-center justify-between text-xs font-medium text-[var(--ink)]">
              <span className="truncate pr-2">{shoe.name}</span>
              <span className="tabular-nums shrink-0">
                {formatPkr(getEffectivePrice(shoe))}
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
};

export const ReviewsSection: React.FC = () => {
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="reviews"
      className="scroll-mt-24 py-[72px] lg:py-32 w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-20 border-t border-[var(--line)]"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 md:mb-12">
        <div>
          <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-2">
            Community
          </p>
          <h2 className="font-display text-5xl sm:text-6xl leading-[0.94] text-[var(--ink)]">
            WHAT BUYERS SAY
          </h2>
        </div>
      </div>

      {TESTIMONIALS.length === 0 ? (
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.45 }}
          className="bg-[#FFFFFF] border border-[var(--line)] p-7 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-8"
        >
          <div className="max-w-xl">
            <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-3">
              New Drop · First Reviews Open
            </p>
            <h3 className="font-display text-3xl sm:text-4xl text-[var(--ink)] leading-tight">
              Be our first review. Order your pair and tag @thriftkicks19
            </h3>
            <p className="mt-3 text-sm text-[var(--muted)] leading-relaxed">
              We never publish made-up quotes. Once your pair lands, share a fit check or quick note on Instagram and we will feature real buyer stories right here.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <MagneticPill>
              <a
                href="#shop"
                className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] text-white px-6 py-3 text-xs font-medium hover:scale-[1.02] transition-transform"
              >
                <span>Browse the drop</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </MagneticPill>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-full border border-[var(--ink)] px-6 py-3 text-xs font-medium text-[var(--ink)] hover:bg-[var(--ink)] hover:text-white transition-colors"
            >
              Tag @thriftkicks19
            </a>
          </div>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.slice(0, 3).map((t) => (
            <div
              key={t.id}
              className="bg-[#FFFFFF] border border-[var(--line)] p-8 flex flex-col justify-between"
            >
              <p className="text-sm text-[var(--ink)] leading-relaxed">
                &ldquo;{t.quote}&rdquo;
              </p>
              <div className="mt-6 pt-4 border-t border-[var(--line)]">
                <p className="text-xs font-semibold text-[var(--ink)]">{t.name}</p>
                <p className="text-[11px] text-[var(--muted)] mt-0.5">
                  {t.city} · {t.shoeBought}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

// EDIT HERE: Confirm store policies in FAQ answers before publishing.
const FAQ_ITEMS = [
  {
    q: 'Are the shoes original?',
    a: 'Yes. Every pair at Thrift Kicks is a genuine, authenticated branded sneaker sourced individually — no first copies, no factory rejects. We photograph the actual pair from multiple angles if you ask on WhatsApp before confirming.',
  },
  {
    q: 'Are they cleaned?',
    a: 'Yes. Every pair goes through a full deep clean, sole scrub, lace wash, and interior sanitization before it is listed. What arrives at your door is ready to wear straight out of the box.',
  },
  {
    q: 'Can I return or exchange?',
    // OWNER CONFIRM: Confirm return/exchange window and condition policy
    a: 'Because thrifted stock is strictly one-of-one, we share exact UK/USA sizing, condition notes, and extra close-up photos on WhatsApp before dispatch. If a pair arrives significantly different from what was shown, message us within 24 hours of delivery so we can make it right.',
  },
  {
    q: 'How does delivery work?',
    // OWNER CONFIRM: Confirm courier partners, COD cities, and shipping fee
    a: 'We ship nationwide across Pakistan via tracked courier in 2 to 4 working days. Cash on Delivery is available in major cities where supported, alongside advance bank transfer / JazzCash / Easypaisa.',
  },
  {
    q: 'Can I reserve a pair?',
    // OWNER CONFIRM: Confirm hold window duration
    a: 'Yes — message us on WhatsApp and we can hold a pair for up to 12 hours while you confirm your size or payment. After that, the pair returns to available stock so other buyers get a fair shot.',
  },
  {
    q: 'Do you restock sizes?',
    a: 'Every thrifted pair is a single piece in one specific size, so exact restocks do not happen. However, if you tell us your UK size and favorite models on WhatsApp, we will message you first whenever a matching pair lands in the next drop.',
  },
];

export const FaqSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="scroll-mt-24 py-[72px] lg:py-36 w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-20 border-t border-[var(--line)]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
        <div className="lg:col-span-4">
          <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-2">
            Questions
          </p>
          <h2 className="font-display text-5xl sm:text-6xl leading-[0.94] text-[var(--ink)]">
            FAQ
          </h2>
          <p className="mt-4 text-sm text-[var(--muted)] leading-relaxed">
            Everything you need to know about sizing, authenticity, cleaning, and nationwide shipping.
          </p>
        </div>

        <div className="lg:col-span-8 divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q} className="py-5">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 text-left py-2 cursor-pointer group"
                >
                  <span className="text-base sm:text-lg font-medium text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                    {item.q}
                  </span>
                  <span className="w-8 h-8 rounded-full border border-[var(--line)] flex items-center justify-center shrink-0 text-[var(--ink)] group-hover:border-[var(--ink)] transition-colors">
                    {isOpen ? (
                      <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="pt-2 pb-3 pr-10 text-sm text-[var(--muted)] leading-relaxed">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export const FinalCtaAndFooter: React.FC = () => {
  const whatsappUrl = buildWhatsAppUrl(
    'Hi Thrift Kicks! I want to order a pair from the drop. Can you help me pick?'
  );

  return (
    <>
      {/* Full-width Black Final CTA */}
      <section className="w-full bg-[var(--ink)] text-[var(--bg)] py-[72px] lg:py-40 px-5 md:px-12 lg:px-20">
        <div className="w-full max-w-[1440px] mx-auto flex flex-col items-start">
          <p className="text-[11px] uppercase tracking-[0.14em] text-white/60 mb-4">
            Branded shoes. Second life.
          </p>
          <h2
            className="font-display text-[clamp(40px,7.5vw,116px)] leading-[0.92] text-[var(--bg)] max-w-5xl"
            style={{ textWrap: 'balance' }}
          >
            YOUR NEXT PAIR IS ONE MESSAGE AWAY.
          </h2>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <MagneticPill>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => recordWhatsAppClick(null)}
                className="inline-flex items-center gap-2.5 rounded-full bg-[var(--bg)] text-[var(--ink)] px-7 py-4 text-sm font-medium hover:scale-[1.02] transition-transform group"
              >
                <span>Order on WhatsApp</span>
                <ArrowRight
                  className="w-4 h-4 transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </a>
            </MagneticPill>

            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-full border border-white/40 text-[var(--bg)] px-7 py-4 text-sm font-medium hover:border-white transition-colors"
            >
              DM on Instagram
            </a>
          </div>
        </div>
      </section>

      {/* Minimal Footer with padding-bottom: 96px clearance for WhatsApp circle */}
      <footer
        className="w-full border-t border-[var(--line)] pt-14 pb-24 px-5 md:px-12 lg:px-20"
        style={{ backgroundColor: 'var(--bg)' }}
      >
        <div className="w-full max-w-[1440px] mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[var(--line)]">
            <div className="md:col-span-5">
              <div className="inline-flex items-center gap-2.5">
                <SneakerCircleIcon size={28} />
                <ThriftKicksWordmark className="text-3xl" />
              </div>
              <p className="mt-4 text-sm text-[var(--muted)] max-w-sm leading-relaxed">
                We deal in all kinds of thrifted branded shoes. DM us to get yourself wear brand.
              </p>
            </div>

            <div className="md:col-span-4 flex flex-col gap-2.5 text-sm">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-1">
                Explore
              </span>
              <a href="#shop" className="hover:underline underline-offset-4 w-fit">
                Shop the Drop
              </a>
              <a href="#how" className="hover:underline underline-offset-4 w-fit">
                How it works
              </a>
              <a href="#size" className="hover:underline underline-offset-4 w-fit">
                Size guide
              </a>
              <a href="#faq" className="hover:underline underline-offset-4 w-fit">
                FAQ
              </a>
            </div>

            <div className="md:col-span-3 flex flex-col gap-2.5 text-sm">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-1">
                Order &amp; Connect
              </span>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline underline-offset-4 w-fit"
              >
                WhatsApp
              </a>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:underline underline-offset-4 w-fit"
              >
                Instagram (@thriftkicks19)
              </a>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--muted)]">
            <span>Thrifted. Cleaned. Branded.</span>
            <span>(c) 2026 Thrift Kicks</span>
          </div>
        </div>
      </footer>
    </>
  );
};
