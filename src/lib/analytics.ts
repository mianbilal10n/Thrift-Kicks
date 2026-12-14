import { supabase } from './supabase';

export const GA_MEASUREMENT_ID = (
  import.meta.env.VITE_GA_MEASUREMENT_ID ?? ''
).trim();

export const isGa4Connected = /^G-[A-Z0-9]+$/i.test(GA_MEASUREMENT_ID);

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let gaInitialized = false;

export function initGa4IfConfigured(): void {
  if (!isGa4Connected || gaInitialized || typeof document === 'undefined') return;
  gaInitialized = true;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_MEASUREMENT_ID, { send_page_view: true });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
  document.head.appendChild(script);
}

export function trackGaEvent(
  eventName: string,
  params?: Record<string, string | number>
): void {
  if (!isGa4Connected || typeof window === 'undefined' || !window.gtag) return;
  window.gtag('event', eventName, params ?? {});
}

const viewedInSession = new Set<number>();

export async function recordProductView(productId: number): Promise<void> {
  if (viewedInSession.has(productId)) return;
  viewedInSession.add(productId);
  trackGaEvent('view_item', { item_id: String(productId) });

  if (!supabase) return;
  try {
    await supabase.rpc('record_product_event', {
      p_product_id: productId,
      p_event_type: 'view',
    });
  } catch {
    // Non-blocking analytics call
  }
}

export async function recordWhatsAppClick(productId?: number | null): Promise<void> {
  trackGaEvent('whatsapp_click', productId ? { item_id: String(productId) } : {});

  if (!supabase) return;
  try {
    await supabase.rpc('record_product_event', {
      p_product_id: productId ?? null,
      p_event_type: 'whatsapp_click',
    });
  } catch {
    // Non-blocking analytics call
  }
}
