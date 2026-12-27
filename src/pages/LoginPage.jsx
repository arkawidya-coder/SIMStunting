import {
  AlertCircle,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  WifiOff,
} from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ENV } from '../lib/env';
import { validateEmail, validatePassword } from '../utils/validators';

export function LoginPage() {
  const { login, loginWithGoogle, isAuthenticated, isSessionExpired } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({ email: null, password: null });
  const [submitError, setSubmitError] = useState(null);
  const [errorCode, setErrorCode] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dasbor" replace />;
  }

  const handleGoogleLogin = async () => {
    setSubmitError(null);
    setErrorCode(null);
    setGoogleSubmitting(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setSubmitError(err?.message || 'Gagal memulai autentikasi Google.');
      setErrorCode(err?.code || 'OAUTH_ERROR');
      setGoogleSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError(null);
    setErrorCode(null);

    const emailErr = validateEmail(email);
    const passwordErr = validatePassword(password);
    setFieldErrors({ email: emailErr, password: passwordErr });
    if (emailErr || passwordErr) return;

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate('/dasbor', { replace: true });
    } catch (err) {
      setSubmitError(err?.message || 'Autentikasi gagal. Periksa kembali kredensial Anda.');
      setErrorCode(err?.code || 'AUTH_ERROR');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-[440px]">
        {/* Header Identitas */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-lg bg-primary text-on-primary flex items-center justify-center shadow-sm mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-text-primary">
            Sistem Pemantauan Stunting WebGIS
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Dasbor Pemantauan Gizi Balita Terintegrasi WHO LMS & PostGIS
          </p>
        </div>

        {/* Banner Sesi Berakhir (HTTP 401) */}
        {isSessionExpired && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-warning/30 bg-warning-subtle px-4 py-3 text-xs text-on-warning-subtle flex items-start gap-2.5"
          >
            <Clock className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Sesi Anda Telah Berakhir</p>
              <p className="mt-0.5">
                Demi keamanan data kesehatan, silakan masuk kembali menggunakan akun resmi Anda.
              </p>
            </div>
          </div>
        )}

        {/* Kartu Login */}
        <div className="bg-surface border border-border rounded-lg p-6 md:p-7 card-elevation">
          <h2 className="text-base font-bold text-text-primary mb-4">Masuk ke Dasbor WebGIS</h2>

          {submitError && (
            <div
              role="alert"
              className={`mb-4 rounded-lg border px-3.5 py-3 text-xs flex items-start gap-2.5 ${
                errorCode === 'MOBILE_ONLY_ROLE'
                  ? 'border-info/30 bg-info-subtle text-on-info-subtle'
                  : 'border-danger/30 bg-danger-subtle text-on-danger-subtle'
              }`}
            >
              {errorCode === 'NETWORK_ERROR' ? (
                <WifiOff className="w-4 h-4 shrink-0 mt-0.5" />
              ) : errorCode === 'MOBILE_ONLY_ROLE' ? (
                <Smartphone className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-semibold">{submitError}</p>
                {errorCode === 'MOBILE_ONLY_ROLE' && (
                  <p className="mt-1">
                    Pencatatan lapangan Kader Posyandu dilaksanakan melalui aplikasi mobile Flutter
                    (SQLite + SQLCipher Offline-First) yang tersinkronisasi ke server ini.
                  </p>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-semibold text-text-primary mb-1.5"
              >
                Alamat Email Resmi
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className={`w-full h-10 pl-9 pr-3 rounded-lg border text-sm text-text-primary bg-background focus:bg-surface focus:outline-none ${
                    fieldErrors.email
                      ? 'border-danger focus:border-danger'
                      : 'border-border focus:border-border-focus'
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p className="text-xs text-danger mt-1">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-text-primary mb-1.5"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className={`w-full h-10 pl-9 pr-10 rounded-lg border text-sm text-text-primary bg-background focus:bg-surface focus:outline-none ${
                    fieldErrors.password
                      ? 'border-danger focus:border-danger'
                      : 'border-border focus:border-border-focus'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-text-muted hover:text-text-primary cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-xs text-danger mt-1">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || googleSubmitting}
              className="w-full h-10 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover disabled:opacity-60 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? 'Memverifikasi Kredensial...' : 'Masuk ke Sistem'}</span>
            </button>
          </form>

          {ENV.IS_SUPABASE_MODE && (
            <div className="mt-4">
              <div className="relative flex items-center justify-center my-4">
                <span className="border-t border-border w-full" />
                <span className="px-2.5 text-[11px] font-medium text-text-muted bg-surface shrink-0">
                  atau
                </span>
                <span className="border-t border-border w-full" />
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={submitting || googleSubmitting}
                className="w-full h-10 rounded-lg border border-border bg-surface text-text-primary text-sm font-semibold hover:bg-background disabled:opacity-60 transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
              >
                {googleSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                )}
                <span>{googleSubmitting ? 'Mengalihkan ke Google...' : 'Masuk dengan Google'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
