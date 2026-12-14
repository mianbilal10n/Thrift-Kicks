import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import {
  ADMIN_EMAIL,
  isAuthorizedAdminUser,
  isSecretKeyInBrowserEnv,
  isSupabaseConfigured,
  supabase,
} from '../../lib/supabase';
import { SneakerCircleIcon, ThriftKicksWordmark } from '../BrandMarks';

interface AdminLoginPageProps {
  onSuccess: () => void;
  onBackToStore: () => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({
  onSuccess,
  onBackToStore,
}) => {
  const [email, setEmail] = useState(ADMIN_EMAIL);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (isSecretKeyInBrowserEnv) {
      setErrorMsg(
        'A Supabase secret API key was set in VITE_SUPABASE_ANON_KEY and has been blocked. Replace it with your Supabase Publishable Key (sb_publishable_...) or legacy anon public key.'
      );
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg(
        'Supabase is not configured yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (publishable/anon key) in your environment variables.'
      );
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail !== ADMIN_EMAIL) {
      setErrorMsg(
        `Only the authorized store admin (${ADMIN_EMAIL}) can access the admin panel.`
      );
      return;
    }

    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) {
        setErrorMsg(error.message || 'Invalid email or password.');
        return;
      }

      if (!isAuthorizedAdminUser(data.user)) {
        await supabase.auth.signOut();
        setErrorMsg('Access denied. Unauthorized account.');
        return;
      }

      onSuccess();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to sign in right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-[100svh] w-full flex flex-col justify-between px-5 py-8 md:px-12"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--ink)' }}
    >
      <div className="w-full max-w-[1200px] mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.12em] font-medium text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to store</span>
        </button>

        <div className="inline-flex items-center gap-2">
          <SneakerCircleIcon size={26} />
          <ThriftKicksWordmark className="text-[26px]" />
        </div>
      </div>

      <div className="w-full max-w-[440px] mx-auto my-auto py-10">
        <div className="bg-[#FFFFFF] border border-[var(--line)] p-7 sm:p-10 shadow-xs">
          <div className="flex items-center gap-2.5 text-[11px] uppercase tracking-[0.14em] text-[var(--muted)] mb-3">
            <Lock className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Protected Store Admin</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl leading-[0.95] text-[var(--ink)]">
            ADMIN LOGIN
          </h1>
          <p className="mt-2.5 text-sm text-[var(--muted)] leading-relaxed">
            Sign in with your Supabase admin credentials to manage products, images, pricing, and sizes.
          </p>

          {isSecretKeyInBrowserEnv ? (
            <div
              role="alert"
              className="mt-5 p-4 border border-[#DC2626]/35 bg-[#FEF2F2] text-xs text-[#991B1B] leading-relaxed"
            >
              <p className="font-semibold uppercase tracking-[0.08em] mb-1">
                Secret key blocked in browser
              </p>
              <p>
                <code>VITE_SUPABASE_ANON_KEY</code> currently contains a Supabase secret key (<code>sb_secret_...</code> or <code>service_role</code>), which is forbidden in browser code. In Cloudflare Pages, replace it with your Supabase <strong>Publishable Key</strong> (<code>sb_publishable_...</code>) or legacy <strong>anon public</strong> key and redeploy.
              </p>
            </div>
          ) : (
            !isSupabaseConfigured && (
              <div
                role="status"
                className="mt-5 p-4 border border-[#E6B8A2] bg-[#FFF7F3] text-xs text-[var(--ink)] leading-relaxed"
              >
                <p className="font-semibold uppercase tracking-[0.08em] mb-1">
                  Supabase connection required
                </p>
                <p className="text-[var(--muted)]">
                  Set <code className="text-[var(--ink)]">VITE_SUPABASE_URL</code> and{' '}
                  <code className="text-[var(--ink)]">VITE_SUPABASE_ANON_KEY</code>{' '}
                  (your Supabase Publishable Key <code className="text-[var(--ink)]">sb_publishable_...</code> or legacy anon public key), run{' '}
                  <code className="text-[var(--ink)]">supabase/schema.sql</code>, and create{' '}
                  <code className="text-[var(--ink)]">{ADMIN_EMAIL}</code> in Supabase Authentication.
                </p>
              </div>
            )
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mt-5 p-3.5 border border-[#DC2626]/30 bg-[#FEF2F2] text-xs text-[#991B1B] leading-relaxed"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-1.5 font-medium"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={ADMIN_EMAIL}
                className="w-full h-11 px-3.5 border border-[var(--line)] bg-[#FFFFFF] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-[11px] uppercase tracking-[0.12em] text-[var(--muted)] mb-1.5 font-medium"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full h-11 pl-3.5 pr-11 border border-[var(--line)] bg-[#FFFFFF] text-sm text-[var(--ink)] focus:outline-none focus:border-[var(--ink)] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !isSupabaseConfigured}
              className="w-full h-12 rounded-full bg-[var(--ink)] text-white text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed mt-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign in to Admin Panel</span>
              )}
            </button>
          </form>
        </div>
      </div>

      <div className="w-full max-w-[1200px] mx-auto text-center text-[11px] uppercase tracking-[0.12em] text-[var(--muted)]">
        Thrift Kicks · Authenticated Admin Access Only
      </div>
    </div>
  );
};
