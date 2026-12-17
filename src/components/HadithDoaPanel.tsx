import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Heart, Search, Volume2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { speakArabicLesson } from '../lib/audioEngine';

interface HadithEntry {
  id: string;
  book: string;
  number: number;
  narrator: string;
  category: string;
  arabic: string;
  translation: string;
}

interface DoaEntry {
  id: string;
  title: string;
  category: string;
  source: string;
  arabic: string;
  latin?: string;
  translation: string;
}

interface HadithDoaPanelProps {
  mode: 'hadith' | 'doa';
}

const PAGE_SIZE = 20;

export const HadithDoaPanel: React.FC<HadithDoaPanelProps> = ({ mode }) => {
  const {
    favoriteHadithIds,
    favoriteDoaIds,
    toggleFavoriteHadith,
    toggleFavoriteDoa,
  } = useAuth();

  const [hadiths, setHadiths] = useState<HadithEntry[]>([]);
  const [duas, setDuas] = useState<DoaEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Semua');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setCategory('Semua');
    setSearch('');
    setOnlyFavorites(false);
    setPage(1);
  }, [mode]);

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      setLoading(true);
      setErrorMsg('');
      try {
        if (mode === 'hadith') {
          if (hadiths.length === 0) {
            const resp = await fetch('/data/hadith-1000.json');
            if (!resp.ok) throw new Error('Gagal memuat pustaka hadits.');
            const json = (await resp.json()) as HadithEntry[];
            if (!cancelled) setHadiths(json);
          }
        } else if (duas.length === 0) {
          const resp = await fetch('/data/doa-1000.json');
          if (!resp.ok) throw new Error('Gagal memuat pustaka doa.');
          const json = (await resp.json()) as DoaEntry[];
          if (!cancelled) setDuas(json);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat data.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadData();
    return () => {
      cancelled = true;
    };
  }, [duas.length, hadiths.length, mode]);

  const favoritesSet = useMemo(
    () => new Set(mode === 'hadith' ? favoriteHadithIds : favoriteDoaIds),
    [favoriteDoaIds, favoriteHadithIds, mode],
  );

  const categories = useMemo(() => {
    const items = mode === 'hadith' ? hadiths : duas;
    const set = new Set<string>();
    items.forEach((it) => set.add(it.category));
    return ['Semua', ...Array.from(set)];
  }, [duas, hadiths, mode]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (mode === 'hadith') {
      return hadiths.filter((h) => {
        if (onlyFavorites && !favoritesSet.has(h.id)) return false;
        if (category !== 'Semua' && h.category !== category) return false;
        if (!q) return true;
        return (
          h.translation.toLowerCase().includes(q) ||
          h.narrator.toLowerCase().includes(q) ||
          h.category.toLowerCase().includes(q) ||
          h.arabic.includes(q)
        );
      });
    }

    return duas.filter((d) => {
      if (onlyFavorites && !favoritesSet.has(d.id)) return false;
      if (category !== 'Semua' && d.category !== category) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.translation.toLowerCase().includes(q) ||
        d.source.toLowerCase().includes(q) ||
        (d.latin || '').toLowerCase().includes(q) ||
        d.arabic.includes(q)
      );
    });
  }, [category, duas, favoritesSet, hadiths, mode, onlyFavorites, search]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleItems = filteredItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const totalCount = mode === 'hadith' ? hadiths.length : duas.length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-amber-700">
            {mode === 'hadith' ? 'Kutubus Sittah · Shahih & Hasan' : 'Hisnul Muslim, Al-Qur’an & Sunnah'}
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold text-emerald-950">
            {mode === 'hadith'
              ? `${totalCount.toLocaleString('id-ID')}+ Riwayat Hadist`
              : `${totalCount.toLocaleString('id-ID')} Doa Lengkap`}
          </h2>
          <p className="mt-1 text-sm text-emerald-900/75">
            {mode === 'hadith'
              ? 'Koleksi hadits riwayat Bukhari, Muslim, Tirmidzi, dan Abu Daud dengan teks Arab, terjemahan Indonesia, dan penanda favorit.'
              : 'Kumpulan doa harian, doa Al-Qur’an, dzikir pagi & sore, serta doa nabawi lengkap dengan pencarian dan favorit.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setOnlyFavorites((v) => !v);
            setPage(1);
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer self-start sm:self-auto ${
            onlyFavorites
              ? 'bg-amber-500 text-emerald-950'
              : 'border border-emerald-900/15 bg-white text-emerald-900 hover:bg-emerald-50'
          }`}
        >
          <Heart className={`h-4 w-4 ${onlyFavorites ? 'fill-current' : ''}`} />
          <span>Favorit Saya ({favoritesSet.size})</span>
        </button>
      </div>

      {/* Search & Category Controls */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-lg">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-900/45" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={
                mode === 'hadith'
                  ? 'Cari kata kunci hadits, perawi (Bukhari, Muslim), atau topik...'
                  : 'Cari judul doa, arti, atau sumber riwayat...'
              }
              className="w-full rounded-xl border border-emerald-900/15 bg-white py-2.5 pl-10 pr-4 text-sm text-emerald-950 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <p className="text-xs font-medium text-emerald-900/65 tabular-nums">
            Menampilkan {filteredItems.length.toLocaleString('id-ID')} entri
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setCategory(cat);
                setPage(1);
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-[#044E3B] text-amber-200'
                  : 'border border-emerald-900/10 bg-white text-emerald-900/80 hover:bg-emerald-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="rounded-2xl border border-emerald-900/10 bg-white p-12 text-center text-sm text-emerald-900/70">
          Memuat pustaka {mode === 'hadith' ? '1.220+ Hadist' : '1.022 Doa Lengkap'}...
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      {!loading && !errorMsg && visibleItems.length === 0 && (
        <div className="rounded-2xl border border-emerald-900/10 bg-white p-10 text-center text-sm text-emerald-900/65">
          Tidak ditemukan {mode === 'hadith' ? 'hadits' : 'doa'} yang sesuai dengan pencarian Anda.
        </div>
      )}

      {/* Results List */}
      <div className="space-y-4">
        {mode === 'hadith'
          ? (visibleItems as HadithEntry[]).map((h) => {
              const isFav = favoritesSet.has(h.id);
              const fullCopyText = `${h.arabic}\n\n"${h.translation}"\n(${h.narrator})`;
              return (
                <article
                  key={h.id}
                  className="rounded-2xl border border-emerald-900/10 bg-white p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-900/10 pb-3">
                    <div className="flex items-center gap-2 text-xs text-emerald-900/70">
                      <span className="font-semibold text-emerald-950">{h.narrator}</span>
                      <span aria-hidden="true">·</span>
                      <span>{h.category}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => speakArabicLesson(h.arabic)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-900/10 text-emerald-900 hover:bg-emerald-50 cursor-pointer"
                        aria-label="Dengar bacaan Arab"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopy(h.id, fullCopyText)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-900/10 text-emerald-900 hover:bg-emerald-50 cursor-pointer"
                        aria-label="Salin hadits"
                      >
                        {copiedId === h.id ? (
                          <Check className="h-4 w-4 text-emerald-700" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleFavoriteHadith(h.id)}
                        className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                          isFav
                            ? 'border-amber-400 bg-amber-50 text-amber-600'
                            : 'border-emerald-900/10 text-emerald-900/60 hover:bg-emerald-50'
                        }`}
                        aria-label="Simpan hadits ke favorit"
                      >
                        <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>

                  <p className="font-arabic text-2xl sm:text-3xl text-right text-emerald-950 leading-[2.8] py-1" lang="ar">
                    {h.arabic}
                  </p>
                  <p className="text-sm text-emerald-950/85 leading-relaxed">{h.translation}</p>
                </article>
              );
            })
          : (visibleItems as DoaEntry[]).map((d) => {
              const isFav = favoritesSet.has(d.id);
              const fullCopyText = `${d.title}\n\n${d.arabic}\n${d.latin ? d.latin + '\n' : ''}\n"${d.translation}"\n(${d.source})`;
              return (
                <article
                  key={d.id}
                  className="rounded-2xl border border-emerald-900/10 bg-white p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-emerald-900/10 pb-3">
                    <div>
                      <h3 className="font-display text-xl font-bold text-emerald-950">{d.title}</h3>
                      <p className="text-xs text-emerald-900/65 mt-0.5">
                        {d.category} · {d.source}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => speakArabicLesson(d.arabic, d.latin)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-900/10 text-emerald-900 hover:bg-emerald-50 cursor-pointer"
                        aria-label="Dengar bacaan doa"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopy(d.id, fullCopyText)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-900/10 text-emerald-900 hover:bg-emerald-50 cursor-pointer"
                        aria-label="Salin doa"
                      >
                        {copiedId === d.id ? (
                          <Check className="h-4 w-4 text-emerald-700" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleFavoriteDoa(d.id)}
                        className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                          isFav
                            ? 'border-amber-400 bg-amber-50 text-amber-600'
                            : 'border-emerald-900/10 text-emerald-900/60 hover:bg-emerald-50'
                        }`}
                        aria-label="Simpan doa ke favorit"
                      >
                        <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>

                  <p className="font-arabic text-2xl sm:text-3xl text-right text-emerald-950 leading-[2.8] py-1" lang="ar">
                    {d.arabic}
                  </p>
                  {d.latin && (
                    <p className="text-sm font-medium text-amber-800 leading-relaxed">{d.latin}</p>
                  )}
                  <p className="text-sm text-emerald-950/85 leading-relaxed">{d.translation}</p>
                </article>
              );
            })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-emerald-900/10 bg-white px-5 py-3.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-emerald-900/15 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 disabled:opacity-40 cursor-pointer"
          >
            Sebelumnya
          </button>
          <span className="font-mono text-xs tabular-nums text-emerald-900/75">
            Halaman {safePage} dari {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-lg border border-emerald-900/15 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 disabled:opacity-40 cursor-pointer"
          >
            Berikutnya
          </button>
        </div>
      )}
    </div>
  );
};
