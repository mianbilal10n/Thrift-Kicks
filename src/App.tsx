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
import { useCallback, useEffect, useState } from 'react';
import { LayoutGroup, MotionConfig } from 'motion/react';
import {
  INSTAGRAM_URL,
  PRODUCTS,
  Product,
  StoreSize,
  TESTIMONIALS,
  WHATSAPP_NUMBER,
} from './data/storeConfig';
import { initGa4IfConfigured } from './lib/analytics';
import {
  FALLBACK_STORE_SIZES,
  fetchPublicCatalog,
} from './lib/storeService';
import { isAuthorizedAdminUser, supabase } from './lib/supabase';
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
import { AdminLoginPage } from './components/admin/AdminLoginPage';
import { AdminPanel } from './components/admin/AdminPanel';

// Re-export config constants for easy inspection
export { WHATSAPP_NUMBER, INSTAGRAM_URL, PRODUCTS, TESTIMONIALS };

interface DetailState {
  product: Product;
  source: 'hero' | 'shop';
}

type AppRoute = 'store' | 'admin-login' | 'admin';

function resolveRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/admin/login') return 'admin-login';
  if (clean === '/admin' || clean.startsWith('/admin/')) return 'admin';
  return 'store';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined'
      ? resolveRoute(window.location.pathname)
      : 'store'
  );
  const [liveProducts, setLiveProducts] = useState<Product[]>(PRODUCTS);
  const [liveSizes, setLiveSizes] = useState<StoreSize[]>(FALLBACK_STORE_SIZES);
  const [heroActiveIndex, setHeroActiveIndex] = useState(0);
  const [detailState, setDetailState] = useState<DetailState | null>(null);
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [introComplete, setIntroComplete] = useState(false);

  const navigate = useCallback((nextPath: string) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', nextPath);
      setRoute(resolveRoute(nextPath));
      window.scrollTo({ top: 0 });
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshPublicCatalog = useCallback(async () => {
    const { products, sizes } = await fetchPublicCatalog();
    setLiveProducts(products);
    setLiveSizes(sizes);
    setHeroActiveIndex((prev) =>
      products.length > 0 ? Math.min(prev, products.length - 1) : 0
    );
  }, []);

  useEffect(() => {
    initGa4IfConfigured();
    refreshPublicCatalog();
  }, [refreshPublicCatalog]);

  const handleNavigateToAdmin = useCallback(async () => {
    if (supabase) {
      const { data } = await supabase.auth.getSession();
      if (isAuthorizedAdminUser(data.session?.user)) {
        navigate('/admin');
        return;
      }
    }
    navigate('/admin/login');
  }, [navigate]);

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
      const idx = liveProducts.findIndex((p) => p.id === product.id);
      if (idx !== -1) setHeroActiveIndex(idx);
      setDetailState({ product, source });
    },
    [liveProducts]
  );

  const handleSelectProductInDetail = useCallback(
    (product: Product) => {
      const idx = liveProducts.findIndex((p) => p.id === product.id);
      if (idx !== -1) setHeroActiveIndex(idx);
      setDetailState((prev) =>
        prev ? { ...prev, product } : { product, source: 'hero' }
      );
    },
    [liveProducts]
  );

  const handleCloseDetail = useCallback(() => {
    setDetailState(null);
  }, []);

  const handleScrollToShop = useCallback(() => {
    const el = document.getElementById('shop');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  if (route === 'admin-login') {
    return (
      <MotionConfig reducedMotion="user">
        <AdminLoginPage
          onSuccess={() => navigate('/admin')}
          onBackToStore={() => navigate('/')}
        />
      </MotionConfig>
    );
  }

  if (route === 'admin') {
    return (
      <MotionConfig reducedMotion="user">
        <AdminPanel
          onRequireLogin={() => navigate('/admin/login')}
          onBackToStore={() => {
            refreshPublicCatalog();
            navigate('/');
          }}
          onCatalogUpdated={refreshPublicCatalog}
        />
      </MotionConfig>
    );
  }

  const safeProducts = liveProducts.length > 0 ? liveProducts : PRODUCTS;
  const safeActiveIndex = Math.min(heroActiveIndex, safeProducts.length - 1);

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
            onNavigateToAdmin={handleNavigateToAdmin}
          />

          <main>
            {/* Brand Flagship Hero Section */}
            <HeroSection
              products={safeProducts}
              totalPairs={safeProducts.length}
              onOpenDetail={handleOpenDetail}
            />

            {/* Section 03: Interactive Floating Gallery */}
            <FloatingGalleryHero
              products={safeProducts}
              activeIndex={safeActiveIndex}
              onChangeIndex={setHeroActiveIndex}
              onOpenDetail={handleOpenDetail}
              selectedDetailId={detailState ? detailState.product.id : null}
              introComplete={introComplete}
            />

            {/* C. Infinite Brand Marquee Strip */}
            <MarqueeStrip />

            {/* D. Shop / The Drop */}
            <ShopSection
              products={safeProducts}
              savedIds={savedIds}
              onToggleSave={handleToggleSave}
              onOpenDetail={handleOpenDetail}
            />

            {/* E. Why Thrift Kicks */}
            <WhyThriftKicks totalPairs={safeProducts.length} />

            {/* F. How It Works */}
            <HowItWorks />

            {/* G. Size Guide & Interactive Converter */}
            <SizeGuide />

            {/* H. Instagram Strip */}
            <InstagramStrip products={safeProducts} />

            {/* I. Reviews (Honest Empty-State CTA or Populated Testimonials) */}
            <ReviewsSection />

            {/* J. FAQ Accordion */}
            <FaqSection />

            {/* K & L. Final CTA & Footer */}
            <FinalCtaAndFooter />
          </main>

          {/* In-Page Detail View Morph Overlay */}
          <ProductDetailOverlay
            products={safeProducts}
            storeSizes={liveSizes}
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
