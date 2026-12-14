import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Images,
  LayoutDashboard,
  Loader2,
  LogOut,
  Package,
  Ruler,
  Tag,
  X,
} from 'lucide-react';
import { Product, StoreSize } from '../../data/storeConfig';
import {
  ADMIN_EMAIL,
  isAuthorizedAdminUser,
  isSupabaseConfigured,
  supabase,
} from '../../lib/supabase';
import {
  ProductEventRow,
  StorageImageAsset,
  fetchAdminDashboardData,
  listStorageShoeImages,
} from '../../lib/storeService';
import { SneakerCircleIcon, ThriftKicksWordmark } from '../BrandMarks';
import { AdminDashboardSection } from './AdminDashboardSection';
import { AdminImagesSection } from './AdminImagesSection';
import {
  AdminPricingSection,
  AdminSizesSection,
} from './AdminPricingSizesSections';
import { AdminProductsSection } from './AdminProductsSection';

type AdminTab = 'dashboard' | 'products' | 'images' | 'pricing' | 'sizes';

interface AdminPanelProps {
  onRequireLogin: () => void;
  onBackToStore: () => void;
  onCatalogUpdated: () => Promise<void>;
}

const NAV_ITEMS: Array<{
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'images', label: 'Product Images', icon: Images },
  { id: 'pricing', label: 'Pricing', icon: Tag },
  { id: 'sizes', label: 'Sizes', icon: Ruler },
];

export const AdminPanel: React.FC<AdminPanelProps> = ({
  onRequireLogin,
  onBackToStore,
  onCatalogUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [authChecking, setAuthChecking] = useState(true);
  const [authorizedEmail, setAuthorizedEmail] = useState<string | null>(null);

  const [loadingData, setLoadingData] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [sizes, setSizes] = useState<StoreSize[]>([]);
  const [storageImages, setStorageImages] = useState<StorageImageAsset[]>([]);
  const [totalWhatsappClicks, setTotalWhatsappClicks] = useState(0);
  const [events, setEvents] = useState<ProductEventRow[]>([]);

  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const showNotice = useCallback(
    (type: 'success' | 'error', message: string) => {
      setToast({ type, message });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const loadAllAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [dashboardData, imgs] = await Promise.all([
        fetchAdminDashboardData(),
        listStorageShoeImages(),
      ]);
      setProducts(dashboardData.products);
      setSizes(dashboardData.sizes);
      setTotalWhatsappClicks(dashboardData.totalSiteWhatsappClicks);
      setEvents(dashboardData.events);
      setStorageImages(imgs);
    } catch (err) {
      showNotice(
        'error',
        err instanceof Error
          ? err.message
          : 'Failed to load data from Supabase.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [showNotice]);

  // Strict route & session verification
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      onRequireLogin();
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      const user = data.session?.user;
      if (!user || !isAuthorizedAdminUser(user)) {
        if (user) await supabase?.auth.signOut();
        onRequireLogin();
        return;
      }
      setAuthorizedEmail(user.email ?? ADMIN_EMAIL);
      setAuthChecking(false);
      await loadAllAdminData();
    });

    const { data: authSub } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (!mounted) return;
        const user = session?.user;
        if (!user || !isAuthorizedAdminUser(user)) {
          setAuthorizedEmail(null);
          onRequireLogin();
        }
      }
    );

    return () => {
      mounted = false;
      authSub.subscription.unsubscribe();
    };
  }, [onRequireLogin, loadAllAdminData]);

  const handleRefreshAndSync = useCallback(async () => {
    await Promise.all([loadAllAdminData(), onCatalogUpdated()]);
  }, [loadAllAdminData, onCatalogUpdated]);

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    onRequireLogin();
  };

  if (authChecking) {
    return (
      <div
        className="min-h-[100svh] w-full flex items-center justify-center"
        style={{ backgroundColor: 'var(--bg)', color: 'var(--ink)' }}
      >
        <div className="flex items-center gap-3 text-sm text-[var(--muted)]">
          <Loader2 className="w-4 h-4 animate-spin text-[var(--ink)]" />
          <span>Verifying admin session...</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-[100svh] w-full flex flex-col lg:flex-row"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--ink)' }}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-[100svh] bg-[#FFFFFF] border-r border-[var(--line)] flex-col justify-between p-6">
        <div>
          <div className="flex items-center gap-2.5 pb-6 border-b border-[var(--line)]">
            <SneakerCircleIcon size={28} />
            <ThriftKicksWordmark className="text-[28px]" />
          </div>

          <p className="text-[10px] uppercase tracking-[0.14em] text-[var(--muted)] mt-5 mb-2.5">
            Admin Panel
          </p>

          <nav aria-label="Admin sections" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer text-left ${
                    active
                      ? 'bg-[var(--ink)] text-white'
                      : 'text-[var(--ink)] hover:bg-[var(--bg)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-6 border-t border-[var(--line)] space-y-3">
          <p className="text-[11px] text-[var(--muted)] truncate">
            {authorizedEmail}
          </p>

          <button
            type="button"
            onClick={onBackToStore}
            className="w-full flex items-center justify-between px-3.5 py-2 border border-[var(--line)] text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer"
          >
            <span>View Storefront</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-between px-3.5 py-2 border border-[#DC2626]/30 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
          >
            <span>Logout</span>
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </aside>

      {/* Mobile & Tablet Header + Simple Tab Bar */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#FFFFFF] border-b border-[var(--line)]">
        <div className="px-4 h-14 flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2">
            <SneakerCircleIcon size={24} />
            <ThriftKicksWordmark className="text-[24px]" />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToStore}
              className="px-3 py-1.5 border border-[var(--line)] text-xs font-medium text-[var(--ink)] cursor-pointer"
            >
              Store
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 border border-[#DC2626]/30 text-xs font-medium text-[#B91C1C] cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>

        <nav
          aria-label="Mobile admin navigation"
          className="px-4 pb-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                    : 'bg-[var(--bg)] text-[var(--ink)] border-[var(--line)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-[1220px] w-full mx-auto">
        {toast && (
          <div
            role="status"
            className={`mb-6 p-3.5 border flex items-center justify-between gap-3 text-xs font-medium ${
              toast.type === 'success'
                ? 'border-[#16A34A]/35 bg-[#F0FDF4] text-[#166534]'
                : 'border-[#DC2626]/35 bg-[#FEF2F2] text-[#991B1B]'
            }`}
          >
            <div className="flex items-center gap-2">
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss notification"
              className="cursor-pointer p-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {loadingData ? (
          <div className="py-24 flex items-center justify-center gap-3 text-sm text-[var(--muted)]">
            <Loader2 className="w-4 h-4 animate-spin text-[var(--ink)]" />
            <span>Loading catalog from Supabase...</span>
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <AdminDashboardSection
                products={products}
                totalSiteWhatsappClicks={totalWhatsappClicks}
                events={events}
              />
            )}
            {activeTab === 'products' && (
              <AdminProductsSection
                products={products}
                sizes={sizes}
                storageImages={storageImages}
                onRefresh={handleRefreshAndSync}
                onNotify={showNotice}
                onConfirm={setConfirmState}
              />
            )}
            {activeTab === 'images' && (
              <AdminImagesSection
                products={products}
                storageImages={storageImages}
                onRefresh={handleRefreshAndSync}
                onNotify={showNotice}
                onConfirm={setConfirmState}
              />
            )}
            {activeTab === 'pricing' && (
              <AdminPricingSection
                products={products}
                onRefresh={handleRefreshAndSync}
                onNotify={showNotice}
              />
            )}
            {activeTab === 'sizes' && (
              <AdminSizesSection
                products={products}
                sizes={sizes}
                onRefresh={handleRefreshAndSync}
                onNotify={showNotice}
                onConfirm={setConfirmState}
              />
            )}
          </>
        )}
      </main>

      {/* Reusable Delete Confirmation Dialog */}
      {confirmState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={confirmState.title}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#FFFFFF] border border-[var(--line)] p-6 space-y-4">
            <h3 className="font-display text-2xl text-[var(--ink)]">
              {confirmState.title.toUpperCase()}
            </h3>
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              {confirmState.message}
            </p>
            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={confirmLoading}
                onClick={() => setConfirmState(null)}
                className="px-4 py-2 border border-[var(--line)] text-xs font-medium text-[var(--ink)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmLoading}
                onClick={async () => {
                  setConfirmLoading(true);
                  try {
                    await confirmState.onConfirm();
                    setConfirmState(null);
                  } finally {
                    setConfirmLoading(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#B91C1C] text-white px-5 py-2 text-xs font-medium cursor-pointer disabled:opacity-50"
              >
                {confirmLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{confirmState.confirmLabel}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
