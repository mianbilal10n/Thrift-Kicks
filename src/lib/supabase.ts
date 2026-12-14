import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

export const ADMIN_EMAIL = 'thriftkicks@gmail.com';
export const SHOE_IMAGES_BUCKET = 'shoe-images';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

/**
 * Rejects Supabase secret keys ("sb_secret_...") and legacy JWT "service_role"
 * keys so they are never initialized or sent from browser code.
 */
function isForbiddenSecretKey(key: string): boolean {
  if (!key) return false;
  if (key.startsWith('sb_secret_')) return true;

  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(
        base64.length + ((4 - (base64.length % 4)) % 4),
        '='
      );
      const payload = JSON.parse(atob(padded)) as { role?: string };
      if (payload?.role === 'service_role') return true;
    } catch {
      return false;
    }
  }

  return false;
}

function isValidPublicBrowserKey(key: string): boolean {
  if (!key || key.length <= 20) return false;
  if (
    key.includes('YOUR_SUPABASE_ANON_KEY') ||
    key.includes('sb_publishable_YOUR_KEY')
  ) {
    return false;
  }
  if (isForbiddenSecretKey(key)) return false;
  return key.startsWith('sb_publishable_') || key.split('.').length === 3;
}

export const isSecretKeyInBrowserEnv = isForbiddenSecretKey(rawAnonKey);

export const isSupabaseConfigured =
  rawUrl.startsWith('https://') &&
  !rawUrl.includes('YOUR_PROJECT_REF') &&
  isValidPublicBrowserKey(rawAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function isAuthorizedAdminUser(user: User | null | undefined): boolean {
  if (!user || !user.email) return false;
  return user.email.trim().toLowerCase() === ADMIN_EMAIL;
}
