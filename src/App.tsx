/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * ============================================================================
 * THRIFT KICKS — MAIN APPLICATION
 * EDIT HERE: Store settings (WHATSAPP_NUMBER, INSTAGRAM_URL, PRODUCTS,
 * TESTIMONIALS) live at the top of `src/data/storeConfig.ts`.
 * ============================================================================
 */
import { useCallback, useState } from 'react';
import { LayoutGroup, MotionConfig } from 'motion/react';
import {
  INSTAGRAM_URL,
  PRODUCTS,
  Product,
  TESTIMONIALS,
  WHATSAPP_NUMBER,
} from './data/storeConfig';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { FloatingGalleryHero } from './components/FloatingGalleryHero';
import { ProductDetailOverlay } from './components/ProductDetailOverlay';
import { ShopSection } from './components/ShopSection';
import {
  FaqSection,
  FinalCtaAndFooter,
  HowItWorks,
  InstagramStrip,
  MarqueeStrip,
  ReviewsSection,
  SizeGuide,
  WhyThriftKicks,
} from './components/EditorialSections';
import {
  CustomCursor,
  FloatingWhatsAppButton,
  PageIntro,
} from './components/IntroAndChrome';

// Re-export config constants for easy inspection
export { WHATSAPP_NUMBER, INSTAGRAM_URL, PRODUCTS, TESTIMONIALS };

interface DetailState {
  product: Product;
  source: 'hero' | 'shop';
}

export default function App() {
  const [heroActiveIndex, setHeroActiveIndex] = useState(0);
  const [detailState, setDetailState] = useState<DetailState | null>(null);
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [introComplete, setIntroComplete] = useState(false);

  const handleToggleSave = useCallback((id: number) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const isSaved = useCallback(
    (id: number) => savedIds.includes(id),
    [savedIds]
  );

  const handleOpenDetail = useCallback(
    (product: Product, source: 'hero' | 'shop') => {
      const idx = PRODUCTS.findIndex((p) => p.id === product.id);
      if (idx !== -1) setHeroActiveIndex(idx);
      setDetailState({ product, source });
    },
    []
  );

  const handleSelectProductInDetail = useCallback((product: Product) => {
    const idx = PRODUCTS.findIndex((p) => p.id === product.id);
    if (idx !== -1) setHeroActiveIndex(idx);
    setDetailState((prev) =>
      prev ? { ...prev, product } : { product, source: 'hero' }
    );
  }, []);

  const handleCloseDetail = useCallback(() => {
    setDetailState(null);
  }, []);

  const handleScrollToShop = useCallback(() => {
    const el = document.getElementById('shop');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        <div
          className="min-h-screen w-full relative selection:bg-[var(--ink)] selection:text-[var(--bg)]"
          style={{ backgroundColor: 'var(--bg)', color: 'var(--ink)' }}
        >
          {/* 1.2s Page-load Wordmark Intro */}
          <PageIntro onDone={() => setIntroComplete(true)} />

          {/* Desktop-only Custom Cursor */}
          <CustomCursor />

          {/* Slim Sticky Top Navigation */}
          <Navbar
            savedCount={savedIds.length}
            onScrollToSaved={handleScrollToShop}
          />

          <main>
            {/* Brand Flagship Hero Section */}
            <HeroSection
              products={PRODUCTS}
              totalPairs={PRODUCTS.length}
              onOpenDetail={handleOpenDetail}
            />

            {/* Section 03: Interactive Floating Gallery */}
            <FloatingGalleryHero
              products={PRODUCTS}
              activeIndex={heroActiveIndex}
              onChangeIndex={setHeroActiveIndex}
              onOpenDetail={handleOpenDetail}
              selectedDetailId={detailState ? detailState.product.id : null}
              introComplete={introComplete}
            />

            {/* C. Infinite Brand Marquee Strip */}
            <MarqueeStrip />

            {/* D. Shop / The Drop */}
            <ShopSection
              products={PRODUCTS}
              savedIds={savedIds}
              onToggleSave={handleToggleSave}
              onOpenDetail={handleOpenDetail}
            />

            {/* E. Why Thrift Kicks */}
            <WhyThriftKicks />

            {/* F. How It Works */}
            <HowItWorks />

            {/* G. Size Guide & Interactive Converter */}
            <SizeGuide />

            {/* H. Instagram Strip */}
            <InstagramStrip products={PRODUCTS} />

            {/* I. Reviews (Honest Empty-State CTA or Populated Testimonials) */}
            <ReviewsSection />

            {/* J. FAQ Accordion */}
            <FaqSection />

            {/* K & L. Final CTA & Footer */}
            <FinalCtaAndFooter />
          </main>

          {/* In-Page Detail View Morph Overlay */}
          <ProductDetailOverlay
            products={PRODUCTS}
            product={detailState ? detailState.product : null}
            source={detailState ? detailState.source : 'hero'}
            onClose={handleCloseDetail}
            onSelectProduct={handleSelectProductInDetail}
            isSaved={isSaved}
            onToggleSave={handleToggleSave}
          />

          {/* Floating WhatsApp Button (Only fixed floating element besides top nav) */}
          <FloatingWhatsAppButton />
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
}
