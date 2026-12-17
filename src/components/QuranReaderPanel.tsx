import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Pause,
  Play,
  Search,
  Square,
  Volume2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { QURAN_SURAHS, type SurahMeta } from '../data/quranMeta';

interface QuranAyah {
  nomorAyat: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
  audio?: string;
}

const SURAH_CACHE_PREFIX = 'luthfi_quran_surah_v1_';

const QURAN_QARI_OPTIONS = [
  { id: '05', name: 'Misyari Rasyid Al-Afasi', slug: 'Misyari-Rasyid-Al-Afasi' },
  { id: '03', name: 'Abdurrahman As-Sudais', slug: 'Abdurrahman-as-Sudais' },
  { id: '06', name: 'Yasser Al-Dosari', slug: 'Yasser-Al-Dosari' },
  { id: '01', name: 'Abdullah Al-Juhany', slug: 'Abdullah-Al-Juhany' },
  { id: '02', name: 'Abdul Muhsin Al-Qasim', slug: 'Abdul-Muhsin-Al-Qasim' },
  { id: '04', name: 'Ibrahim Al-Dossari', slug: 'Ibrahim-Al-Dossari' },
] as const;

function getFullSurahAudioUrl(surahNumber: number, qariSlug: string): string {
  const padded = String(surahNumber).padStart(3, '0');
  return `https://cdn.equran.id/audio-full/${qariSlug}/${padded}.mp3`;
}

function formatAudioDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const QuranReaderPanel: React.FC = () => {
  const { lastRead, saveLastRead } = useAuth();
  const [search, setSearch] = useState('');
  const [revelationFilter, setRevelationFilter] = useState<'Semua' | 'Makkiyah' | 'Madaniyah'>('Semua');
  const [selectedSurah, setSelectedSurah] = useState<SurahMeta | null>(null);
  const [ayahs, setAyahs] = useState<QuranAyah[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fontScale, setFontScale] = useState<'normal' | 'large' | 'xlarge'>('large');

  // Per-ayah & sequential auto-play state
  const [playingAyah, setPlayingAyah] = useState<number | null>(null);
  const [sequentialMode, setSequentialMode] = useState(false);
  const sequentialModeRef = useRef(false);

  // Full Surah audio player state
  const [selectedQariId, setSelectedQariId] = useState<string>('05');
  const [fullSurahStatus, setFullSurahStatus] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle');
  const [fullSurahCurrent, setFullSurahCurrent] = useState(0);
  const [fullSurahDuration, setFullSurahDuration] = useState(0);
  const [fullAudioError, setFullAudioError] = useState('');

  const [targetScrollAyah, setTargetScrollAyah] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fullAudioRef = useRef<HTMLAudioElement | null>(null);
  const coreCacheRef = useRef<Record<string, QuranAyah[]> | null>(null);

  const filteredSurahs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return QURAN_SURAHS.filter((s) => {
      if (revelationFilter !== 'Semua' && s.revelationType !== revelationFilter) return false;
      if (!q) return true;
      return (
        s.nameLatin.toLowerCase().includes(q) ||
        s.arti.toLowerCase().includes(q) ||
        s.nameArabic.includes(q) ||
        String(s.number) === q
      );
    });
  }, [revelationFilter, search]);

  const stopFullSurahAudio = useCallback(() => {
    if (fullAudioRef.current) {
      fullAudioRef.current.pause();
      fullAudioRef.current.currentTime = 0;
      fullAudioRef.current = null;
    }
    setFullSurahStatus('idle');
    setFullSurahCurrent(0);
    setFullSurahDuration(0);
    setFullAudioError('');
  }, []);

  const stopAyahAudio = useCallback(() => {
    sequentialModeRef.current = false;
    setSequentialMode(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlayingAyah(null);
  }, []);

  const stopAllAudio = useCallback(() => {
    stopAyahAudio();
    stopFullSurahAudio();
  }, [stopAyahAudio, stopFullSurahAudio]);

  useEffect(() => {
    return () => stopAllAudio();
  }, [stopAllAudio]);

  const openSurah = useCallback(
    async (surah: SurahMeta, scrollToAyah?: number) => {
      stopAllAudio();
      setSelectedSurah(surah);
      setTargetScrollAyah(scrollToAyah || null);
      setErrorMsg('');

      // 1. Check localStorage cache first
      try {
        const cached = localStorage.getItem(`${SURAH_CACHE_PREFIX}${surah.number}`);
        if (cached) {
          const parsed = JSON.parse(cached) as QuranAyah[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setAyahs(parsed);
            return;
          }
        }
      } catch {
        // ignore cache read failure
      }

      setLoading(true);
      setAyahs([]);

      try {
        // 2. Check bundled offline core JSON
        if (!coreCacheRef.current) {
          const coreResp = await fetch('/data/quran-core.json');
          if (coreResp.ok) {
            coreCacheRef.current = (await coreResp.json()) as Record<string, QuranAyah[]>;
          }
        }
        const fromCore = coreCacheRef.current?.[String(surah.number)];
        if (fromCore && fromCore.length > 0) {
          setAyahs(fromCore);
          setLoading(false);
          return;
        }

        // 3. Fetch live from equran.id API (Kemenag RI + Latin + Audio)
        const resp = await fetch(`https://equran.id/api/v2/surat/${surah.number}`);
        if (resp.ok) {
          const json = (await resp.json()) as {
            data?: {
              ayat?: Array<{
                nomorAyat: number;
                teksArab: string;
                teksLatin: string;
                teksIndonesia: string;
                audio?: Record<string, string>;
              }>;
            };
          };
          const list = (json.data?.ayat || []).map((a) => ({
            nomorAyat: a.nomorAyat,
            teksArab: a.teksArab,
            teksLatin: a.teksLatin,
            teksIndonesia: a.teksIndonesia,
            audio: a.audio?.['05'] || a.audio?.['01'] || '',
          }));
          if (list.length > 0) {
            setAyahs(list);
            try {
              localStorage.setItem(`${SURAH_CACHE_PREFIX}${surah.number}`, JSON.stringify(list));
            } catch {
              // ignore storage quota
            }
            setLoading(false);
            return;
          }
        }

        // 4. Secondary fallback from alquran.cloud
        const fallbackResp = await fetch(
          `https://api.alquran.cloud/v1/surah/${surah.number}/editions/quran-uthmani,en.transliteration,id.indonesian`,
        );
        if (fallbackResp.ok) {
          const fbJson = (await fallbackResp.json()) as {
            data?: Array<{ ayahs: Array<{ numberInSurah: number; text: string }> }>;
          };
          const ar = fbJson.data?.[0]?.ayahs || [];
          const lat = fbJson.data?.[1]?.ayahs || [];
          const idn = fbJson.data?.[2]?.ayahs || [];
          const list: QuranAyah[] = ar.map((item, idx) => ({
            nomorAyat: item.numberInSurah,
            teksArab: item.text,
            teksLatin: lat[idx]?.text || '',
            teksIndonesia: idn[idx]?.text || '',
          }));
          if (list.length > 0) {
            setAyahs(list);
            setLoading(false);
            return;
          }
        }

        setErrorMsg('Gagal memuat ayat surah. Periksa koneksi internet Anda lalu coba lagi.');
      } catch {
        setErrorMsg('Mode offline aktif dan surah ini belum tersimpan di cache lokal.');
      } finally {
        setLoading(false);
      }
    },
    [stopAllAudio],
  );

  useEffect(() => {
    if (targetScrollAyah && ayahs.length > 0) {
      const el = document.getElementById(`ayah-${targetScrollAyah}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTargetScrollAyah(null);
      }
    }
  }, [ayahs, targetScrollAyah]);

  const playAyahAtIndex = useCallback(
    async (index: number, continueAfter: boolean) => {
      const ayah = ayahs[index];
      if (!ayah) {
        stopAyahAudio();
        return;
      }

      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }

      const paddedSurah = selectedSurah ? String(selectedSurah.number).padStart(3, '0') : '001';
      const paddedAyah = String(ayah.nomorAyat).padStart(3, '0');
      const selectedQari =
        QURAN_QARI_OPTIONS.find((q) => q.id === selectedQariId) || QURAN_QARI_OPTIONS[0];
      const audioSrc =
        selectedQari.id === '05' && ayah.audio
          ? ayah.audio
          : `https://cdn.equran.id/audio-partial/${selectedQari.slug}/${paddedSurah}${paddedAyah}.mp3`;

      try {
        const audio = new Audio(audioSrc);
        audioRef.current = audio;
        setPlayingAyah(ayah.nomorAyat);

        const el = document.getElementById(`ayah-${ayah.nomorAyat}`);
        if (el && continueAfter) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        audio.onended = () => {
          if (continueAfter && sequentialModeRef.current && index + 1 < ayahs.length) {
            void playAyahAtIndex(index + 1, true);
          } else {
            setPlayingAyah(null);
            sequentialModeRef.current = false;
            setSequentialMode(false);
          }
        };
        audio.onerror = () => {
          setPlayingAyah(null);
          sequentialModeRef.current = false;
          setSequentialMode(false);
        };
        await audio.play();
      } catch {
        setPlayingAyah(null);
        sequentialModeRef.current = false;
        setSequentialMode(false);
      }
    },
    [ayahs, selectedQariId, selectedSurah, stopAyahAudio],
  );

  const handlePlayAyah = async (ayah: QuranAyah) => {
    stopFullSurahAudio();
    if (playingAyah === ayah.nomorAyat && !sequentialMode) {
      stopAyahAudio();
      return;
    }
    const idx = ayahs.findIndex((a) => a.nomorAyat === ayah.nomorAyat);
    sequentialModeRef.current = false;
    setSequentialMode(false);
    await playAyahAtIndex(idx >= 0 ? idx : 0, false);
  };

  const handleToggleSequentialAyah = async () => {
    stopFullSurahAudio();
    if (sequentialMode) {
      stopAyahAudio();
      return;
    }
    if (ayahs.length === 0) return;
    sequentialModeRef.current = true;
    setSequentialMode(true);
    await playAyahAtIndex(0, true);
  };

  const handleToggleFullSurah = async (overrideQariId?: string) => {
    if (!selectedSurah) return;
    stopAyahAudio();
    setFullAudioError('');

    if (!overrideQariId && fullAudioRef.current) {
      if (fullSurahStatus === 'playing') {
        fullAudioRef.current.pause();
        setFullSurahStatus('paused');
        return;
      }
      if (fullSurahStatus === 'paused') {
        try {
          await fullAudioRef.current.play();
          setFullSurahStatus('playing');
        } catch {
          setFullAudioError('Gagal melanjutkan audio surah.');
          setFullSurahStatus('idle');
        }
        return;
      }
    }

    stopFullSurahAudio();
    const qariId = overrideQariId || selectedQariId;
    const qari = QURAN_QARI_OPTIONS.find((q) => q.id === qariId) || QURAN_QARI_OPTIONS[0];
    const url = getFullSurahAudioUrl(selectedSurah.number, qari.slug);

    try {
      setFullSurahStatus('loading');
      const audio = new Audio(url);
      fullAudioRef.current = audio;

      audio.onloadedmetadata = () => {
        if (Number.isFinite(audio.duration)) {
          setFullSurahDuration(audio.duration);
        }
      };
      audio.ontimeupdate = () => {
        setFullSurahCurrent(audio.currentTime);
        if (Number.isFinite(audio.duration)) {
          setFullSurahDuration(audio.duration);
        }
      };
      audio.onended = () => {
        setFullSurahStatus('idle');
        setFullSurahCurrent(0);
      };
      audio.onerror = () => {
        setFullSurahStatus('idle');
        setFullAudioError('Audio penuh gagal dimuat dari server. Gunakan "Putar Ayat Beruntun" di samping.');
      };

      await audio.play();
      setFullSurahStatus('playing');
    } catch {
      setFullSurahStatus('idle');
      setFullAudioError('Gagal memutar audio penuh. Pastikan koneksi internet aktif atau coba Putar Ayat Beruntun.');
    }
  };

  const handleSeekFullSurah = (value: number) => {
    if (!fullAudioRef.current) return;
    fullAudioRef.current.currentTime = value;
    setFullSurahCurrent(value);
  };

  const arabicSizeClass =
    fontScale === 'xlarge'
      ? 'text-3xl sm:text-4xl'
      : fontScale === 'large'
        ? 'text-2xl sm:text-3xl'
        : 'text-xl sm:text-2xl';

  if (selectedSurah) {
    return (
      <div className="space-y-6">
        {/* Surah Header Bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-emerald-900/15 bg-[#044E3B] p-6 text-white">
          <div className="flex items-start gap-4">
            <button
              type="button"
              onClick={() => {
                stopAllAudio();
                setSelectedSurah(null);
              }}
              className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-emerald-950/60 text-amber-200 hover:bg-emerald-900 cursor-pointer"
              aria-label="Kembali ke daftar 114 surah"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs text-amber-300">
                Surah ke-{selectedSurah.number} · {selectedSurah.revelationType} ·{' '}
                {selectedSurah.ayatCount} Ayat
              </p>
              <div className="mt-1 flex flex-wrap items-baseline gap-3">
                <h2 className="font-display text-3xl font-bold text-white">
                  {selectedSurah.nameLatin}
                </h2>
                <span className="font-arabic text-2xl text-amber-200" lang="ar">
                  {selectedSurah.nameArabic}
                </span>
              </div>
              <p className="text-xs text-emerald-100/80 mt-0.5">Arti: {selectedSurah.arti}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-emerald-950/60 p-1 self-start sm:self-auto">
            {(
              [
                { id: 'normal', label: 'Kecil' },
                { id: 'large', label: 'Sedang' },
                { id: 'xlarge', label: 'Besar' },
              ] as const
            ).map((sz) => (
              <button
                key={sz.id}
                type="button"
                onClick={() => setFontScale(sz.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  fontScale === sz.id
                    ? 'bg-amber-400 text-emerald-950'
                    : 'text-emerald-100/80 hover:text-white'
                }`}
              >
                {sz.label}
              </button>
            ))}
          </div>
        </div>

        {/* Full Surah Audio Player & Sequential Ayah Recitation */}
        <div className="rounded-2xl border border-amber-500/30 bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
                <Volume2 className="h-4 w-4" />
                <span>Murottal Full Surah {selectedSurah.nameLatin}</span>
              </div>
              <p className="text-xs text-emerald-900/70">
                Dengarkan bacaan penuh satu surah dari awal hingga akhir atau putar beruntun per ayat.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Pilih Qari Murottal"
                value={selectedQariId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedQariId(nextId);
                  if (fullSurahStatus === 'playing' || fullSurahStatus === 'paused') {
                    void handleToggleFullSurah(nextId);
                  }
                }}
                className="min-h-[44px] rounded-xl border border-emerald-900/15 bg-[#FBF9F2] px-3.5 py-2 text-xs font-semibold text-emerald-950 focus:border-emerald-700 focus:outline-none"
              >
                {QURAN_QARI_OPTIONS.map((q) => (
                  <option key={q.id} value={q.id}>
                    Qari: {q.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => void handleToggleFullSurah()}
                disabled={fullSurahStatus === 'loading'}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#044E3B] px-4 py-2.5 text-xs font-semibold text-amber-100 hover:bg-[#065F46] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {fullSurahStatus === 'playing' ? (
                  <>
                    <Pause className="h-4 w-4" />
                    <span>Jeda Full Surah</span>
                  </>
                ) : fullSurahStatus === 'paused' ? (
                  <>
                    <Play className="h-4 w-4" />
                    <span>Lanjut Full Surah</span>
                  </>
                ) : fullSurahStatus === 'loading' ? (
                  <span>Memuat Audio...</span>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    <span>Putar Full Surah</span>
                  </>
                )}
              </button>

              {fullSurahStatus !== 'idle' && (
                <button
                  type="button"
                  onClick={stopFullSurahAudio}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>Hentikan</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleToggleSequentialAyah()}
                disabled={ayahs.length === 0}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sequentialMode
                    ? 'border-amber-500 bg-amber-500 text-emerald-950'
                    : 'border-emerald-900/15 bg-white text-emerald-950 hover:bg-emerald-50'
                }`}
              >
                {sequentialMode ? (
                  <>
                    <Square className="h-3.5 w-3.5 fill-current" />
                    <span>Henti Beruntun (Ayat {playingAyah || 1})</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>Putar Ayat Beruntun</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {fullSurahStatus !== 'idle' && (
            <div className="rounded-xl border border-emerald-900/10 bg-[#FBF9F2] p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs text-emerald-900/80">
                <span className="font-semibold">
                  Sedang Memutar: QS. {selectedSurah.nameLatin} (Full Surah)
                </span>
                <span className="font-mono tabular-nums">
                  {formatAudioDuration(fullSurahCurrent)} / {formatAudioDuration(fullSurahDuration)}
                </span>
              </div>
              <input
                type="range"
                aria-label="Progres audio surah penuh"
                min={0}
                max={fullSurahDuration > 0 ? fullSurahDuration : 100}
                value={fullSurahCurrent}
                onChange={(e) => handleSeekFullSurah(Number(e.target.value))}
                className="w-full accent-[#044E3B] cursor-pointer"
              />
            </div>
          )}

          {fullAudioError && (
            <p className="text-xs text-red-700">{fullAudioError}</p>
          )}
        </div>

        {/* Bismillah header except At-Taubah (9) & Al-Fatihah (1) */}
        {selectedSurah.number !== 1 && selectedSurah.number !== 9 && (
          <div className="rounded-2xl border border-emerald-900/10 bg-white py-5 text-center">
            <p className="font-arabic text-3xl text-emerald-950" lang="ar">
              بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
            </p>
          </div>
        )}

        {loading && (
          <div className="rounded-2xl border border-emerald-900/10 bg-white p-10 text-center text-sm text-emerald-900/70">
            Memuat ayat-ayat Surah {selectedSurah.nameLatin}...
          </div>
        )}

        {errorMsg && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-800">
            {errorMsg}
          </div>
        )}

        {/* Ayahs List */}
        <div className="space-y-4">
          {ayahs.map((ayah) => {
            const isMarked =
              lastRead?.surahNumber === selectedSurah.number &&
              lastRead?.ayahNumber === ayah.nomorAyat;
            const isPlaying = playingAyah === ayah.nomorAyat;

            return (
              <article
                id={`ayah-${ayah.nomorAyat}`}
                key={ayah.nomorAyat}
                className={`rounded-2xl border p-5 sm:p-6 transition-colors ${
                  isMarked
                    ? 'border-amber-500 bg-amber-50/50'
                    : 'border-emerald-900/10 bg-white'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-900/10 pb-3">
                  <span className="font-mono text-xs font-semibold tabular-nums text-emerald-900">
                    QS. {selectedSurah.nameLatin} : {ayah.nomorAyat}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handlePlayAyah(ayah)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        isPlaying
                          ? 'bg-amber-500 text-emerald-950'
                          : 'border border-emerald-900/15 bg-white text-emerald-900 hover:bg-emerald-50'
                      }`}
                    >
                      {isPlaying ? (
                        <>
                          <Square className="h-3 w-3 fill-current" />
                          <span>Henti</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3" />
                          <span>Dengar Ayat</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void saveLastRead(
                          selectedSurah.number,
                          selectedSurah.nameLatin,
                          ayah.nomorAyat,
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        isMarked
                          ? 'bg-emerald-900 text-amber-200'
                          : 'border border-emerald-900/15 bg-white text-emerald-900 hover:bg-emerald-50'
                      }`}
                    >
                      {isMarked ? (
                        <>
                          <BookmarkCheck className="h-3.5 w-3.5" />
                          <span>Terakhir Dibaca</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5" />
                          <span>Tandai Bacaan</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <p className={`mt-5 font-arabic text-right text-emerald-950 ${arabicSizeClass}`} lang="ar">
                  {ayah.teksArab}
                </p>

                {ayah.teksLatin && (
                  <p className="mt-4 text-sm font-medium text-amber-800 leading-relaxed">
                    {ayah.teksLatin}
                  </p>
                )}

                <p className="mt-2 text-sm text-emerald-950/85 leading-relaxed">
                  {ayah.teksIndonesia}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Banner with Rehal Manuscript & Last Read Bookmark */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-8 relative overflow-hidden rounded-3xl border border-emerald-900/15 bg-[#033A2C] text-white p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-amber-300">Mushaf Digital · 114 Surah Lengkap</p>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-white">
              Al-Qur&apos;an Al-Karim
            </h2>
            <p className="mt-2 text-sm text-emerald-100/85 max-w-xl leading-relaxed">
              Lengkap 114 surah dengan teks Arab Utsmani, transliterasi Latin, terjemahan resmi
              Bahasa Indonesia, murottal full surah dari 6 Qari pilihan maupun per ayat, serta
              penanda terakhir dibaca.
            </p>
          </div>

          {lastRead ? (
            <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-amber-400/35 bg-emerald-950/65 p-4">
              <div>
                <p className="text-xs text-amber-200/85">Penanda Terakhir Dibaca</p>
                <p className="text-base font-bold text-white mt-0.5">
                  QS. {lastRead.surahName} · Ayat {lastRead.ayahNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const found = QURAN_SURAHS.find((s) => s.number === lastRead.surahNumber);
                  if (found) void openSurah(found, lastRead.ayahNumber);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-semibold text-emerald-950 hover:bg-amber-400 transition-colors cursor-pointer shrink-0"
              >
                <BookOpen className="h-4 w-4" />
                <span>Lanjut Membaca</span>
              </button>
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-amber-400/20 bg-emerald-950/45 p-4 text-xs text-emerald-100/80">
              Belum ada penanda terakhir dibaca. Buka salah satu surah dan ketuk{' '}
              <strong>&ldquo;Tandai Bacaan&rdquo;</strong> pada ayat mana saja.
            </div>
          )}
        </div>

        <div className="lg:col-span-4 overflow-hidden rounded-3xl border border-emerald-900/10 bg-white">
          <img
            src="/src/assets/images/quran_rehal_gold_1797430664790.jpg"
            alt="Mushaf Al-Quran di atas rehal kayu"
            referrerPolicy="no-referrer"
            className="h-full min-h-[200px] w-full object-cover"
          />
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
            placeholder="Cari surah (contoh: Al-Kahfi, Yasin, 67)..."
            className="w-full rounded-xl border border-emerald-900/15 bg-white py-2.5 pl-10 pr-4 text-sm text-emerald-950 focus:border-emerald-700 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-emerald-950/5 p-1">
          {(['Semua', 'Makkiyah', 'Madaniyah'] as const).map((rev) => (
            <button
              key={rev}
              type="button"
              onClick={() => setRevelationFilter(rev)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                revelationFilter === rev
                  ? 'bg-white text-emerald-950 shadow-sm'
                  : 'text-emerald-900/70 hover:text-emerald-950'
              }`}
            >
              {rev}
            </button>
          ))}
        </div>
      </div>

      {/* 114 Surahs Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filteredSurahs.map((surah) => (
          <button
            key={surah.number}
            type="button"
            onClick={() => void openSurah(surah)}
            className="flex items-center justify-between gap-4 rounded-2xl border border-emerald-900/10 bg-white p-4 text-left hover:border-amber-500/60 hover:bg-emerald-50/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-950/5 font-mono text-xs font-bold tabular-nums text-emerald-900">
                {surah.number}
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-emerald-950 truncate">{surah.nameLatin}</p>
                <p className="text-xs text-emerald-900/65 truncate">
                  {surah.arti} · {surah.ayatCount} Ayat · {surah.revelationType}
                </p>
              </div>
            </div>

            <span className="font-arabic text-xl text-emerald-900 shrink-0" lang="ar">
              {surah.nameArabic}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
