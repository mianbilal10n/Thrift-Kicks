import React, { useMemo } from 'react';
import {
  Activity,
  BarChart3,
  ExternalLink,
  Eye,
  MessageCircle,
  Package,
} from 'lucide-react';
import { Product, formatPkr, getEffectivePrice } from '../../data/storeConfig';
import { GA_MEASUREMENT_ID, isGa4Connected } from '../../lib/analytics';
import { ProductEventRow } from '../../lib/storeService';

interface AdminDashboardSectionProps {
  products: Product[];
  totalSiteWhatsappClicks: number;
  events: ProductEventRow[];
}

export const AdminDashboardSection: React.FC<AdminDashboardSectionProps> = ({
  products,
  totalSiteWhatsappClicks,
  events,
}) => {
  const publishedProducts = useMemo(
    () => products.filter((p) => p.isPublished !== false),
    [products]
  );

  const totalViews = useMemo(
    () => products.reduce((sum, p) => sum + (p.viewsCount ?? 0), 0),
    [products]
  );

  const mostViewedProducts = useMemo(() => {
    return [...products]
      .sort((a, b) => (b.viewsCount ?? 0) - (a.viewsCount ?? 0))
      .slice(0, 6);
  }, [products]);

  const maxViews = Math.max(
    1,
    ...mostViewedProducts.map((p) => p.viewsCount ?? 0)
  );

  // Build real 7-day chart buckets from database events
  const dailySeries = useMemo(() => {
    const days: Array<{
      key: string;
      label: string;
      views: number;
      clicks: number;
    }> = [];

    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 86400_000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      days.push({ key, label, views: 0, clicks: 0 });
    }

    const byKey = new Map(days.map((d) => [d.key, d]));
    for (const ev of events) {
      const key = ev.created_at.slice(0, 10);
      const bucket = byKey.get(key);
      if (!bucket) continue;
      if (ev.event_type === 'view') bucket.views += 1;
      else if (ev.event_type === 'whatsapp_click') bucket.clicks += 1;
    }

    return days;
  }, [events]);

  const maxDailyCount = Math.max(
    1,
    ...dailySeries.map((d) => Math.max(d.views, d.clicks))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
          Overview
        </p>
        <h2 className="font-display text-4xl sm:text-5xl text-[var(--ink)] leading-[0.95] mt-1">
          DASHBOARD
        </h2>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] border border-[var(--line)] p-5">
          <div className="flex items-center justify-between text-[var(--muted)]">
            <span className="text-[11px] uppercase tracking-[0.12em]">
              Published Products
            </span>
            <Package className="w-4 h-4 text-[var(--ink)]" />
          </div>
          <p className="mt-3 font-display text-4xl text-[var(--ink)] tabular-nums">
            {publishedProducts.length}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)] tabular-nums">
            {products.length - publishedProducts.length} unpublished
          </p>
        </div>

        <div className="bg-[#FFFFFF] border border-[var(--line)] p-5">
          <div className="flex items-center justify-between text-[var(--muted)]">
            <span className="text-[11px] uppercase tracking-[0.12em]">
              Total Product Views
            </span>
            <Eye className="w-4 h-4 text-[var(--ink)]" />
          </div>
          <p className="mt-3 font-display text-4xl text-[var(--ink)] tabular-nums">
            {totalViews.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Tracked product inspections
          </p>
        </div>

        <div className="bg-[#FFFFFF] border border-[var(--line)] p-5">
          <div className="flex items-center justify-between text-[var(--muted)]">
            <span className="text-[11px] uppercase tracking-[0.12em]">
              WhatsApp Clicks
            </span>
            <MessageCircle className="w-4 h-4 text-[#25D366]" />
          </div>
          <p className="mt-3 font-display text-4xl text-[var(--ink)] tabular-nums">
            {totalSiteWhatsappClicks.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Order &amp; chat button taps
          </p>
        </div>

        <div className="bg-[#FFFFFF] border border-[var(--line)] p-5">
          <div className="flex items-center justify-between text-[var(--muted)]">
            <span className="text-[11px] uppercase tracking-[0.12em]">
              Google Analytics 4
            </span>
            <Activity
              className="w-4 h-4"
              style={{ color: isGa4Connected ? '#16A34A' : 'var(--muted)' }}
            />
          </div>
          {isGa4Connected ? (
            <>
              <p className="mt-3 font-display text-3xl text-[var(--ink)]">
                CONNECTED
              </p>
              <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                <span className="text-[var(--muted)] tabular-nums">
                  {GA_MEASUREMENT_ID}
                </span>
                <a
                  href="https://analytics.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--ink)] underline underline-offset-2 hover:text-[var(--accent)]"
                >
                  <span>Open GA4</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </>
          ) : (
            <>
              <p className="mt-3 font-display text-3xl text-[var(--muted)]">
                NOT CONNECTED
              </p>
              <p className="mt-1.5 text-xs text-[var(--muted)]">
                Set <code className="text-[var(--ink)]">VITE_GA_MEASUREMENT_ID</code> in Cloudflare Pages to link GA4.
              </p>
            </>
          )}
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 7-Day Activity Bar Chart */}
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[var(--line)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-[0.06em] text-[var(--ink)] flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                <span>7-Day Storefront Activity</span>
              </h3>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Live product views vs WhatsApp button clicks
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] uppercase tracking-[0.1em]">
              <span className="inline-flex items-center gap-1.5 text-[var(--ink)]">
                <span className="w-2.5 h-2.5 inline-block bg-[var(--ink)]" />
                Views
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--muted)]">
                <span
                  className="w-2.5 h-2.5 inline-block"
                  style={{ backgroundColor: 'var(--accent)' }}
                />
                WhatsApp
              </span>
            </div>
          </div>

          <div className="h-52 flex items-end justify-between gap-2 sm:gap-4 pt-4 border-b border-[var(--line)] pb-2">
            {dailySeries.map((day) => {
              const viewHeightPct = Math.max(
                day.views > 0 ? 8 : 2,
                Math.round((day.views / maxDailyCount) * 100)
              );
              const clickHeightPct = Math.max(
                day.clicks > 0 ? 8 : 2,
                Math.round((day.clicks / maxDailyCount) * 100)
              );

              return (
                <div
                  key={day.key}
                  className="flex-1 h-full flex flex-col justify-end items-center gap-2 group"
                >
                  <div className="w-full h-full flex items-end justify-center gap-1.5">
                    <div
                      title={`${day.label}: ${day.views} views`}
                      style={{ height: `${viewHeightPct}%` }}
                      className="w-3 sm:w-4 bg-[var(--ink)] transition-all duration-300"
                    />
                    <div
                      title={`${day.label}: ${day.clicks} WhatsApp clicks`}
                      style={{
                        height: `${clickHeightPct}%`,
                        backgroundColor: 'var(--accent)',
                      }}
                      className="w-3 sm:w-4 transition-all duration-300"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 sm:gap-4 pt-2.5 text-[10px] sm:text-[11px] uppercase tracking-[0.06em] text-[var(--muted)] tabular-nums">
            {dailySeries.map((day) => (
              <div key={day.key} className="flex-1 text-center truncate">
                {day.label}
              </div>
            ))}
          </div>
        </div>

        {/* Most Viewed Products */}
        <div className="lg:col-span-5 bg-[#FFFFFF] border border-[var(--line)] p-6">
          <h3 className="text-sm font-semibold uppercase tracking-[0.06em] text-[var(--ink)]">
            Most Viewed Products
          </h3>
          <p className="text-xs text-[var(--muted)] mt-0.5 mb-5">
            Top inspected pairs from the live drop
          </p>

          {mostViewedProducts.length === 0 ? (
            <p className="text-sm text-[var(--muted)] py-8 text-center">
              No product view metrics recorded yet.
            </p>
          ) : (
            <div className="space-y-4">
              {mostViewedProducts.map((item) => {
                const views = item.viewsCount ?? 0;
                const widthPct = Math.max(4, Math.round((views / maxViews) * 100));
                return (
                  <div key={item.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <span className="font-medium text-[var(--ink)] truncate block">
                          {item.name}
                        </span>
                        <span className="text-[11px] text-[var(--muted)] tabular-nums">
                          {formatPkr(getEffectivePrice(item))} ·{' '}
                          {item.whatsappClicks ?? 0} WA clicks
                        </span>
                      </div>
                      <span className="font-semibold tabular-nums text-[var(--ink)] shrink-0">
                        {views} views
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[var(--bg)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--ink)] transition-all duration-300"
                        style={{ width: `${views === 0 ? 0 : widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
