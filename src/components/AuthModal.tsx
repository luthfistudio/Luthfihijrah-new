import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ExternalLink, LogIn, MessageCircle, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose }) => {
  const { user, signInWithGoogle, setWhatsAppSession, updateWhatsAppNumber, logout } = useAuth();
  const [tab, setTab] = useState<'google' | 'whatsapp'>('google');
  const [waMode, setWaMode] = useState<'login' | 'register'>('register');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSentInfo, setOtpSentInfo] = useState<{
    normalizedPhone: string;
    demoOtp: string;
    whatsappUrl: string;
  } | null>(null);
  const [linkPhone, setLinkPhone] = useState(user?.whatsappNumber || '');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!open) return null;

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      await signInWithGoogle();
      setSuccessMsg('Berhasil masuk dengan akun Google/Gmail.');
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal masuk dengan Google. Pastikan pop-up tidak diblokir.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const resp = await fetch('/api/auth/whatsapp/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, fullName, mode: waMode }),
      });
      const data = (await resp.json()) as {
        error?: string;
        normalizedPhone?: string;
        demoOtp?: string;
        whatsappUrl?: string;
      };
      if (!resp.ok || !data.normalizedPhone || !data.demoOtp) {
        setErrorMsg(data.error || 'Gagal mengirim kode OTP WhatsApp.');
        return;
      }
      setOtpSentInfo({
        normalizedPhone: data.normalizedPhone,
        demoOtp: data.demoOtp,
        whatsappUrl: data.whatsappUrl || '',
      });
    } catch {
      setErrorMsg('Tidak dapat menghubungi server verifikasi WhatsApp.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpSentInfo) return;
    setErrorMsg('');
    setLoading(true);
    try {
      const resp = await fetch('/api/auth/whatsapp/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: otpSentInfo.normalizedPhone,
          code: otpCode,
        }),
      });
      const data = (await resp.json()) as {
        error?: string;
        token?: string;
        user?: {
          uid: string;
          phone: string;
          displayName: string;
          city?: string;
        };
      };
      if (!resp.ok || !data.user || !data.token) {
        setErrorMsg(data.error || 'Kode OTP tidak valid.');
        return;
      }
      setWhatsAppSession(
        {
          uid: data.user.uid,
          displayName: data.user.displayName,
          whatsappNumber: data.user.phone,
          loginMethod: 'whatsapp',
          city: data.user.city,
        },
        data.token,
      );
      setOtpSentInfo(null);
      setOtpCode('');
      onClose();
    } catch {
      setErrorMsg('Verifikasi OTP gagal. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveWhatsAppLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      await updateWhatsAppNumber(linkPhone);
      setSuccessMsg('Nomor WhatsApp berhasil ditautkan ke akun Anda.');
    } catch {
      setErrorMsg('Gagal menyimpan nomor WhatsApp.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-emerald-950/65 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-amber-500/30 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-emerald-900/10 bg-[#044E3B] px-6 py-4 text-white">
          <div>
            <h2 className="font-display text-2xl font-bold text-amber-100">
              {user ? 'Profil Akun Luthfi Hijrah' : 'Masuk & Registrasi'}
            </h2>
            <p className="text-xs text-emerald-100/80 mt-0.5">
              Simpan penanda baca Al-Qur&apos;an, favorit doa &amp; hadits Anda
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-emerald-100 hover:bg-emerald-800 transition-colors cursor-pointer"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {user ? (
            <div className="space-y-5">
              <div className="flex items-center gap-4 rounded-xl border border-emerald-900/10 bg-emerald-50/60 p-4">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-full object-cover border border-amber-400"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-900 text-amber-200 font-bold text-lg">
                    {user.displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-emerald-950 truncate">{user.displayName}</p>
                  <p className="text-xs text-emerald-800/75 truncate">
                    {user.email || user.whatsappNumber} · Login via{' '}
                    {user.loginMethod === 'google' ? 'Google/Gmail' : 'WhatsApp'}
                  </p>
                </div>
              </div>

              {user.loginMethod === 'google' && (
                <form onSubmit={handleSaveWhatsAppLink} className="space-y-2.5">
                  <label className="block text-xs font-medium text-emerald-950">
                    Tautkan Nomor WhatsApp (Opsional)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      value={linkPhone}
                      onChange={(e) => setLinkPhone(e.target.value)}
                      placeholder="Contoh: 081234567890"
                      className="flex-1 rounded-xl border border-emerald-900/20 px-3.5 py-2.5 text-sm text-emerald-950 focus:border-emerald-700 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="rounded-xl bg-emerald-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-800 transition-colors cursor-pointer"
                    >
                      Simpan
                    </button>
                  </div>
                </form>
              )}

              {successMsg && (
                <p className="flex items-center gap-2 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  {successMsg}
                </p>
              )}
              {errorMsg && <p className="text-xs font-medium text-red-700">{errorMsg}</p>}

              <button
                type="button"
                onClick={() => void logout().then(onClose)}
                className="w-full rounded-xl border border-red-200 bg-red-50 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
              >
                Keluar dari Akun
              </button>
            </div>
          ) : (
            <>
              {/* Method Tabs */}
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-emerald-950/5 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setTab('google');
                    setErrorMsg('');
                  }}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    tab === 'google'
                      ? 'bg-white text-emerald-950 shadow-sm'
                      : 'text-emerald-800/70 hover:text-emerald-950'
                  }`}
                >
                  <LogIn className="h-4 w-4" />
                  <span>Gmail / Google</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('whatsapp');
                    setErrorMsg('');
                  }}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                    tab === 'whatsapp'
                      ? 'bg-white text-emerald-950 shadow-sm'
                      : 'text-emerald-800/70 hover:text-emerald-950'
                  }`}
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp</span>
                </button>
              </div>

              {errorMsg && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  {errorMsg}
                </div>
              )}

              {tab === 'google' ? (
                <div className="mt-5 space-y-4">
                  <div className="rounded-xl border border-emerald-900/10 bg-emerald-50/50 p-4 text-xs text-emerald-900/80 leading-relaxed">
                    Masuk atau daftar otomatis menggunakan akun Gmail/Google Anda untuk menyinkronkan
                    penanda terakhir membaca Al-Qur&apos;an dan daftar favorit Hadits &amp; Doa.
                  </div>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void handleGoogleSignIn()}
                    className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#044E3B] py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-[#065F46] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#FBBF24"
                        d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
                      />
                    </svg>
                    <span>{loading ? 'Menghubungkan...' : 'Lanjutkan dengan Google / Gmail'}</span>
                  </button>

                  <p className="flex items-center justify-center gap-1.5 text-[11px] text-emerald-900/60">
                    <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                    <span>Autentikasi aman melalui Google OAuth &amp; Firebase</span>
                  </p>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  <div className="flex items-center gap-4 border-b border-emerald-900/10 pb-2 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setWaMode('register');
                        setOtpSentInfo(null);
                        setErrorMsg('');
                      }}
                      className={`pb-1 border-b-2 transition-colors cursor-pointer ${
                        waMode === 'register'
                          ? 'border-amber-600 text-emerald-950'
                          : 'border-transparent text-emerald-800/60'
                      }`}
                    >
                      Registrasi WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setWaMode('login');
                        setOtpSentInfo(null);
                        setErrorMsg('');
                      }}
                      className={`pb-1 border-b-2 transition-colors cursor-pointer ${
                        waMode === 'login'
                          ? 'border-amber-600 text-emerald-950'
                          : 'border-transparent text-emerald-800/60'
                      }`}
                    >
                      Masuk WhatsApp
                    </button>
                  </div>

                  {!otpSentInfo ? (
                    <form onSubmit={handleRequestOtp} className="space-y-3.5">
                      {waMode === 'register' && (
                        <div>
                          <label className="block text-xs font-medium text-emerald-950 mb-1">
                            Nama Lengkap
                          </label>
                          <input
                            type="text"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Contoh: Ahmad Luthfi"
                            className="w-full rounded-xl border border-emerald-900/20 px-3.5 py-2.5 text-sm text-emerald-950 focus:border-emerald-700 focus:outline-none"
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-xs font-medium text-emerald-950 mb-1">
                          Nomor WhatsApp
                        </label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="081234567890 atau +62812..."
                          className="w-full rounded-xl border border-emerald-900/20 px-3.5 py-2.5 text-sm text-emerald-950 focus:border-emerald-700 focus:outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-3 text-sm font-semibold text-emerald-950 hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <span>{loading ? 'Memproses...' : 'Kirim Kode Verifikasi OTP'}</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleVerifyOtp} className="space-y-3.5">
                      <div className="rounded-xl border border-amber-500/40 bg-amber-50/70 p-3.5 text-xs text-emerald-950 space-y-1.5">
                        <p>
                          Kode OTP dikirim untuk nomor{' '}
                          <strong className="font-mono">{otpSentInfo.normalizedPhone}</strong>.
                        </p>
                        <p className="font-mono text-sm font-bold text-emerald-900">
                          Kode Verifikasi: {otpSentInfo.demoOtp}
                        </p>
                        <a
                          href={otpSentInfo.whatsappUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-emerald-800 underline font-medium"
                        >
                          <span>Kirim konfirmasi via aplikasi WhatsApp</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-emerald-950 mb-1">
                          Masukkan 6 Digit Kode OTP
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={6}
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          placeholder="6 digit kode OTP"
                          className="w-full rounded-xl border border-emerald-900/20 px-3.5 py-2.5 text-center font-mono text-lg tracking-widest text-emerald-950 focus:border-emerald-700 focus:outline-none"
                        />
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setOtpSentInfo(null);
                            setOtpCode('');
                          }}
                          className="rounded-xl border border-emerald-900/20 px-4 py-2.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 cursor-pointer"
                        >
                          Ubah Nomor
                        </button>
                        <button
                          type="submit"
                          disabled={loading}
                          className="flex-1 rounded-xl bg-emerald-900 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors cursor-pointer"
                        >
                          {loading ? 'Memverifikasi...' : 'Verifikasi & Masuk'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
