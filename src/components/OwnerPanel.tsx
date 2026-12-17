import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, getDocs, limit, orderBy, query, Timestamp } from 'firebase/firestore';
import { Download, RefreshCw, Search, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

interface UnifiedUserRow {
  uid: string;
  displayName: string;
  contact: string;
  whatsappNumber?: string;
  loginMethod: 'google' | 'whatsapp';
  city?: string;
  lastReadLabel?: string;
  createdAt: string;
  lastLoginAt: string;
}

function formatIsoDate(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val) return val;
  return new Date().toISOString();
}

function formatReadable(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const OwnerPanel: React.FC = () => {
  const { isOwner, firebaseUser } = useAuth();
  const [rows, setRows] = useState<UnifiedUserRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState<'all' | 'google' | 'whatsapp'>('all');

  const fetchAllUsers = useCallback(async () => {
    if (!isOwner || !firebaseUser) return;
    setLoading(true);
    setErrorMsg('');

    const combined: UnifiedUserRow[] = [];

    // 1. Fetch Google/Gmail users from Firestore (enforced by firestore.rules isAdmin)
    try {
      const q = query(collection(db, 'users'), orderBy('lastLoginAt', 'desc'), limit(200));
      const snap = await getDocs(q);
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        combined.push({
          uid: String(d.uid || docSnap.id),
          displayName: String(d.displayName || 'Pengguna Google'),
          contact: String(d.email || '-'),
          whatsappNumber: typeof d.whatsappNumber === 'string' ? d.whatsappNumber : undefined,
          loginMethod: 'google',
          city: typeof d.city === 'string' ? d.city : undefined,
          lastReadLabel:
            d.lastReadSurahName && d.lastReadAyah
              ? `${d.lastReadSurahName} : ${d.lastReadAyah}`
              : undefined,
          createdAt: formatIsoDate(d.createdAt),
          lastLoginAt: formatIsoDate(d.lastLoginAt),
        });
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'users');
    }

    // 2. Fetch WhatsApp users from verified owner endpoint
    try {
      const idToken = await firebaseUser.getIdToken();
      const resp = await fetch('/api/owner/whatsapp-users', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          users?: Array<{
            uid: string;
            displayName: string;
            phone: string;
            city?: string;
            lastReadSurahName?: string;
            lastReadAyah?: number;
            createdAt: string;
            lastLoginAt: string;
          }>;
        };
        for (const u of data.users || []) {
          combined.push({
            uid: u.uid,
            displayName: u.displayName,
            contact: u.phone,
            whatsappNumber: u.phone,
            loginMethod: 'whatsapp',
            city: u.city,
            lastReadLabel:
              u.lastReadSurahName && u.lastReadAyah
                ? `${u.lastReadSurahName} : ${u.lastReadAyah}`
                : undefined,
            createdAt: u.createdAt,
            lastLoginAt: u.lastLoginAt,
          });
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat database WhatsApp.');
    }

    combined.sort((a, b) => new Date(b.lastLoginAt).getTime() - new Date(a.lastLoginAt).getTime());
    setRows(combined);
    setLoading(false);
  }, [firebaseUser, isOwner]);

  useEffect(() => {
    void fetchAllUsers();
  }, [fetchAllUsers]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (methodFilter !== 'all' && row.loginMethod !== methodFilter) return false;
      if (!term) return true;
      return (
        row.displayName.toLowerCase().includes(term) ||
        row.contact.toLowerCase().includes(term) ||
        (row.whatsappNumber || '').toLowerCase().includes(term)
      );
    });
  }, [methodFilter, rows, search]);

  if (!isOwner) {
    return null;
  }

  const googleCount = rows.filter((r) => r.loginMethod === 'google').length;
  const waCount = rows.filter((r) => r.loginMethod === 'whatsapp').length;

  const exportCsv = () => {
    const header = ['UID', 'Nama', 'Email/Kontak', 'No WhatsApp', 'Metode Login', 'Terakhir Baca', 'Terdaftar', 'Login Terakhir'];
    const lines = [
      header.join(','),
      ...filtered.map((r) =>
        [
          r.uid,
          `"${r.displayName.replace(/"/g, '""')}"`,
          `"${r.contact.replace(/"/g, '""')}"`,
          `"${(r.whatsappNumber || '-').replace(/"/g, '""')}"`,
          r.loginMethod,
          `"${(r.lastReadLabel || '-').replace(/"/g, '""')}"`,
          r.createdAt,
          r.lastLoginAt,
        ].join(','),
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `luthfi-hijrah-users-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
            <ShieldCheck className="h-4 w-4" />
            <span>Panel Khusus Owner · ahmadlthfi10@gmail.com</span>
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold text-emerald-950">
            Database Pengguna Terdaftar
          </h2>
          <p className="mt-1 text-sm text-emerald-900/75">
            Menampilkan seluruh jamaah yang masuk melalui Google/Gmail maupun WhatsApp OTP.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void fetchAllUsers()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-900/15 bg-white px-4 py-2.5 text-xs font-semibold text-emerald-950 hover:bg-emerald-50 transition-colors cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Segarkan</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-2 rounded-xl bg-[#044E3B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#065F46] transition-colors cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>Unduh CSV</span>
          </button>
        </div>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-900/10 bg-white p-5">
          <p className="text-xs font-medium text-emerald-900/65">Total Pengguna Login</p>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-emerald-950">
            {rows.length}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-900/10 bg-white p-5">
          <p className="text-xs font-medium text-emerald-900/65">Akun Google / Gmail</p>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-emerald-800">
            {googleCount}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-900/10 bg-white p-5">
          <p className="text-xs font-medium text-emerald-900/65">Akun WhatsApp OTP</p>
          <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-amber-700">
            {waCount}
          </p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-900/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, email, atau nomor WhatsApp..."
            className="w-full rounded-xl border border-emerald-900/15 bg-white py-2.5 pl-10 pr-4 text-sm text-emerald-950 focus:border-emerald-700 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-emerald-950/5 p-1">
          {(['all', 'google', 'whatsapp'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethodFilter(m)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                methodFilter === m
                  ? 'bg-white text-emerald-950 shadow-sm'
                  : 'text-emerald-900/70 hover:text-emerald-950'
              }`}
            >
              {m === 'all' ? 'Semua' : m === 'google' ? 'Google / Gmail' : 'WhatsApp'}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          {errorMsg}
        </div>
      )}

      {/* Database Table */}
      <div className="overflow-hidden rounded-2xl border border-emerald-900/10 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-emerald-900/10 bg-emerald-950/[0.02] text-xs font-semibold text-emerald-900/70">
                <th className="px-5 py-3.5">Nama Pengguna</th>
                <th className="px-5 py-3.5">Email / Nomor WhatsApp</th>
                <th className="px-5 py-3.5">Metode</th>
                <th className="px-5 py-3.5">Penanda Al-Qur&apos;an</th>
                <th className="px-5 py-3.5">Login Terakhir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-emerald-900/60">
                    <Users className="mx-auto mb-2 h-6 w-6 text-emerald-900/35" />
                    {loading ? 'Memuat data pengguna...' : 'Belum ada data pengguna yang cocok.'}
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={`${row.loginMethod}-${row.uid}`} className="hover:bg-emerald-50/40">
                    <td className="px-5 py-3.5 font-medium text-emerald-950">{row.displayName}</td>
                    <td className="px-5 py-3.5 text-emerald-900/80">
                      <div>{row.contact}</div>
                      {row.loginMethod === 'google' && row.whatsappNumber && (
                        <div className="text-xs text-emerald-800/65 mt-0.5">
                          WA: {row.whatsappNumber}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold text-emerald-900">
                      {row.loginMethod === 'google' ? 'Google / Gmail' : 'WhatsApp OTP'}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-emerald-900/75">
                      {row.lastReadLabel || '—'}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs tabular-nums text-emerald-900/70">
                      {formatReadable(row.lastLoginAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
