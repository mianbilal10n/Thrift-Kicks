/**
 * ============================================================================
 * THRIFT KICKS — STORE CONFIGURATION & SINGLE SOURCE OF TRUTH
 * ============================================================================
 * EDIT HERE: Update WhatsApp number, Instagram link, product prices, images,
 * and customer testimonials below.
 */

// EDIT HERE: Replace with your real WhatsApp number (country code + number, no + or spaces)
export const WHATSAPP_NUMBER = '923001234567';

// EDIT HERE: Official Instagram handle URL
export const INSTAGRAM_URL = 'https://instagram.com/thriftkicks19';

export interface Product {
  id: number;
  name: string;
  subtitle: string;
  brand: string;
  ukSize: number;
  usSize: number;
  /** Available UK sizes selected in Admin (falls back to [ukSize]) */
  availableSizes?: number[];
  /** EDIT PRICES HERE (in PKR) */
  price: number;
  /** Optional discounted price (in PKR). Displayed when > 0 and < price */
  discountPrice?: number | null;
  condition: string;
  tag: 'Just in' | 'Last pair' | null;
  /**
   * Drop your watermarked photos in /public/shoes/01.png ... 13.png (served at /shoes/01.png).
   * When present, the site crops out the top 35% watermark automatically.
   * When absent, it falls back to `fallbackImage` studio photography.
   */
  image: string;
  fallbackImage: string;
  /** Additional gallery images for a product */
  images?: string[];
  isPublished?: boolean;
  sortOrder?: number;
  viewsCount?: number;
  whatsappClicks?: number;
  notes: string;
}

export interface StoreSize {
  id: number;
  ukSize: number;
  usSize: number;
  sortOrder: number;
}

export interface Testimonial {
  id: string;
  name: string;
  city: string;
  shoeBought: string;
  quote: string;
}

// EDIT PRICES HERE — Each thrifted pair is one-of-one (single UK/USA size only).
export const PRODUCTS: Product[] = [
  {
    id: 1,
    name: 'New Balance 574',
    subtitle: 'Blue / Grey Suede',
    brand: 'New Balance',
    ukSize: 9,
    usSize: 9.5,
    price: 5500, // EDIT PRICE
    condition: '9/10',
    tag: 'Just in',
    image: '/shoes/01.png',
    fallbackImage: '/src/assets/images/shoe_nb_574_blue_grey_1797182270627.jpg',
    notes: 'Classic suede and breathable mesh upper with ENCAP heel support. Clean outsole tread and crisp laces.',
  },
  {
    id: 2,
    name: 'Puma Softride',
    subtitle: 'Black Slip-on Lace',
    brand: 'Puma',
    ukSize: 7,
    usSize: 8,
    price: 3800, // EDIT PRICE
    condition: '9/10',
    tag: 'Last pair',
    image: '/shoes/02.png',
    fallbackImage: '/src/assets/images/shoe_puma_softride_black_1797182270575.jpg',
    notes: 'Lightweight knit bootie construction with sculpted Softride foam cushioning. Built for daily miles and gym sessions.',
  },
  {
    id: 3,
    name: 'New Balance Baseball Trainer',
    subtitle: 'White / Navy Leather',
    brand: 'New Balance',
    ukSize: 11,
    usSize: 11.5,
    price: 5200, // EDIT PRICE
    condition: '9/10',
    tag: null,
    image: '/shoes/03.png',
    fallbackImage: '/src/assets/images/shoe_nb_trainer_white_navy_1797182271129.jpg',
    notes: 'Structured perforated leather upper with high-grip lugged turf outsole. Minimal creasing, zero heel drag.',
  },
  {
    id: 4,
    name: 'Nike Metcon',
    subtitle: 'Grey / Gum Sole',
    brand: 'Nike',
    ukSize: 8.5,
    usSize: 9.5,
    price: 6500, // EDIT PRICE
    condition: '9/10',
    tag: 'Just in',
    image: '/shoes/04.png',
    fallbackImage: '/src/assets/images/shoe_nike_metcon_grey_gum_1797182271839.jpg',
    notes: 'Flat, stable heel platform with abrasion-resistant mesh and wrap-around gum rubber grip for lifting and conditioning.',
  },
  {
    id: 5,
    name: 'Puma Court Classic',
    subtitle: 'White / Red',
    brand: 'Puma',
    ukSize: 7.5,
    usSize: 8.5,
    price: 4200, // EDIT PRICE
    condition: '8.5/10',
    tag: 'Last pair',
    image: '/shoes/05.png',
    fallbackImage: '/src/assets/images/shoe_puma_court_white_red_1797182990760.jpg',
    notes: 'Low-profile heritage court silhouette in clean tumbled leather with crimson heel tab and formstrip detail.',
  },
  {
    id: 6,
    name: 'Brooks Ghost-style Runner',
    subtitle: 'Black / White',
    brand: 'Brooks',
    ukSize: 8,
    usSize: 10,
    price: 6800, // EDIT PRICE
    condition: '9/10',
    tag: 'Just in',
    image: '/shoes/06.png',
    fallbackImage: '/src/assets/images/shoe_brooks_ghost_black_white_1797182270676.jpg',
    notes: 'Plush neutral road runner with engineered air-mesh upper and segmented crash pad for effortless heel-to-toe transitions.',
  },
  {
    id: 7,
    name: 'A-Rock Trail Hiker',
    subtitle: 'Grey / Olive',
    brand: 'A-Rock',
    ukSize: 9.5,
    usSize: 10.5,
    price: 3500, // EDIT PRICE
    condition: '8.5/10',
    tag: null,
    image: '/shoes/07.png',
    fallbackImage: '/src/assets/images/shoe_arock_trail_grey_olive_1797182991480.jpg',
    notes: 'Rugged trail chassis with reinforced toe bumper, olive ripstop quarters, and deep multi-directional traction lugs.',
  },
  {
    id: 8,
    name: 'ASICS Gel Court',
    subtitle: 'Navy / Yellow',
    brand: 'ASICS',
    ukSize: 10,
    usSize: 11,
    price: 5800, // EDIT PRICE
    condition: '9/10',
    tag: null,
    image: '/shoes/08.png',
    fallbackImage: '/src/assets/images/shoe_asics_gel_court_navy_yellow_1797182991682.jpg',
    notes: 'Supportive lateral-stability court shoe featuring visible rearfoot cushioning and high-contrast yellow tiger stripes.',
  },
  {
    id: 9,
    name: 'Adidas Runner',
    subtitle: 'Black / Orange Sole',
    brand: 'Adidas',
    ukSize: 12,
    usSize: 12.5,
    price: 5500, // EDIT PRICE
    condition: '9/10',
    tag: 'Last pair',
    image: '/shoes/09.png',
    fallbackImage: '/src/assets/images/shoe_adidas_runner_black_orange_1797182272127.jpg',
    notes: 'Breathable knit upper locked into a responsive cage over a vibrant burnt-orange cushioned midsole. Rare UK 12.',
  },
  {
    id: 10,
    name: 'ASICS Gel Runner',
    subtitle: 'Navy / White',
    brand: 'ASICS',
    ukSize: 9.5,
    usSize: 10.5,
    price: 5800, // EDIT PRICE
    condition: '9/10',
    tag: 'Just in',
    image: '/shoes/10.png',
    fallbackImage: '/src/assets/images/shoe_asics_gel_runner_navy_white_1797182992378.jpg',
    notes: 'Balanced distance trainer in midnight navy mesh with crisp white midsole foam and structured heel counter.',
  },
  {
    id: 11,
    name: 'Adidas Cloudfoam Slip-on',
    subtitle: 'Black / White',
    brand: 'Adidas',
    ukSize: 5.5,
    usSize: 7,
    price: 3900, // EDIT PRICE
    condition: '9/10',
    tag: 'Last pair',
    image: '/shoes/11.png',
    fallbackImage: '/src/assets/images/shoe_adidas_cloudfoam_black_white_1797182992832.jpg',
    notes: 'Laceless everyday comfort slip-on with elastic midfoot strap and ultra-soft Cloudfoam step-in footbed.',
  },
  {
    id: 12,
    name: 'Puma Retaliate',
    subtitle: 'Triple Black',
    brand: 'Puma',
    ukSize: 9.5,
    usSize: 10.5,
    price: 4500, // EDIT PRICE
    condition: '9/10',
    tag: null,
    image: '/shoes/12.png',
    fallbackImage: '/src/assets/images/shoe_puma_softride_black_1797182270575.jpg',
    notes: 'Burrito-collar construction for a snug midfoot wrap paired with stealth matte-black tooling.',
  },
  {
    id: 13,
    name: 'Champion Sock-Runner',
    subtitle: 'Black High-top',
    brand: 'Champion',
    ukSize: 6.5,
    usSize: 9.5,
    price: 3600, // EDIT PRICE
    condition: '9/10',
    tag: 'Just in',
    image: '/shoes/13.png',
    fallbackImage: '/src/assets/images/shoe_champion_sock_black_hightop_1797182992459.jpg',
    notes: 'Extended rib-knit sock collar for ankle lock-in with pull tabs and sculpted lightweight street sole.',
  },
];

// EDIT HERE: Add verified buyer quotes once received. Leave empty [] to show the "Be our first review" CTA card.
export const TESTIMONIALS: Testimonial[] = [];

export interface SizeGuideRow {
  uk: number;
  usMen: number;
  usWomen: number;
  eu: number;
  cm: number;
}

export const SIZE_GUIDE_ROWS: SizeGuideRow[] = [
  { uk: 5, usMen: 6, usWomen: 7.5, eu: 38, cm: 23.7 },
  { uk: 5.5, usMen: 6.5, usWomen: 8, eu: 38.5, cm: 24.1 },
  { uk: 6, usMen: 7, usWomen: 8.5, eu: 39.5, cm: 24.6 },
  { uk: 6.5, usMen: 7.5, usWomen: 9, eu: 40, cm: 25.0 },
  { uk: 7, usMen: 8, usWomen: 9.5, eu: 40.5, cm: 25.4 },
  { uk: 7.5, usMen: 8.5, usWomen: 10, eu: 41.5, cm: 25.8 },
  { uk: 8, usMen: 9, usWomen: 10.5, eu: 42, cm: 26.2 },
  { uk: 8.5, usMen: 9.5, usWomen: 11, eu: 42.5, cm: 26.7 },
  { uk: 9, usMen: 10, usWomen: 11.5, eu: 43, cm: 27.1 },
  { uk: 9.5, usMen: 10.5, usWomen: 12, eu: 44, cm: 27.5 },
  { uk: 10, usMen: 11, usWomen: 12.5, eu: 44.5, cm: 27.9 },
  { uk: 10.5, usMen: 11.5, usWomen: 13, eu: 45, cm: 28.4 },
  { uk: 11, usMen: 12, usWomen: 13.5, eu: 45.5, cm: 28.8 },
  { uk: 11.5, usMen: 12.5, usWomen: 14, eu: 46, cm: 29.2 },
  { uk: 12, usMen: 13, usWomen: 14.5, eu: 47, cm: 29.6 },
  { uk: 12.5, usMen: 13.5, usWomen: 15, eu: 47.5, cm: 30.0 },
  { uk: 13, usMen: 14, usWomen: 15.5, eu: 48, cm: 30.5 },
];

export function ukToUsa(uk: number): number {
  const match = SIZE_GUIDE_ROWS.find((r) => r.uk === uk);
  return match ? match.usMen : Number((uk + 1).toFixed(1));
}

export function ukToEu(uk: number): number {
  const match = SIZE_GUIDE_ROWS.find((r) => r.uk === uk);
  return match ? match.eu : Math.round(uk + 34);
}

export function formatPkr(amount: number): string {
  return `PKR ${amount.toLocaleString('en-PK')}`;
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function getEffectivePrice(product: Product): number {
  if (
    product.discountPrice != null &&
    product.discountPrice > 0 &&
    product.discountPrice < product.price
  ) {
    return product.discountPrice;
  }
  return product.price;
}

export function hasActiveDiscount(product: Product): boolean {
  return (
    product.discountPrice != null &&
    product.discountPrice > 0 &&
    product.discountPrice < product.price
  );
}

export function getProductAvailableSizes(product: Product): number[] {
  if (product.availableSizes && product.availableSizes.length > 0) {
    return [...product.availableSizes].sort((a, b) => a - b);
  }
  return [product.ukSize];
}

export function buildOrderMessage(
  product: Product,
  chosenUkSize?: number
): string {
  const uk = chosenUkSize ?? product.ukSize;
  const usa = uk === product.ukSize ? product.usSize : ukToUsa(uk);
  const price = getEffectivePrice(product);
  return `Hi Thrift Kicks! I want to order: ${product.name}, Size UK ${uk} / USA ${usa}, ${formatPkr(price)}. Is it available?`;
}

export function getSelectedProductSizes(
  product: Product,
  storeSizes?: StoreSize[]
): Array<{ uk: number; us: number }> {
  const available = getProductAvailableSizes(product);
  return available.map((uk) => {
    const fromStore = storeSizes?.find((s) => s.ukSize === uk);
    return {
      uk,
      us: fromStore
        ? fromStore.usSize
        : uk === product.ukSize
          ? product.usSize
          : ukToUsa(uk),
    };
  });
}

export function getSizeGridForProduct(product: Product): Array<{
  uk: number;
  us: number;
  available: boolean;
}> {
  const availableList = getProductAvailableSizes(product);
  const availableSet = new Set(availableList);
  const base = [6, 7, 8, 9, 10, 11, 12, 13];
  const slots = new Set<number>(base);

  for (const size of availableList) {
    if (!slots.has(size)) {
      let nearest = base[0];
      let minDiff = Math.abs(size - nearest);
      for (const val of base) {
        const diff = Math.abs(size - val);
        if (diff < minDiff) {
          minDiff = diff;
          nearest = val;
        }
      }
      if (!availableSet.has(nearest)) {
        slots.delete(nearest);
      }
      slots.add(size);
    }
  }

  return Array.from(slots)
    .sort((a, b) => a - b)
    .slice(0, 8)
    .map((uk) => ({
      uk,
      us: uk === product.ukSize ? product.usSize : ukToUsa(uk),
      available: availableSet.has(uk),
    }));
}

