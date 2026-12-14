import {
  PRODUCTS,
  Product,
  SIZE_GUIDE_ROWS,
  StoreSize,
  ukToUsa,
} from '../data/storeConfig';
import { optimizeShoeImageFile } from './imageOptimizer';
import {
  SHOE_IMAGES_BUCKET,
  isSupabaseConfigured,
  supabase,
} from './supabase';

export interface ProductDbRow {
  id: number;
  name: string;
  subtitle: string;
  brand: string;
  description: string;
  condition: string;
  tag: 'Just in' | 'Last pair' | null;
  price: number;
  discount_price: number | null;
  uk_size: number;
  us_size: number;
  available_sizes: number[] | null;
  main_image: string;
  fallback_image: string;
  images: string[] | null;
  is_published: boolean;
  sort_order: number;
  views_count: number;
  whatsapp_clicks: number;
}

export interface ProductEventRow {
  id: number;
  product_id: number | null;
  event_type: 'view' | 'whatsapp_click';
  created_at: string;
}

export interface StorageImageAsset {
  name: string;
  path: string;
  publicUrl: string;
  createdAt: string | null;
  sizeBytes: number | null;
}

export interface AdminDashboardData {
  products: Product[];
  sizes: StoreSize[];
  totalSiteWhatsappClicks: number;
  events: ProductEventRow[];
}

export const FALLBACK_STORE_SIZES: StoreSize[] = SIZE_GUIDE_ROWS.map((row, idx) => ({
  id: idx + 1,
  ukSize: row.uk,
  usSize: row.usMen,
  sortOrder: idx + 1,
}));

function mapRowToProduct(row: ProductDbRow): Product {
  const cleanSizes =
    row.available_sizes && row.available_sizes.length > 0
      ? row.available_sizes.map(Number).sort((a, b) => a - b)
      : [Number(row.uk_size)];

  const primaryUk = cleanSizes.includes(Number(row.uk_size))
    ? Number(row.uk_size)
    : cleanSizes[0];

  const mainImage = (row.main_image || '').trim();
  const gallery = Array.isArray(row.images)
    ? row.images.filter((url) => typeof url === 'string' && url.trim().length > 0)
    : [];
  const mergedImages =
    mainImage && !gallery.includes(mainImage)
      ? [mainImage, ...gallery]
      : gallery.length > 0
        ? gallery
        : mainImage
          ? [mainImage]
          : [];

  return {
    id: Number(row.id),
    name: row.name,
    subtitle: row.subtitle || '',
    brand: row.brand || 'Nike',
    ukSize: primaryUk,
    usSize: Number(row.us_size) || ukToUsa(primaryUk),
    availableSizes: cleanSizes,
    price: Number(row.price),
    discountPrice:
      row.discount_price != null && Number(row.discount_price) > 0
        ? Number(row.discount_price)
        : null,
    condition: row.condition || '9/10',
    tag:
      row.tag === 'Just in' || row.tag === 'Last pair' ? row.tag : null,
    image: mainImage,
    fallbackImage: row.fallback_image || mainImage,
    images: mergedImages,
    isPublished: row.is_published !== false,
    sortOrder: Number(row.sort_order ?? row.id),
    viewsCount: Number(row.views_count ?? 0),
    whatsappClicks: Number(row.whatsapp_clicks ?? 0),
    notes: row.description || '',
  };
}

export async function fetchPublicCatalog(): Promise<{
  products: Product[];
  sizes: StoreSize[];
  fromSupabase: boolean;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      products: PRODUCTS.filter((p) => p.isPublished !== false),
      sizes: FALLBACK_STORE_SIZES,
      fromSupabase: false,
    };
  }

  try {
    const [prodRes, sizeRes] = await Promise.all([
      supabase
        .from('products')
        .select('*')
        .eq('is_published', true)
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true }),
      supabase
        .from('sizes')
        .select('*')
        .order('uk_size', { ascending: true }),
    ]);

    if (prodRes.error) throw prodRes.error;

    const mappedProducts = (prodRes.data as ProductDbRow[]).map(mapRowToProduct);
    const mappedSizes =
      !sizeRes.error && Array.isArray(sizeRes.data) && sizeRes.data.length > 0
        ? sizeRes.data.map((s) => ({
            id: Number(s.id),
            ukSize: Number(s.uk_size),
            usSize: Number(s.us_size),
            sortOrder: Number(s.sort_order ?? 0),
          }))
        : FALLBACK_STORE_SIZES;

    return {
      products: mappedProducts.length > 0 ? mappedProducts : PRODUCTS,
      sizes: mappedSizes,
      fromSupabase: true,
    };
  } catch {
    return {
      products: PRODUCTS.filter((p) => p.isPublished !== false),
      sizes: FALLBACK_STORE_SIZES,
      fromSupabase: false,
    };
  }
}

export async function fetchAdminDashboardData(): Promise<AdminDashboardData> {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }

  const fourteenDaysAgo = new Date(Date.now() - 14 * 86400_000).toISOString();

  const [prodRes, sizeRes, metricsRes, eventsRes] = await Promise.all([
    supabase
      .from('products')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true }),
    supabase.from('sizes').select('*').order('uk_size', { ascending: true }),
    supabase.from('site_metrics').select('total_whatsapp_clicks').eq('id', 1).maybeSingle(),
    supabase
      .from('product_events')
      .select('id, product_id, event_type, created_at')
      .gte('created_at', fourteenDaysAgo)
      .order('created_at', { ascending: true }),
  ]);

  if (prodRes.error) throw new Error(prodRes.error.message);
  if (sizeRes.error) throw new Error(sizeRes.error.message);

  const products = ((prodRes.data ?? []) as ProductDbRow[]).map(mapRowToProduct);
  const sizes: StoreSize[] = ((sizeRes.data ?? []) as Array<{
    id: number;
    uk_size: number;
    us_size: number;
    sort_order: number;
  }>).map((s) => ({
    id: Number(s.id),
    ukSize: Number(s.uk_size),
    usSize: Number(s.us_size),
    sortOrder: Number(s.sort_order ?? 0),
  }));

  const events = (eventsRes.data ?? []) as ProductEventRow[];
  const productWhatsappSum = products.reduce(
    (sum, item) => sum + (item.whatsappClicks ?? 0),
    0
  );
  const siteMetricClicks = Number(metricsRes.data?.total_whatsapp_clicks ?? 0);

  return {
    products,
    sizes,
    totalSiteWhatsappClicks: Math.max(siteMetricClicks, productWhatsappSum),
    events,
  };
}

export interface ProductWriteInput {
  name: string;
  subtitle: string;
  brand: string;
  description: string;
  condition: string;
  tag: 'Just in' | 'Last pair' | null;
  price: number;
  discountPrice: number | null;
  availableSizes: number[];
  mainImage: string;
  images: string[];
  isPublished: boolean;
}

export async function createProductInSupabase(
  input: ProductWriteInput
): Promise<Product> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const sizes =
    input.availableSizes.length > 0
      ? [...input.availableSizes].sort((a, b) => a - b)
      : [8];
  const primaryUk = sizes[0];
  const mergedImages =
    input.mainImage && !input.images.includes(input.mainImage)
      ? [input.mainImage, ...input.images]
      : input.images;

  const { data, error } = await supabase
    .from('products')
    .insert({
      name: input.name.trim(),
      subtitle: input.subtitle.trim(),
      brand: input.brand.trim(),
      description: input.description.trim(),
      condition: input.condition.trim() || '9/10',
      tag: input.tag,
      price: Math.round(input.price),
      discount_price:
        input.discountPrice && input.discountPrice > 0 && input.discountPrice < input.price
          ? Math.round(input.discountPrice)
          : null,
      uk_size: primaryUk,
      us_size: ukToUsa(primaryUk),
      available_sizes: sizes,
      main_image: input.mainImage.trim(),
      fallback_image: input.mainImage.trim(),
      images: mergedImages,
      is_published: input.isPublished,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return mapRowToProduct(data as ProductDbRow);
}

export async function updateProductInSupabase(
  id: number,
  patch: Partial<ProductWriteInput>
): Promise<Product> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const dbPatch: Record<string, unknown> = {};
  if (patch.name !== undefined) dbPatch.name = patch.name.trim();
  if (patch.subtitle !== undefined) dbPatch.subtitle = patch.subtitle.trim();
  if (patch.brand !== undefined) dbPatch.brand = patch.brand.trim();
  if (patch.description !== undefined) dbPatch.description = patch.description.trim();
  if (patch.condition !== undefined) dbPatch.condition = patch.condition.trim();
  if (patch.tag !== undefined) dbPatch.tag = patch.tag;
  if (patch.price !== undefined) dbPatch.price = Math.round(patch.price);
  if (patch.discountPrice !== undefined) {
    dbPatch.discount_price =
      patch.discountPrice !== null && patch.discountPrice > 0
        ? Math.round(patch.discountPrice)
        : null;
  }
  if (patch.availableSizes !== undefined) {
    const clean =
      patch.availableSizes.length > 0
        ? [...patch.availableSizes].sort((a, b) => a - b)
        : [8];
    dbPatch.available_sizes = clean;
    dbPatch.uk_size = clean[0];
    dbPatch.us_size = ukToUsa(clean[0]);
  }
  if (patch.mainImage !== undefined) {
    dbPatch.main_image = patch.mainImage.trim();
    dbPatch.fallback_image = patch.mainImage.trim();
  }
  if (patch.images !== undefined) dbPatch.images = patch.images;
  if (patch.isPublished !== undefined) dbPatch.is_published = patch.isPublished;

  const { data, error } = await supabase
    .from('products')
    .update(dbPatch)
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return mapRowToProduct(data as ProductDbRow);
}

export async function deleteProductInSupabase(id: number): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function uploadOptimizedShoeImage(file: File): Promise<{
  publicUrl: string;
  path: string;
  savedPercent: number;
}> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const optimized = await optimizeShoeImageFile(file);
  const safeSlug = file.name
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'shoe';

  const filePath = `shoes/${Date.now()}-${safeSlug}.${optimized.extension}`;

  const { error: uploadError } = await supabase.storage
    .from(SHOE_IMAGES_BUCKET)
    .upload(filePath, optimized.blob, {
      contentType: optimized.contentType,
      cacheControl: '31536000',
      upsert: false,
    });

  if (uploadError) throw new Error(uploadError.message);

  const { data: urlData } = supabase.storage
    .from(SHOE_IMAGES_BUCKET)
    .getPublicUrl(filePath);

  const savedPercent = Math.max(
    0,
    Math.round((1 - optimized.optimizedBytes / Math.max(1, optimized.originalBytes)) * 100)
  );

  return {
    publicUrl: urlData.publicUrl,
    path: filePath,
    savedPercent,
  };
}

export async function listStorageShoeImages(): Promise<StorageImageAsset[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.storage
    .from(SHOE_IMAGES_BUCKET)
    .list('shoes', {
      limit: 200,
      sortBy: { column: 'created_at', order: 'desc' },
    });

  if (error || !data) return [];

  return data
    .filter((obj) => obj.name && !obj.name.startsWith('.'))
    .map((obj) => {
      const path = `shoes/${obj.name}`;
      const { data: urlData } = supabase!.storage
        .from(SHOE_IMAGES_BUCKET)
        .getPublicUrl(path);
      return {
        name: obj.name,
        path,
        publicUrl: urlData.publicUrl,
        createdAt: obj.created_at ?? null,
        sizeBytes:
          typeof obj.metadata?.size === 'number' ? obj.metadata.size : null,
      };
    });
}

export async function deleteStorageImageByPathOrUrl(
  pathOrUrl: string
): Promise<void> {
  if (!supabase) return;
  let storagePath = pathOrUrl;

  const marker = `/storage/v1/object/public/${SHOE_IMAGES_BUCKET}/`;
  const idx = pathOrUrl.indexOf(marker);
  if (idx !== -1) {
    storagePath = decodeURIComponent(pathOrUrl.slice(idx + marker.length));
  } else if (pathOrUrl.startsWith('/') || pathOrUrl.startsWith('http')) {
    // External / bundled static image, not in Supabase Storage bucket
    return;
  }

  if (!storagePath || storagePath.includes('..')) return;
  const { error } = await supabase.storage
    .from(SHOE_IMAGES_BUCKET)
    .remove([storagePath]);
  if (error) throw new Error(error.message);
}

export async function addSizeInSupabase(
  ukSize: number,
  usSize: number
): Promise<StoreSize> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('sizes')
    .insert({
      uk_size: ukSize,
      us_size: usSize,
      sort_order: Math.round(ukSize * 10),
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return {
    id: Number(data.id),
    ukSize: Number(data.uk_size),
    usSize: Number(data.us_size),
    sortOrder: Number(data.sort_order ?? 0),
  };
}

export async function deleteSizeInSupabase(id: number): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('sizes').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
