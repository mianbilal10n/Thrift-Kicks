import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/storeConfig';
import { SneakerCircleIcon, ThriftKicksWordmark } from './BrandMarks';

interface NavbarProps {
  savedCount: number;
  onScrollToSaved?: () => void;
  onNavigateToAdmin: () => void;
}

const NAV_LINKS = [
  { label: 'Shop', href: '#shop' },
  { label: 'How it works', href: '#how' },
  { label: 'Size guide', href: '#size' },
  { label: 'Reviews', href: '#reviews' },
  { label: 'FAQ', href: '#faq' },
];

export const Navbar: React.FC<NavbarProps> = ({
  savedCount,
  onScrollToSaved,
  onNavigateToAdmin,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileOpen]);

  const genericWhatsAppHref = buildWhatsAppUrl(
    'Hi Thrift Kicks! I am browsing your latest sneaker drop and have a question.'
  );

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'bg-[var(--bg)]/88 backdrop-blur-md border-b border-[var(--line)]'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <div className="w-full max-w-[1440px] mx-auto px-5 md:px-12 lg:px-20 h-16 md:h-[72px] flex items-center justify-between gap-6">
          {/* Left: Sneaker Icon + Script Wordmark */}
          <a
            href="#hero"
            aria-label="Thrift Kicks home"
            className="inline-flex items-center gap-2.5 shrink-0 group"
          >
            <SneakerCircleIcon
              size={30}
              className="transition-transform duration-200 group-hover:scale-105"
            />
            <ThriftKicksWordmark className="text-[28px] md:text-[32px] translate-y-0.5" />
          </a>

          {/* Center: Desktop Nav Links */}
          <nav
            aria-label="Main navigation"
            className="hidden lg:flex items-center gap-8 text-[13px] font-medium text-[var(--ink)]"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="relative py-1 whitespace-nowrap shrink-0 hover:text-[var(--ink)]/70 transition-colors after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-0 after:h-[1px] after:bg-[var(--ink)] hover:after:w-full after:transition-all after:duration-200"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Right: Saved counter + Outlined WhatsApp pill + Three-line menu toggle */}
          <div className="flex items-center gap-3 md:gap-4 shrink-0">
            <button
              type="button"
              onClick={onScrollToSaved}
              aria-label={`Saved pairs: ${savedCount}`}
              className="hidden sm:inline-flex items-center text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)] transition-colors tabular-nums whitespace-nowrap shrink-0 cursor-pointer"
            >
              Saved {savedCount}
            </button>

            <a
              href={genericWhatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center justify-center rounded-full border border-[var(--ink)] px-4 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--ink)] hover:text-white transition-all duration-200 whitespace-nowrap shrink-0"
            >
              WhatsApp us
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="w-10 h-10 rounded-full border border-[var(--line)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-screen Hamburger Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 flex flex-col justify-between px-6 md:px-12 lg:px-20 py-6"
            style={{ backgroundColor: 'var(--bg)' }}
          >
            <div className="flex items-center justify-between w-full max-w-[1440px] mx-auto">
              <a
                href="#hero"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center gap-2.5"
              >
                <SneakerCircleIcon size={30} />
                <ThriftKicksWordmark className="text-[30px]" />
              </a>

              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="w-10 h-10 rounded-full border border-[var(--ink)] flex items-center justify-center text-[var(--ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav
              aria-label="Overlay navigation"
              className="flex flex-col gap-3 my-auto w-full max-w-[1440px] mx-auto"
            >
              {NAV_LINKS.map((link, idx) => (
                <motion.a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.04 * idx }}
                  className="font-display text-5xl sm:text-6xl leading-[0.98] text-[var(--ink)] hover:text-[var(--accent)] transition-colors w-fit"
                >
                  {link.label}
                </motion.a>
              ))}

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.04 * NAV_LINKS.length }}
                className="pt-4 mt-2 border-t border-[var(--line)]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigateToAdmin();
                  }}
                  className="inline-flex items-center gap-2 text-sm uppercase tracking-[0.12em] font-medium text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
                >
                  <span>Admin Panel</span>
                </button>
              </motion.div>
            </nav>

            <div className="pt-6 border-t border-[var(--line)] flex items-center justify-between gap-4 w-full max-w-[1440px] mx-auto">
              <span className="text-xs text-[var(--muted)] tabular-nums">
                Saved {savedCount}
              </span>
              <a
                href={genericWhatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center rounded-full bg-[var(--ink)] text-white px-6 py-3 text-sm font-medium"
              >
                WhatsApp us
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
