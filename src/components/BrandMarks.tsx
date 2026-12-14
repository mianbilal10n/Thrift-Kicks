import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Product } from '../data/storeConfig';
import {
  getCachedTransparentUrl,
  processTransparentShoe,
} from '../utils/transparentShoeCache';

/**
 * Hand-drawn high-top sneaker line icon inside a black circle (brand nav/favicon mark).
 */
export const SneakerCircleIcon: React.FC<{
  size?: number;
  className?: string;
  inverted?: boolean;
}> = ({ size = 32, className = '', inverted = false }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    <circle cx="20" cy="20" r="19" fill={inverted ? '#FFFFFF' : '#0B0B0B'} />
    <path
      d="M11 26.8H29.2C30.4 26.8 31.3 25.9 31.3 24.7V23.5C31.3 22.4 30.5 21.4 29.4 21.2L23.5 20.1L19.1 13.1C18.7 12.5 18 12.2 17.3 12.4L14.5 13C13.8 13.2 13.3 13.8 13.3 14.5V20.2C13.3 21.6 12.2 22.8 10.8 22.8H11V26.8Z"
      stroke={inverted ? '#0B0B0B' : '#FFFFFF'}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M10.5 26.8H30.8"
      stroke={inverted ? '#0B0B0B' : '#FFFFFF'}
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path
      d="M19.5 16.5L21.5 16.1M20.8 18.4L22.8 18"
      stroke={inverted ? '#0B0B0B' : '#FFFFFF'}
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Bare thin-stroke sneaker separator icon (for brand marquee).
 */
export const SneakerStrokeIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    width="36"
    height="26"
    viewBox="0 0 36 26"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M4 19.5H30.5C32.1 19.5 33.4 18.2 33.4 16.6V15.3C33.4 13.8 32.3 12.5 30.8 12.3L22.2 10.9L16.3 3.2C15.8 2.5 14.9 2.2 14.1 2.4L10.3 3.3C9.4 3.5 8.8 4.3 8.8 5.2V11.2C8.8 12.9 7.4 14.3 5.7 14.3H4V19.5Z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M3 22.2H33" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const ThriftKicksWordmark: React.FC<{
  className?: string;
  color?: string;
}> = ({ className = 'text-3xl', color = 'var(--navy)' }) => (
  <span
    className={`font-script leading-none select-none inline-block ${className}`}
    style={{ color }}
  >
    thriftkicks
  </span>
);

export const WhatsAppIcon: React.FC<{ size?: number; className?: string }> = ({
  size = 24,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={className}
  >
    <path d="M12.031 2C6.506 2 2.025 6.481 2.025 12.006C2.025 13.77 2.486 15.492 3.362 17.011L2 22L7.108 20.66C8.575 21.46 10.281 21.882 12.026 21.882H12.031C17.555 21.882 22.036 17.401 22.036 11.876C22.036 9.205 20.996 6.693 19.107 4.805C17.219 2.917 14.706 2 12.031 2ZM17.854 16.256C17.61 16.942 16.434 17.568 15.878 17.651C15.376 17.726 14.742 17.757 14.046 17.535C13.621 17.4 13.076 17.219 12.379 16.918C9.446 15.652 7.531 12.699 7.385 12.504C7.239 12.31 6.191 10.918 6.191 9.479C6.191 8.041 6.946 7.334 7.214 7.041C7.482 6.749 7.799 6.676 7.994 6.676C8.189 6.676 8.384 6.678 8.554 6.687C8.734 6.696 8.976 6.618 9.214 7.19C9.458 7.775 10.043 9.214 10.116 9.36C10.189 9.506 10.238 9.677 10.141 9.872C10.043 10.067 9.994 10.189 9.848 10.359C9.702 10.53 9.541 10.74 9.41 10.871C9.264 11.017 9.112 11.175 9.282 11.468C9.453 11.76 10.041 12.719 10.912 13.495C12.033 14.494 12.978 14.803 13.271 14.949C13.563 15.095 13.734 15.071 13.904 14.876C14.075 14.681 14.636 14.023 14.831 13.731C15.026 13.439 15.221 13.487 15.489 13.585C15.757 13.682 17.195 14.389 17.488 14.535C17.78 14.681 17.975 14.754 18.048 14.876C18.121 14.998 18.121 15.571 17.854 16.256Z" />
  </svg>
);

/**
 * Renders the sneaker photo with true transparent cutout (white studio bg removed
 * via cached border-flood-fill canvas processing), so shoes float cleanly on any
 * background and overlap smoothly in the hero diagonal with zero white boxes.
 */
export const SneakerVisual: React.FC<{
  product: Product;
  overrideSrc?: string;
  className?: string;
  priority?: boolean;
}> = ({ product, overrideSrc, className = '', priority = false }) => {
  const primarySrc = (overrideSrc ?? product.image ?? '').trim();
  const [sourceMode, setSourceMode] = useState<'primary' | 'fallback' | 'broken'>(
    primarySrc ? 'primary' : product.fallbackImage ? 'fallback' : 'broken'
  );

  useEffect(() => {
    setSourceMode(
      primarySrc ? 'primary' : product.fallbackImage ? 'fallback' : 'broken'
    );
  }, [primarySrc, product.fallbackImage]);

  const rawSrc =
    sourceMode === 'primary' ? primarySrc : product.fallbackImage;

  const isLocalFallback =
    rawSrc.startsWith('/src/') || rawSrc.startsWith('data:');

  const [cutoutUrl, setCutoutUrl] = useState<string | null>(() =>
    rawSrc ? getCachedTransparentUrl(rawSrc) ?? null : null
  );

  useEffect(() => {
    if (!rawSrc || sourceMode === 'broken') return;
    const cached = getCachedTransparentUrl(rawSrc);
    if (cached) {
      setCutoutUrl(cached);
      return;
    }

    let cancelled = false;
    if (sourceMode === 'fallback' || isLocalFallback) {
      processTransparentShoe(rawSrc).then((url) => {
        if (!cancelled) setCutoutUrl(url);
      });
    } else {
      setCutoutUrl(null);
    }

    return () => {
      cancelled = true;
    };
  }, [rawSrc, sourceMode, isLocalFallback]);

  const handleLoad = () => {
    if (
      sourceMode === 'primary' &&
      rawSrc &&
      !getCachedTransparentUrl(rawSrc) &&
      (rawSrc.startsWith('/') || rawSrc.includes('supabase.co'))
    ) {
      // Only run transparent canvas flood-fill if same-origin or CORS-enabled
      if (rawSrc.startsWith('/')) {
        processTransparentShoe(rawSrc).then((url) => setCutoutUrl(url));
      }
    }
  };

  const handleError = () => {
    if (
      sourceMode === 'primary' &&
      product.fallbackImage &&
      product.fallbackImage !== primarySrc
    ) {
      setSourceMode('fallback');
    } else {
      setSourceMode('broken');
    }
  };

  if (sourceMode === 'broken' || !rawSrc) {
    return (
      <div
        role="img"
        aria-label={`${product.brand} ${product.name} photo coming`}
        className={`w-full h-full rounded-2xl bg-[#ECEBE7] flex items-center justify-center p-4 text-center ${className}`}
      >
        <span className="text-xs uppercase tracking-[0.12em] text-[var(--muted)] font-medium">
          Photo coming
        </span>
      </div>
    );
  }

  const isOwnerWatermarkedFile =
    sourceMode === 'primary' && rawSrc.startsWith('/shoes/');
  const displaySrc = cutoutUrl ?? rawSrc;
  const isReadyTransparent = Boolean(cutoutUrl);

  return (
    <div
      className={`w-full h-full overflow-hidden flex items-center justify-center p-[6%] ${className}`}
    >
      <img
        src={displaySrc}
        alt={`${product.brand} ${product.name} — ${product.subtitle}, UK ${product.ukSize} / USA ${product.usSize}`}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={handleLoad}
        onError={handleError}
        draggable={false}
        className={`${
          isOwnerWatermarkedFile
            ? 'w-full h-full object-cover object-[center_85%] scale-[1.55]'
            : 'w-full h-full object-contain object-center'
        } ${
          isReadyTransparent
            ? 'opacity-100'
            : sourceMode === 'fallback' || isLocalFallback
              ? 'opacity-0'
              : 'shoe-multiply opacity-100'
        } transition-opacity duration-150 select-none`}
      />
    </div>
  );
};

/**
 * Magnetic button/anchor wrapper (max 8px pull on desktop hover).
 */
export const MagneticPill: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    const maxPull = 8;
    const x = Math.max(-maxPull, Math.min(maxPull, (dx / (rect.width / 2)) * maxPull));
    const y = Math.max(-maxPull, Math.min(maxPull, (dy / (rect.height / 2)) * maxPull));
    setOffset({ x, y });
  };

  const handleMouseLeave = () => {
    setOffset({ x: 0, y: 0 });
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={reducedMotion ? undefined : { x: offset.x, y: offset.y }}
      transition={{ type: 'spring', stiffness: 260, damping: 18, mass: 0.4 }}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  );
};
