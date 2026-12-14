export interface OptimizedImageResult {
  blob: Blob;
  extension: 'webp' | 'jpg';
  contentType: 'image/webp' | 'image/jpeg';
  width: number;
  height: number;
  originalBytes: number;
  optimizedBytes: number;
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const MAX_RAW_BYTES = 12 * 1024 * 1024;
const MAX_DIMENSION = 1400;

/**
 * Resizes and compresses uploaded shoe photography in-browser into lightweight WebP
 * (or JPEG fallback) prior to Supabase Storage upload for rapid storefront loading.
 */
export async function optimizeShoeImageFile(
  file: File
): Promise<OptimizedImageResult> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error('Please upload a JPG, PNG, WebP, or AVIF image.');
  }
  if (file.size > MAX_RAW_BYTES) {
    throw new Error('Image file must be under 12 MB.');
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode selected image.'));
      el.src = bitmapUrl;
    });

    const scale = Math.min(
      1,
      MAX_DIMENSION / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
    );
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas optimization is unavailable in this browser.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    const webpBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', 0.84)
    );

    if (webpBlob && webpBlob.size > 0) {
      return {
        blob: webpBlob,
        extension: 'webp',
        contentType: 'image/webp',
        width,
        height,
        originalBytes: file.size,
        optimizedBytes: webpBlob.size,
      };
    }

    const jpegBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.85)
    );
    if (!jpegBlob) {
      throw new Error('Failed to optimize image.');
    }

    return {
      blob: jpegBlob,
      extension: 'jpg',
      contentType: 'image/jpeg',
      width,
      height,
      originalBytes: file.size,
      optimizedBytes: jpegBlob.size,
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
