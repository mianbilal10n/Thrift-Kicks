import React, { useEffect, useState } from 'react';
import { Check, Loader2, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  Product,
  StoreSize,
  formatPkr,
  getProductAvailableSizes,
  hasActiveDiscount,
  ukToUsa,
} from '../../data/storeConfig';
import {
  addSizeInSupabase,
  deleteSizeInSupabase,
  updateProductInSupabase,
} from '../../lib/storeService';

interface AdminPricingSectionProps {
  products: Product[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export const AdminPricingSection: React.FC<AdminPricingSectionProps> = ({
  products,
  onRefresh,
  onNotify,
}) => {
  const [drafts, setDrafts] = useState<
    Record<number, { price: string; discount: string }>
  >({});
  const [savingId, setSavingId] = useState<number | null>(null);

  useEffect(() => {
    const next: Record<number, { price: string; discount: string }> = {};
    for (const p of products) {
      next[p.id] = {
        price: String(p.price),
        discount: p.discountPrice ? String(p.discountPrice) : '',
      };
    }
    setDrafts(next);
  }, [products]);

  const handleSavePrice = async (product: Product) => {
    const draft = drafts[product.id];
    if (!draft) return;

    const priceNum = Number(draft.price);
    const discountNum = draft.discount.trim()
      ? Number(draft.discount)
      : null;

    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      onNotify('error', 'Original price must be a positive PKR amount.');
      return;
    }

    if (
      discountNum !== null &&
      (!Number.isFinite(discountNum) ||
        discountNum <= 0 ||
        discountNum >= priceNum)
    ) {
      onNotify(
        'error',
        'Discounted price must be greater than 0 and lower than the original price.'
      );
      return;
    }

    setSavingId(product.id);
    try {
      await updateProductInSupabase(product.id, {
        price: priceNum,
        discountPrice: discountNum,
      });
      onNotify('success', `Updated pricing for "${product.name}".`);
      await onRefresh();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Failed to save pricing.'
      );
    } finally {
      setSavingId(null);
    }
  };

  const handleRemoveDiscount = async (product: Product) => {
    setSavingId(product.id);
    try {
      await updateProductInSupabase(product.id, {
        discountPrice: null,
      });
      onNotify('success', `Removed discount for "${product.name}".`);
      await onRefresh();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Could not remove discount.'
      );
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
          PKR Rates &amp; Markdowns
        </p>
        <h2 className="font-display text-4xl sm:text-5xl text-[var(--ink)] leading-[0.95] mt-1">
          PRICING
        </h2>
        <p className="text-xs text-[var(--muted)] mt-1.5">
          Update regular or discounted prices. Active discounts show both original (crossed-out) and sale prices on the storefront.
        </p>
      </div>

      <div className="bg-[#FFFFFF] border border-[var(--line)] divide-y divide-[var(--line)]">
        {products.map((product) => {
          const draft = drafts[product.id] ?? {
            price: String(product.price),
            discount: product.discountPrice ? String(product.discountPrice) : '',
          };
          const priceVal = Number(draft.price) || 0;
          const discountVal = draft.discount.trim()
            ? Number(draft.discount)
            : 0;
          const discountPct =
            priceVal > 0 && discountVal > 0 && discountVal < priceVal
              ? Math.round(((priceVal - discountVal) / priceVal) * 100)
              : null;

          const isSaving = savingId === product.id;

          return (
            <div
              key={product.id}
              className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="min-w-0 lg:w-64 shrink-0">
                <p className="text-sm font-semibold text-[var(--ink)] truncate">
                  {product.name}
                </p>
                <div className="flex items-center gap-2 mt-0.5 text-xs text-[var(--muted)] tabular-nums">
                  <span>{product.brand}</span>
                  <span>·</span>
                  <span>
                    Live: {formatPkr(hasActiveDiscount(product) ? product.discountPrice! : product.price)}
                  </span>
                  {discountPct !== null && (
                    <span
                      className="text-[10px] font-semibold uppercase"
                      style={{ color: 'var(--accent)' }}
                    >
                      -{discountPct}%
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-md">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] mb-1">
                    Original Price (PKR)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={draft.price}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [product.id]: { ...draft, price: e.target.value },
                      }))
                    }
                    className="w-full h-10 px-3 border border-[var(--line)] text-sm text-[var(--ink)] tabular-nums focus:outline-none focus:border-[var(--ink)]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] mb-1">
                    Discounted Price (PKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="None"
                    value={draft.discount}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [product.id]: { ...draft, discount: e.target.value },
                      }))
                    }
                    className="w-full h-10 px-3 border border-[var(--line)] text-sm text-[var(--ink)] tabular-nums focus:outline-none focus:border-[var(--ink)]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {(product.discountPrice != null || draft.discount.trim() !== '') && (
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleRemoveDiscount(product)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--line)] text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Remove Discount</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSavePrice(product)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ink)] text-white px-5 py-2 text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>Save</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface AdminSizesSectionProps {
  products: Product[];
  sizes: StoreSize[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onConfirm: (opts: {
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  }) => void;
}

export const AdminSizesSection: React.FC<AdminSizesSectionProps> = ({
  products,
  sizes,
  onRefresh,
  onNotify,
  onConfirm,
}) => {
  const [newUk, setNewUk] = useState('');
  const [newUs, setNewUs] = useState('');
  const [addingSize, setAddingSize] = useState(false);

  const [sizeSelections, setSizeSelections] = useState<
    Record<number, number[]>
  >({});
  const [savingProductId, setSavingProductId] = useState<number | null>(null);

  useEffect(() => {
    const map: Record<number, number[]> = {};
    for (const p of products) {
      map[p.id] = getProductAvailableSizes(p);
    }
    setSizeSelections(map);
  }, [products]);

  const handleAddGlobalSize = async (e: React.FormEvent) => {
    e.preventDefault();
    const ukVal = Number(newUk);
    const usVal = newUs.trim() ? Number(newUs) : ukToUsa(ukVal);

    if (!Number.isFinite(ukVal) || ukVal <= 0) {
      onNotify('error', 'Enter a valid positive UK size (e.g., 8 or 8.5).');
      return;
    }
    if (sizes.some((s) => s.ukSize === ukVal)) {
      onNotify('error', `UK ${ukVal} is already in your sizes list.`);
      return;
    }

    setAddingSize(true);
    try {
      await addSizeInSupabase(ukVal, usVal);
      setNewUk('');
      setNewUs('');
      onNotify('success', `Added size UK ${ukVal} / USA ${usVal}.`);
      await onRefresh();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Could not add size.'
      );
    } finally {
      setAddingSize(false);
    }
  };

  const handleDeleteGlobalSize = (size: StoreSize) => {
    onConfirm({
      title: 'Remove Shoe Size',
      message: `Remove UK ${size.ukSize} from available sizes?`,
      confirmLabel: 'Remove Size',
      onConfirm: async () => {
        try {
          await deleteSizeInSupabase(size.id);
          onNotify('success', `Removed UK ${size.ukSize}.`);
          await onRefresh();
        } catch (err) {
          onNotify(
            'error',
            err instanceof Error ? err.message : 'Failed to remove size.'
          );
        }
      },
    });
  };

  const toggleProductSize = (productId: number, uk: number) => {
    setSizeSelections((prev) => {
      const current = prev[productId] ?? [];
      const exists = current.includes(uk);
      const next = exists
        ? current.filter((s) => s !== uk)
        : [...current, uk].sort((a, b) => a - b);
      return { ...prev, [productId]: next };
    });
  };

  const handleSaveProductSizes = async (product: Product) => {
    const selected = sizeSelections[product.id] ?? [];
    if (selected.length === 0) {
      onNotify(
        'error',
        `Select at least one UK size for "${product.name}".`
      );
      return;
    }

    setSavingProductId(product.id);
    try {
      await updateProductInSupabase(product.id, {
        availableSizes: selected,
      });
      onNotify('success', `Updated available sizes for "${product.name}".`);
      await onRefresh();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Could not update sizes.'
      );
    } finally {
      setSavingProductId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
          UK / USA Sizing
        </p>
        <h2 className="font-display text-4xl sm:text-5xl text-[var(--ink)] leading-[0.95] mt-1">
          SIZES
        </h2>
        <p className="text-xs text-[var(--muted)] mt-1.5">
          Manage supported shoe sizes and choose which sizes appear on each product page.
        </p>
      </div>

      {/* Add / Remove Global Sizes */}
      <div className="bg-[#FFFFFF] border border-[var(--line)] p-6 space-y-5">
        <h3 className="text-sm font-semibold uppercase tracking-[0.06em] text-[var(--ink)]">
          Manage Available Sizes List
        </h3>

        <form
          onSubmit={handleAddGlobalSize}
          className="flex flex-wrap items-end gap-3"
        >
          <div>
            <label className="block text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] mb-1">
              UK Size *
            </label>
            <input
              type="number"
              step="0.5"
              min="1"
              max="18"
              required
              placeholder="e.g. 8.5"
              value={newUk}
              onChange={(e) => setNewUk(e.target.value)}
              className="w-32 h-10 px-3 border border-[var(--line)] text-sm tabular-nums text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-[0.12em] text-[var(--muted)] mb-1">
              USA Size (Optional)
            </label>
            <input
              type="number"
              step="0.5"
              min="1"
              max="20"
              placeholder="Auto"
              value={newUs}
              onChange={(e) => setNewUs(e.target.value)}
              className="w-32 h-10 px-3 border border-[var(--line)] text-sm tabular-nums text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
            />
          </div>

          <button
            type="submit"
            disabled={addingSize}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ink)] text-white px-5 h-10 text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
          >
            {addingSize ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            <span>Add Size</span>
          </button>
        </form>

        <div className="flex flex-wrap gap-2 pt-2">
          {sizes.map((size) => (
            <div
              key={size.id}
              className="inline-flex items-center gap-2 pl-3 pr-2 py-1.5 border border-[var(--line)] bg-[var(--bg)]/50 text-xs tabular-nums text-[var(--ink)]"
            >
              <span className="font-medium">UK {size.ukSize}</span>
              <span className="text-[var(--muted)]">USA {size.usSize}</span>
              <button
                type="button"
                onClick={() => handleDeleteGlobalSize(size)}
                aria-label={`Remove size UK ${size.ukSize}`}
                className="text-[var(--muted)] hover:text-[#B91C1C] cursor-pointer p-0.5"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Per-Product Available Sizes Selection */}
      <div className="bg-[#FFFFFF] border border-[var(--line)] divide-y divide-[var(--line)]">
        {products.map((product) => {
          const selected = sizeSelections[product.id] ?? [];
          const isSaving = savingProductId === product.id;

          return (
            <div
              key={product.id}
              className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="min-w-0 lg:w-56 shrink-0">
                <p className="text-sm font-semibold text-[var(--ink)] truncate">
                  {product.name}
                </p>
                <p className="text-xs text-[var(--muted)] mt-0.5 tabular-nums">
                  Selected: UK {selected.join(', ') || 'None'}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5 flex-1">
                {sizes.map((size) => {
                  const active = selected.includes(size.ukSize);
                  return (
                    <button
                      key={size.id}
                      type="button"
                      onClick={() =>
                        toggleProductSize(product.id, size.ukSize)
                      }
                      className={`px-2.5 py-1.5 text-xs tabular-nums border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--ink)] text-white border-[var(--ink)] font-semibold'
                          : 'bg-[#FFFFFF] text-[var(--ink)] border-[var(--line)] hover:border-[var(--ink)]'
                      }`}
                    >
                      UK {size.ukSize}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleSaveProductSizes(product)}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[var(--ink)] text-white px-5 py-2 text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer shrink-0 self-start lg:self-auto disabled:opacity-50"
              >
                {isSaving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                <span>Save Sizes</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
