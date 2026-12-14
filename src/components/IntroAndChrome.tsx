import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { buildWhatsAppUrl } from '../data/storeConfig';
import { recordWhatsAppClick } from '../lib/analytics';
import { ThriftKicksWordmark, WhatsAppIcon } from './BrandMarks';

/**
 * 1.2s Page-load intro: off-white canvas with script wordmark clip reveal.
 */
export const PageIntro: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(!reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      onDone();
      return;
    }
    const doneTimer = window.setTimeout(() => {
      setVisible(false);
      onDone();
    }, 1050);

    return () => window.clearTimeout(doneTimer);
  }, [reducedMotion, onDone]);

  if (reducedMotion) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[70] flex items-center justify-center pointer-events-none"
          style={{ backgroundColor: 'var(--bg)' }}
        >
          <div className="overflow-hidden px-4 py-2">
            <motion.div
              initial={{ clipPath: 'inset(0 100% 0 0)', opacity: 0.4 }}
              animate={{ clipPath: 'inset(0 0% 0 0)', opacity: 1 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            >
              <ThriftKicksWordmark className="text-6xl sm:text-7xl" />
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/**
 * Custom desktop cursor: small black dot that expands into a labeled ring
 * ("Drag" over hero stage, "View" over product cards). Hidden on touch devices.
 */
export const CustomCursor: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [label, setLabel] = useState<'Drag' | 'View' | null>(null);
  const [visible, setVisible] = useState(false);
  const cursorRef = useRef<HTMLDivElement>(null);
  const posRef = useRef({ x: -100, y: -100 });
  const targetRef = useRef({ x: -100, y: -100 });

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (!finePointer) return;
    setEnabled(true);

    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      targetRef.current = { x: e.clientX, y: e.clientY };
      setVisible(true);
      const target = (e.target as HTMLElement | null)?.closest('[data-cursor]');
      const mode = target?.getAttribute('data-cursor');
      if (mode === 'drag') setLabel('Drag');
      else if (mode === 'view') setLabel('View');
      else setLabel(null);
    };

    const onLeave = () => setVisible(false);

    const tick = () => {
      posRef.current.x += (targetRef.current.x - posRef.current.x) * 0.22;
      posRef.current.y += (targetRef.current.y - posRef.current.y) * 0.22;
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${posRef.current.x.toFixed(1)}px, ${posRef.current.y.toFixed(1)}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  if (!enabled || !visible) return null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="fixed top-0 left-0 z-[65] pointer-events-none -translate-x-1/2 -translate-y-1/2 will-change-transform hidden lg:block"
    >
      <div
        className={`rounded-full flex items-center justify-center transition-all duration-200 ${
          label
            ? 'w-14 h-14 bg-[var(--ink)] text-white shadow-sm'
            : 'w-2.5 h-2.5 bg-[var(--ink)]'
        }`}
      >
        {label && (
          <span className="text-[10px] uppercase tracking-[0.14em] font-medium">
            {label}
          </span>
        )}
      </div>
    </div>
  );
};

/**
 * Floating WhatsApp Button pinned at bottom: 20px; right: 20px.
 * Only fixed floating element besides the slim top nav.
 */
export const FloatingWhatsAppButton: React.FC = () => {
  const [hovered, setHovered] = useState(false);
  const href = buildWhatsAppUrl(
    'Hi Thrift Kicks! I would like to ask about your available sneakers.'
  );

  return (
    <div className="fixed bottom-[20px] right-[20px] z-[60] flex items-center gap-3">
      <AnimatePresence>
        {hovered && (
          <motion.span
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            transition={{ duration: 0.16 }}
            className="hidden sm:inline-block rounded-full bg-[var(--ink)] text-white text-xs font-medium px-3.5 py-1.5 shadow-sm whitespace-nowrap pointer-events-none"
          >
            Chat with us
          </motion.span>
        )}
      </AnimatePresence>

      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Thrift Kicks on WhatsApp"
        onClick={() => recordWhatsAppClick(null)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        className="relative w-14 h-14 rounded-full flex items-center justify-center text-white shadow-lg transition-transform duration-200 hover:scale-105"
        style={{ backgroundColor: 'var(--whatsapp)' }}
      >
        <span
          aria-hidden="true"
          className="wa-pulse-ring absolute inset-0 rounded-full"
          style={{ backgroundColor: 'var(--whatsapp)' }}
        />

        <WhatsAppIcon size={26} className="relative z-10 text-white" />

        <span
          aria-hidden="true"
          className="absolute -top-0.5 -right-0.5 z-20 w-5 h-5 rounded-full bg-[#DC2626] text-white text-[11px] font-semibold flex items-center justify-center leading-none border-2 border-[var(--bg)] tabular-nums"
        >
          1
        </span>
      </a>
    </div>
  );
};
