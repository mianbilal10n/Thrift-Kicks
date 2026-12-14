import React, { useState } from 'react';
import {
  Check,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  Product,
  StoreSize,
  formatPkr,
  getEffectivePrice,
  getProductAvailableSizes,
  hasActiveDiscount,
} from '../../data/storeConfig';
import {
  ProductWriteInput,
  StorageImageAsset,
  createProductInSupabase,
  deleteProductInSupabase,
  updateProductInSupabase,
  uploadOptimizedShoeImage,
} from '../../lib/storeService';

interface AdminProductsSectionProps {
  products: Product[];
  sizes: StoreSize[];
  storageImages: StorageImageAsset[];
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
  onConfirm: (opts: {
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void>;
  }) => void;
}

const EMPTY_FORM: ProductWriteInput = {
  name: '',
  subtitle: '',
  brand: 'Nike',
  description: '',
  condition: '9/10',
  tag: null,
  price: 4500,
  discountPrice: null,
  availableSizes: [8],
  mainImage: '',
  images: [],
  isPublished: true,
};

export const AdminProductsSection: React.FC<AdminProductsSectionProps> = ({
  products,
  sizes,
  storageImages,
  onRefresh,
  onNotify,
  onConfirm,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductWriteInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      availableSizes: sizes[0] ? [sizes[0].ukSize] : [8],
    });
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);
    const gallery =
      product.images && product.images.length > 0
        ? product.images
        : product.image
          ? [product.image]
          : [];
    setForm({
      name: product.name,
      subtitle: product.subtitle,
      brand: product.brand,
      description: product.notes,
      condition: product.condition,
      tag: product.tag,
      price: product.price,
      discountPrice: product.discountPrice ?? null,
      availableSizes: getProductAvailableSizes(product),
      mainImage: product.image || gallery[0] || '',
      images: gallery,
      isPublished: product.isPublished !== false,
    });
    setModalOpen(true);
  };

  const handleToggleSize = (uk: number) => {
    setForm((prev) => {
      const exists = prev.availableSizes.includes(uk);
      const next = exists
        ? prev.availableSizes.filter((s) => s !== uk)
        : [...prev.availableSizes, uk].sort((a, b) => a - b);
      return { ...prev, availableSizes: next };
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const res = await uploadOptimizedShoeImage(file);
        uploadedUrls.push(res.publicUrl);
      }
      setForm((prev) => {
        const nextImages = Array.from(new Set([...prev.images, ...uploadedUrls]));
        return {
          ...prev,
          mainImage: prev.mainImage || uploadedUrls[0] || '',
          images: nextImages,
        };
      });
      onNotify(
        'success',
        `Uploaded and optimized ${uploadedUrls.length} ${
          uploadedUrls.length === 1 ? 'image' : 'images'
        }.`
      );
      await onRefresh();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Failed to upload image.'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      onNotify('error', 'Product name is required.');
      return;
    }
    if (!form.price || form.price <= 0) {
      onNotify('error', 'Price must be greater than zero.');
      return;
    }
    if (
      form.discountPrice != null &&
      form.discountPrice > 0 &&
      form.discountPrice >= form.price
    ) {
      onNotify('error', 'Discounted price must be lower than the original price.');
      return;
    }
    if (form.availableSizes.length === 0) {
      onNotify('error', 'Select at least one available UK size.');
      return;
    }

    setSaving(true);
    try {
      if (editingId === null) {
        await createProductInSupabase(form);
        onNotify('success', `Added "${form.name}" to catalog.`);
      } else {
        await updateProductInSupabase(editingId, form);
        onNotify('success', `Saved changes to "${form.name}".`);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Could not save product.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (product: Product) => {
    const nextPublished = product.isPublished === false;
    setTogglingId(product.id);
    try {
      await updateProductInSupabase(product.id, { isPublished: nextPublished });
      onNotify(
        'success',
        nextPublished
          ? `"${product.name}" is now published on the store.`
          : `"${product.name}" is now unpublished.`
      );
      await onRefresh();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Failed to update publish state.'
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteRequest = (product: Product) => {
    onConfirm({
      title: 'Delete Product',
      message: `Are you sure you want to permanently delete "${product.name}"? This will remove it from the storefront.`,
      confirmLabel: 'Delete Product',
      onConfirm: async () => {
        try {
          await deleteProductInSupabase(product.id);
          onNotify('success', `Deleted "${product.name}".`);
          await onRefresh();
        } catch (err) {
          onNotify(
            'error',
            err instanceof Error ? err.message : 'Could not delete product.'
          );
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
            Catalog Management
          </p>
          <h2 className="font-display text-4xl sm:text-5xl text-[var(--ink)] leading-[0.95] mt-1">
            PRODUCTS
          </h2>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ink)] text-white px-5 py-2.5 text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Shoe</span>
        </button>
      </div>

      {/* Products List */}
      <div className="bg-[#FFFFFF] border border-[var(--line)] divide-y divide-[var(--line)]">
        {products.length === 0 ? (
          <div className="p-10 text-center text-sm text-[var(--muted)]">
            No products yet. Click &ldquo;Add New Shoe&rdquo; to publish your first pair.
          </div>
        ) : (
          products.map((product) => {
            const published = product.isPublished !== false;
            const thumb = product.image || product.fallbackImage;
            const productSizes = getProductAvailableSizes(product);

            return (
              <div
                key={product.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-20 h-16 shrink-0 bg-[var(--bg)] border border-[var(--line)] flex items-center justify-center p-1.5 overflow-hidden">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={product.name}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span className="text-[10px] uppercase text-[var(--muted)]">
                        No img
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[var(--ink)] truncate">
                        {product.name}
                      </h3>
                      <span
                        className={`text-[10px] uppercase tracking-[0.1em] px-2 py-0.5 border ${
                          published
                            ? 'border-[#16A34A]/30 bg-[#F0FDF4] text-[#15803D]'
                            : 'border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]'
                        }`}
                      >
                        {published ? 'Published' : 'Unpublished'}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--muted)] mt-0.5 truncate">
                      {product.brand} · {product.condition} · UK{' '}
                      {productSizes.join(', ')}
                    </p>

                    <div className="flex items-baseline gap-2 mt-1 tabular-nums">
                      <span className="text-xs font-semibold text-[var(--ink)]">
                        {formatPkr(getEffectivePrice(product))}
                      </span>
                      {hasActiveDiscount(product) && (
                        <span className="text-[11px] line-through text-[var(--muted)]">
                          {formatPkr(product.price)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={togglingId === product.id}
                    onClick={() => handleTogglePublish(product)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--line)] text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {published ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Unpublish</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Publish</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(product)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--ink)] bg-[var(--ink)] text-white text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteRequest(product)}
                    aria-label={`Delete ${product.name}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#DC2626]/30 text-[#B91C1C] text-xs font-medium hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingId === null ? 'Add new shoe' : 'Edit shoe'}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-2xl bg-[#FFFFFF] border border-[var(--line)] p-6 sm:p-8 my-auto max-h-[92svh] overflow-y-auto">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--line)]">
              <h3 className="font-display text-3xl text-[var(--ink)]">
                {editingId === null ? 'ADD NEW SHOE' : 'EDIT PRODUCT'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="w-9 h-9 border border-[var(--line)] flex items-center justify-center text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-1.5">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Nike Metcon 9"
                    className="w-full h-10 px-3 border border-[var(--line)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-1.5">
                    Brand
                  </label>
                  <input
                    type="text"
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    placeholder="Nike, Adidas, Puma..."
                    className="w-full h-10 px-3 border border-[var(--line)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-1.5">
                    Colorway / Subtitle
                  </label>
                  <input
                    type="text"
                    value={form.subtitle}
                    onChange={(e) =>
                      setForm({ ...form, subtitle: e.target.value })
                    }
                    placeholder="e.g. Grey / Gum Sole"
                    className="w-full h-10 px-3 border border-[var(--line)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-1.5">
                      Condition
                    </label>
                    <input
                      type="text"
                      value={form.condition}
                      onChange={(e) =>
                        setForm({ ...form, condition: e.target.value })
                      }
                      placeholder="9/10"
                      className="w-full h-10 px-3 border border-[var(--line)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-1.5">
                      Badge
                    </label>
                    <select
                      value={form.tag ?? ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          tag:
                            e.target.value === 'Just in' ||
                            e.target.value === 'Last pair'
                              ? e.target.value
                              : null,
                        })
                      }
                      className="w-full h-10 px-3 border border-[var(--line)] bg-[#FFFFFF] text-sm text-[var(--ink)]"
                    >
                      <option value="">None</option>
                      <option value="Just in">Just in</option>
                      <option value="Last pair">Last pair</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-1.5">
                  Product Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Condition details, materials, outsole wear..."
                  className="w-full p-3 border border-[var(--line)] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-1.5">
                    Price (PKR) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.price || ''}
                    onChange={(e) =>
                      setForm({ ...form, price: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 border border-[var(--line)] text-sm text-[var(--ink)] tabular-nums focus:outline-none focus:border-[var(--ink)]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-1.5">
                    Discounted Price (Optional PKR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.discountPrice ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        discountPrice: e.target.value
                          ? Number(e.target.value)
                          : null,
                      })
                    }
                    placeholder="Leave blank for no discount"
                    className="w-full h-10 px-3 border border-[var(--line)] text-sm text-[var(--ink)] tabular-nums focus:outline-none focus:border-[var(--ink)]"
                  />
                </div>
              </div>

              {/* Available UK Sizes */}
              <div>
                <label className="block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-2">
                  Available UK Sizes *
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {sizes.map((s) => {
                    const selected = form.availableSizes.includes(s.ukSize);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleToggleSize(s.ukSize)}
                        className={`px-3 py-1.5 text-xs tabular-nums border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[var(--ink)] text-white border-[var(--ink)] font-semibold'
                            : 'bg-[#FFFFFF] text-[var(--ink)] border-[var(--line)] hover:border-[var(--ink)]'
                        }`}
                      >
                        UK {s.ukSize}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Assign Product Images */}
              <div className="border border-[var(--line)] p-4 bg-[var(--bg)]/50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] font-medium">
                    Product Images (Click to set main image)
                  </span>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFFFF] border border-[var(--ink)] text-xs font-medium text-[var(--ink)] cursor-pointer hover:bg-[var(--ink)] hover:text-white transition-colors">
                    {uploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{uploading ? 'Optimizing...' : 'Upload images'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      multiple
                      onChange={handleFileUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                {form.images.length > 0 && (
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {form.images.map((url) => {
                      const isMain = form.mainImage === url;
                      return (
                        <div
                          key={url}
                          className={`relative aspect-square bg-[#FFFFFF] border p-1 ${
                            isMain
                              ? 'border-[var(--ink)] ring-1 ring-[var(--ink)]'
                              : 'border-[var(--line)]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setForm({ ...form, mainImage: url })}
                            className="w-full h-full cursor-pointer"
                            title="Set as main product image"
                          >
                            <img
                              src={url}
                              alt="Product"
                              className="w-full h-full object-contain"
                            />
                          </button>
                          {isMain && (
                            <span className="absolute top-0.5 left-0.5 bg-[var(--ink)] text-white text-[9px] px-1 uppercase">
                              Main
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => {
                                const nextImgs = prev.images.filter(
                                  (u) => u !== url
                                );
                                return {
                                  ...prev,
                                  images: nextImgs,
                                  mainImage:
                                    prev.mainImage === url
                                      ? nextImgs[0] || ''
                                      : prev.mainImage,
                                };
                              })
                            }
                            aria-label="Remove image from product"
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#FFFFFF] border border-[var(--line)] flex items-center justify-center text-[var(--ink)] hover:text-[#DC2626] cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {storageImages.length > 0 && (
                  <div>
                    <p className="text-[11px] text-[var(--muted)] mb-1.5">
                      Or pick from uploaded library:
                    </p>
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {storageImages.slice(0, 12).map((asset) => {
                        const attached = form.images.includes(asset.publicUrl);
                        return (
                          <button
                            key={asset.path}
                            type="button"
                            onClick={() =>
                              setForm((prev) => {
                                const exists = prev.images.includes(
                                  asset.publicUrl
                                );
                                const nextImgs = exists
                                  ? prev.images
                                  : [...prev.images, asset.publicUrl];
                                return {
                                  ...prev,
                                  images: nextImgs,
                                  mainImage: prev.mainImage || asset.publicUrl,
                                };
                              })
                            }
                            className={`relative w-12 h-12 shrink-0 bg-[#FFFFFF] border p-1 cursor-pointer ${
                              attached
                                ? 'border-[var(--ink)]'
                                : 'border-[var(--line)] opacity-75 hover:opacity-100'
                            }`}
                          >
                            <img
                              src={asset.publicUrl}
                              alt={asset.name}
                              className="w-full h-full object-contain"
                            />
                            {attached && (
                              <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-[var(--ink)] text-white flex items-center justify-center">
                                <Check className="w-2.5 h-2.5" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Publish Switch */}
              <label className="flex items-center gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) =>
                    setForm({ ...form, isPublished: e.target.checked })
                  }
                  className="w-4 h-4 accent-[var(--ink)]"
                />
                <span className="text-sm text-[var(--ink)]">
                  Publish on storefront immediately
                </span>
              </label>

              <div className="pt-4 border-t border-[var(--line)] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 border border-[var(--line)] text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] text-white px-6 py-2.5 text-xs font-medium hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {saving
                      ? 'Saving...'
                      : editingId === null
                        ? 'Save Shoe'
                        : 'Save Changes'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
