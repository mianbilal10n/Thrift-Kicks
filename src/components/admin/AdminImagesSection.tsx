import React, { useMemo, useState } from 'react';
import {
  Check,
  ImagePlus,
  Loader2,
  RefreshCw,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { Product } from '../../data/storeConfig';
import {
  StorageImageAsset,
  deleteStorageImageByPathOrUrl,
  updateProductInSupabase,
  uploadOptimizedShoeImage,
} from '../../lib/storeService';

interface AdminImagesSectionProps {
  products: Product[];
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

export const AdminImagesSection: React.FC<AdminImagesSectionProps> = ({
  products,
  storageImages,
  onRefresh,
  onNotify,
  onConfirm,
}) => {
  const [selectedProductId, setSelectedProductId] = useState<number | null>(
    () => products[0]?.id ?? null
  );
  const [uploading, setUploading] = useState(false);
  const [replacingUrl, setReplacingUrl] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? products[0] ?? null,
    [products, selectedProductId]
  );

  const productImages = useMemo(() => {
    if (!selectedProduct) return [];
    const list: string[] = [];
    if (selectedProduct.image) list.push(selectedProduct.image);
    if (selectedProduct.images) {
      for (const url of selectedProduct.images) {
        if (url && !list.includes(url)) list.push(url);
      }
    }
    return list;
  }, [selectedProduct]);

  const handleUploadToProduct = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !selectedProduct) return;

    setUploading(true);
    try {
      const addedUrls: string[] = [];
      let totalSavedPct = 0;

      for (const file of Array.from(files)) {
        const res = await uploadOptimizedShoeImage(file);
        addedUrls.push(res.publicUrl);
        totalSavedPct += res.savedPercent;
      }

      const nextImages = Array.from(new Set([...productImages, ...addedUrls]));
      const nextMain = selectedProduct.image || addedUrls[0] || '';

      await updateProductInSupabase(selectedProduct.id, {
        mainImage: nextMain,
        images: nextImages,
      });

      const avgSaved = Math.round(totalSavedPct / addedUrls.length);
      onNotify(
        'success',
        `Uploaded ${addedUrls.length} optimized ${
          addedUrls.length === 1 ? 'image' : 'images'
        } (${avgSaved}% smaller) to ${selectedProduct.name}.`
      );
      await onRefresh();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Image upload failed.'
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleReplaceImage = async (
    oldUrl: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !selectedProduct) return;

    setReplacingUrl(oldUrl);
    try {
      const uploaded = await uploadOptimizedShoeImage(file);
      const nextImages = productImages.map((u) =>
        u === oldUrl ? uploaded.publicUrl : u
      );
      const nextMain =
        selectedProduct.image === oldUrl
          ? uploaded.publicUrl
          : selectedProduct.image || nextImages[0] || '';

      await updateProductInSupabase(selectedProduct.id, {
        mainImage: nextMain,
        images: nextImages,
      });

      await deleteStorageImageByPathOrUrl(oldUrl).catch(() => {});

      onNotify(
        'success',
        `Replaced image for ${selectedProduct.name} (${uploaded.savedPercent}% compressed).`
      );
      await onRefresh();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Could not replace image.'
      );
    } finally {
      setReplacingUrl(null);
      e.target.value = '';
    }
  };

  const handleSetMainImage = async (url: string) => {
    if (!selectedProduct) return;
    setBusyAction(`main-${url}`);
    try {
      const nextImages = [url, ...productImages.filter((u) => u !== url)];
      await updateProductInSupabase(selectedProduct.id, {
        mainImage: url,
        images: nextImages,
      });
      onNotify('success', `Updated main image for ${selectedProduct.name}.`);
      await onRefresh();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Failed to update main image.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleAttachExistingAsset = async (assetUrl: string) => {
    if (!selectedProduct) return;
    if (productImages.includes(assetUrl)) return;

    setBusyAction(`attach-${assetUrl}`);
    try {
      const nextImages = [...productImages, assetUrl];
      await updateProductInSupabase(selectedProduct.id, {
        mainImage: selectedProduct.image || assetUrl,
        images: nextImages,
      });
      onNotify('success', `Added image to ${selectedProduct.name}.`);
      await onRefresh();
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Could not attach image.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleRemoveImageFromProduct = (url: string) => {
    if (!selectedProduct) return;
    onConfirm({
      title: 'Delete Product Image',
      message: `Remove this image from "${selectedProduct.name}"? If uploaded to Supabase Storage, it will also be deleted from storage when not used by other shoes.`,
      confirmLabel: 'Delete Image',
      onConfirm: async () => {
        try {
          const nextImages = productImages.filter((u) => u !== url);
          const nextMain =
            selectedProduct.image === url
              ? nextImages[0] || ''
              : selectedProduct.image;

          await updateProductInSupabase(selectedProduct.id, {
            mainImage: nextMain,
            images: nextImages,
          });

          const stillUsedElsewhere = products.some(
            (p) =>
              p.id !== selectedProduct.id &&
              (p.image === url || p.images?.includes(url))
          );
          if (!stillUsedElsewhere) {
            await deleteStorageImageByPathOrUrl(url).catch(() => {});
          }

          onNotify('success', 'Image deleted.');
          await onRefresh();
        } catch (err) {
          onNotify(
            'error',
            err instanceof Error ? err.message : 'Could not delete image.'
          );
        }
      },
    });
  };

  const handleDeleteStorageAsset = (asset: StorageImageAsset) => {
    onConfirm({
      title: 'Delete Storage File',
      message: `Delete "${asset.name}" permanently from Supabase Storage? Any product using it will lose this photo.`,
      confirmLabel: 'Delete File',
      onConfirm: async () => {
        try {
          await deleteStorageImageByPathOrUrl(asset.path);

          const affected = products.filter(
            (p) =>
              p.image === asset.publicUrl ||
              p.images?.includes(asset.publicUrl)
          );
          for (const p of affected) {
            const nextImages = (p.images ?? []).filter(
              (u) => u !== asset.publicUrl
            );
            const nextMain =
              p.image === asset.publicUrl ? nextImages[0] || '' : p.image;
            await updateProductInSupabase(p.id, {
              mainImage: nextMain,
              images: nextImages,
            });
          }

          onNotify('success', `Removed ${asset.name} from Supabase Storage.`);
          await onRefresh();
        } catch (err) {
          onNotify(
            'error',
            err instanceof Error ? err.message : 'Failed to delete storage image.'
          );
        }
      },
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--muted)]">
          Supabase Storage &amp; Optimization
        </p>
        <h2 className="font-display text-4xl sm:text-5xl text-[var(--ink)] leading-[0.95] mt-1">
          PRODUCT IMAGES
        </h2>
        <p className="text-xs text-[var(--muted)] mt-1.5">
          All uploaded shoe photos are automatically resized and compressed to WebP before saving to Supabase Storage.
        </p>
      </div>

      {/* Product Selector + Upload Bar */}
      <div className="bg-[#FFFFFF] border border-[var(--line)] p-5 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="w-full md:max-w-sm">
          <label
            htmlFor="image-product-select"
            className="block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-1.5"
          >
            Select Product
          </label>
          <select
            id="image-product-select"
            value={selectedProduct?.id ?? ''}
            onChange={(e) => setSelectedProductId(Number(e.target.value))}
            className="w-full h-11 px-3.5 border border-[var(--line)] bg-[#FFFFFF] text-sm font-medium text-[var(--ink)]"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({(p.images?.length || (p.image ? 1 : 0))} images)
              </option>
            ))}
          </select>
        </div>

        <label className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--ink)] text-white px-5 py-3 text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer shrink-0">
          {uploading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Upload className="w-4 h-4" />
          )}
          <span>
            {uploading
              ? 'Optimizing & uploading...'
              : 'Upload Images to Selected Shoe'}
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            multiple
            disabled={!selectedProduct || uploading}
            onChange={handleUploadToProduct}
            className="sr-only"
          />
        </label>
      </div>

      {/* Selected Product Gallery Grid */}
      {selectedProduct && (
        <div className="bg-[#FFFFFF] border border-[var(--line)] p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h3 className="text-sm font-semibold uppercase tracking-[0.06em] text-[var(--ink)]">
              {selectedProduct.name} — Assigned Images ({productImages.length})
            </h3>
            <span className="text-xs text-[var(--muted)]">
              Main image shows in shop cards &amp; gallery
            </span>
          </div>

          {productImages.length === 0 ? (
            <div className="py-12 border border-dashed border-[var(--line)] text-center text-sm text-[var(--muted)]">
              No images assigned to this shoe yet. Upload new images above or attach from your library below.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {productImages.map((url, idx) => {
                const isMain = selectedProduct.image === url;
                const isReplacing = replacingUrl === url;

                return (
                  <div
                    key={`${url}-${idx}`}
                    className={`border p-4 flex flex-col justify-between gap-3 ${
                      isMain
                        ? 'border-[var(--ink)] bg-[var(--bg)]/40'
                        : 'border-[var(--line)] bg-[#FFFFFF]'
                    }`}
                  >
                    <div className="relative aspect-[4/3] bg-[#FFFFFF] border border-[var(--line)] flex items-center justify-center p-2">
                      <img
                        src={url}
                        alt={`${selectedProduct.name} view ${idx + 1}`}
                        className="w-full h-full object-contain"
                      />
                      {isMain && (
                        <span className="absolute top-2 left-2 inline-flex items-center gap-1 bg-[var(--ink)] text-white text-[10px] uppercase tracking-[0.1em] px-2 py-0.5">
                          <Star className="w-3 h-3 fill-current" />
                          Main Image
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!isMain && (
                        <button
                          type="button"
                          disabled={busyAction === `main-${url}`}
                          onClick={() => handleSetMainImage(url)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[var(--ink)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--ink)] hover:text-white transition-colors cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5" />
                          <span>Set Main</span>
                        </button>
                      )}

                      <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[var(--line)] text-xs font-medium text-[var(--ink)] hover:border-[var(--ink)] transition-colors cursor-pointer">
                        {isReplacing ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3.5 h-3.5" />
                        )}
                        <span>{isReplacing ? 'Replacing...' : 'Replace'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          disabled={isReplacing}
                          onChange={(e) => handleReplaceImage(url, e)}
                          className="sr-only"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => handleRemoveImageFromProduct(url)}
                        aria-label="Delete image"
                        className="px-3 py-2 border border-[#DC2626]/30 text-[#B91C1C] text-xs font-medium hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Supabase Storage Uploaded Library */}
      <div className="bg-[#FFFFFF] border border-[var(--line)] p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.06em] text-[var(--ink)]">
              Uploaded Storage Library ({storageImages.length})
            </h3>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Images stored in Supabase Storage bucket &ldquo;shoe-images&rdquo;
            </p>
          </div>
        </div>

        {storageImages.length === 0 ? (
          <p className="text-sm text-[var(--muted)] py-8 text-center">
            No custom images uploaded to Supabase Storage yet.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
            {storageImages.map((asset) => {
              const attached = productImages.includes(asset.publicUrl);
              return (
                <div
                  key={asset.path}
                  className="border border-[var(--line)] p-3 flex flex-col justify-between gap-2.5 bg-[var(--bg)]/30"
                >
                  <div className="aspect-square bg-[#FFFFFF] border border-[var(--line)] flex items-center justify-center p-2">
                    <img
                      src={asset.publicUrl}
                      alt={asset.name}
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <p className="text-[11px] text-[var(--muted)] truncate">
                    {asset.name}
                  </p>

                  <div className="flex items-center gap-1.5">
                    {selectedProduct && (
                      <button
                        type="button"
                        disabled={
                          attached || busyAction === `attach-${asset.publicUrl}`
                        }
                        onClick={() =>
                          handleAttachExistingAsset(asset.publicUrl)
                        }
                        className={`flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] font-medium border transition-colors ${
                          attached
                            ? 'bg-[var(--ink)] text-white border-[var(--ink)] cursor-default'
                            : 'bg-[#FFFFFF] text-[var(--ink)] border-[var(--line)] hover:border-[var(--ink)] cursor-pointer'
                        }`}
                      >
                        {attached ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <ImagePlus className="w-3 h-3" />
                            <span>Add</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDeleteStorageAsset(asset)}
                      aria-label={`Delete ${asset.name}`}
                      className="p-1.5 border border-[#DC2626]/30 text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
