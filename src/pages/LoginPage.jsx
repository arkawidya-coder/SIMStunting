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
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ENV } from '../lib/env';
import { validateEmail, validatePassword } from '../utils/validators';

const DEMO_ACCOUNTS = [
  {
    label: 'Dinas Kesehatan Kabupaten',
    email: 'ratna.sari@dinkes.bandungkab.go.id',
  },
  {
    label: 'Kepala Puskesmas',
    email: 'hendra.wijaya@puskesmas-bojongsoang.go.id',
  },
  {
    label: 'Bidan/Koordinator',
    email: 'ratna.dewi@puskesmas-bojongsoang.go.id',
  },
  {
    label: 'Administrator Sistem',
    email: 'budi.santoso@diskominfo.bandungkab.go.id',
  },
  {
    label: 'Kader Posyandu (Uji Arahkan ke Mobile)',
    email: 'rina.kusuma@posyandu-melati04.id',
  },
];

export function LoginPage() {
  const { login, isSessionExpired } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState(
    ENV.IS_DEMO_MODE || ENV.IS_SUPABASE_MODE ? 'ratna.sari@dinkes.bandungkab.go.id' : ''
  );
  const [password, setPassword] = useState(
    ENV.IS_DEMO_MODE || ENV.IS_SUPABASE_MODE ? 'Stunting2026!' : ''
  );
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({ email: null, password: null });
  const [submitError, setSubmitError] = useState(null);
  const [errorCode, setErrorCode] = useState(null);
  const [submitting, setSubmitting] = useState(false);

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
          <h2 className="text-base font-bold text-text-primary">Masuk ke Dasbor WebGIS</h2>
          <p className="text-xs text-text-secondary mt-1 mb-5">
            Autentikasi terproteksi menggunakan sesi Laravel Sanctum (cookie HTTP-Only).
          </p>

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
                  placeholder="nama@dinkes.bandungkab.go.id"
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
              disabled={submitting}
              className="w-full h-10 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover disabled:opacity-60 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? 'Memverifikasi Kredensial...' : 'Masuk ke Sistem'}</span>
            </button>
          </form>

          {/* Pemilih Akun Pratinjau */}
          {(ENV.IS_DEMO_MODE || ENV.IS_SUPABASE_MODE) && (
            <div className="mt-5 pt-4 border-t border-border">
              <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted mb-2">
                {ENV.IS_SUPABASE_MODE
                  ? 'Akun Uji Supabase Auth (Sandi: Stunting2026!)'
                  : 'Akun Pratinjau Mode Simulasi (Sandi: Stunting2026!)'}
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword('Stunting2026!');
                      setSubmitError(null);
                      setFieldErrors({ email: null, password: null });
                    }}
                    className="text-left px-2.5 py-1.5 rounded-md border border-border bg-background hover:bg-primary-subtle hover:border-primary/30 text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span className="font-semibold text-text-primary">{acc.label}</span>
                    <span className="text-[11px] text-text-muted truncate">{acc.email}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <p className="text-[11px] text-text-muted text-center mt-4">
          Dinas Kesehatan Kabupaten Bandung • Akses terbatas untuk petugas kesehatan terotorisasi.
        </p>
      </div>
    </div>
  );
}
