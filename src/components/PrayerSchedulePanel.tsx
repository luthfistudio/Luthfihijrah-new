import React, { useMemo, useState } from 'react';
import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan';
import {
  AlertTriangle,
  Bell,
  BellOff,
  BellRing,
  BookMarked,
  CalendarDays,
  Compass,
  HandHeart,
  LocateFixed,
  MapPin,
  Play,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { ADZAN_TRACKS, CITIES, type CityOption } from '../data/cities';
import { speakArabicLesson, type AdzanPhase } from '../lib/audioEngine';
import { formatIndonesianFullDate, getHijriDate } from '../lib/hijriCalendar';
import { toQuranicSukun } from '../lib/arabicFormat';

interface PrayerSchedulePanelProps {
  selectedCity: CityOption;
  onSelectCity: (city: CityOption) => void;
  onDetectGps: () => void;
  gpsLoading: boolean;
  gpsError: string;
  now: Date;
  selectedTrackId: string;
  onSelectTrack: (trackId: string) => void;
  bedukEnabled: boolean;
  onToggleBeduk: (val: boolean) => void;
  autoAdzanEnabled: boolean;
  onToggleAutoAdzan: (val: boolean) => void;
  adzanNotifActive: boolean;
  adzanNotifNote: string;
  onToggleAdzanNotif: (active: boolean) => void;
  adzanPhase: AdzanPhase;
  adzanError?: string;
  adzanAutoplayBlocked?: boolean;
  onTestFullAdzan: () => void;
  onPlayAdzanNow: () => void;
  onPlayAdzanTrack: (url: string) => void;
  onStopAudio: () => void;
  onOpenIbadahTool?: (tool: 'praktek' | 'tasbih' | 'kiblat' | 'kalender' | 'pengingat') => void;
}

const HIDAYAH_DALIL_LIST = [
  {
    id: 'ali-imran-8',
    label: "QS. Ali 'Imran: 8",
    title: 'Dalil Memohon Keteguhan Hidayah agar Tetap dalam Agama',
    arabic:
      'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ',
    latin:
      'Rabbanā lā tuzigh qulūbanā ba‘da iż hadaitanā wa hab lanā mil-ladunka raḥmah, innaka antal-wahhāb.',
    meaning:
      'Ya Tuhan kami, janganlah Engkau jadikan hati kami condong kepada kesesatan sesudah Engkau beri petunjuk kepada kami, dan karuniakanlah kepada kami rahmat dari sisi-Mu; karena sesungguhnya Engkaulah Maha Pemberi (karunia).',
    source: "Al-Qur'an · Surah Ali 'Imran Ayat 8",
  },
  {
    id: 'al-fatihah-6',
    label: 'QS. Al-Fatihah: 6–7',
    title: 'Dalil Memohon Petunjuk Jalan yang Lurus Setiap Waktu',
    arabic:
      'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
    latin:
      'Ihdinaṣ-ṣirāṭal-mustaqīm. Ṣirāṭallażīna an‘amta ‘alaihim ghairil-maghḍūbi ‘alaihim wa laḍ-ḍāllīn.',
    meaning:
      'Tunjukilah kami jalan yang lurus, (yaitu) jalan orang-orang yang telah Engkau anugerahkan nikmat kepada mereka; bukan (jalan) mereka yang dimurkai dan bukan (pula jalan) mereka yang sesat.',
    source: "Al-Qur'an · Surah Al-Fatihah Ayat 6–7",
  },
  {
    id: 'hr-tirmidzi-2140',
    label: 'HR. Tirmidzi: 2140',
    title: 'Doa Rasulullah SAW agar Diteguhkan Hati di Atas Agama Islam',
    arabic: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ',
    latin: 'Yā muqallibal-qulūbi ṡabbit qalbī ‘alā dīnik.',
    meaning:
      'Wahai Dzat Yang membolak-balikkan hati, teguhkanlah hatiku di atas agama-Mu.',
    source: 'Hadits Riwayat Tirmidzi no. 2140 · Shahih',
  },
] as const;

function formatTime(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone,
    }).format(date);
  } catch {
    return date.toTimeString().slice(0, 5);
  }
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}

export const PrayerSchedulePanel: React.FC<PrayerSchedulePanelProps> = ({
  selectedCity,
  onSelectCity,
  onDetectGps,
  gpsLoading,
  gpsError,
  now,
  selectedTrackId,
  onSelectTrack,
  bedukEnabled,
  onToggleBeduk,
  autoAdzanEnabled,
  onToggleAutoAdzan,
  adzanNotifActive,
  adzanNotifNote,
  onToggleAdzanNotif,
  adzanPhase,
  adzanError,
  adzanAutoplayBlocked,
  onTestFullAdzan,
  onPlayAdzanNow,
  onPlayAdzanTrack,
  onStopAudio,
  onOpenIbadahTool,
}) => {
  const [cityQuery, setCityQuery] = useState('');
  const [dalilIdx, setDalilIdx] = useState(0);
  const [setupTab, setSetupTab] = useState<'adzan' | 'city'>('adzan');

  const activeDalil = HIDAYAH_DALIL_LIST[dalilIdx] || HIDAYAH_DALIL_LIST[0];
  const todayHijri = useMemo(() => getHijriDate(now), [now]);
  const todayIndo = useMemo(() => formatIndonesianFullDate(now), [now]);

  const { prayers, imsyakTime, nextName, nextTime, countdownText } = useMemo(() => {
    const coords = new Coordinates(selectedCity.lat, selectedCity.lng);
    const params = CalculationMethod.Singapore();
    params.madhab = Madhab.Shafi;
    const todayTimes = new PrayerTimes(coords, now, params);
    const imsyakDate = new Date(todayTimes.fajr.getTime() - 10 * 60 * 1000);

    const list = [
      { key: 'imsyak', name: 'Imsyak', time: imsyakDate, isPrayer: false, desc: '10 mnt sblm Subuh' },
      { key: 'fajr', name: 'Subuh', time: todayTimes.fajr, isPrayer: true, desc: 'Waktu Wajib' },
      { key: 'sunrise', name: 'Terbit', time: todayTimes.sunrise, isPrayer: false, desc: 'Matahari Terbit' },
      { key: 'dhuhr', name: 'Dzuhur', time: todayTimes.dhuhr, isPrayer: true, desc: 'Waktu Wajib' },
      { key: 'asr', name: 'Ashar', time: todayTimes.asr, isPrayer: true, desc: 'Waktu Wajib' },
      { key: 'maghrib', name: 'Maghrib', time: todayTimes.maghrib, isPrayer: true, desc: 'Waktu Wajib' },
      { key: 'isha', name: 'Isya', time: todayTimes.isha, isPrayer: true, desc: 'Waktu Wajib' },
    ];

    let upcoming = list.find((p) => p.isPrayer && p.time.getTime() > now.getTime());
    if (!upcoming) {
      const tomorrow = new Date(now.getTime() + 86400000);
      const tomorrowTimes = new PrayerTimes(coords, tomorrow, params);
      upcoming = {
        key: 'fajr',
        name: 'Subuh',
        time: tomorrowTimes.fajr,
        isPrayer: true,
        desc: 'Waktu Wajib',
      };
    }

    return {
      prayers: list,
      imsyakTime: imsyakDate,
      nextName: upcoming.name,
      nextTime: upcoming.time,
      countdownText: formatCountdown(upcoming.time.getTime() - now.getTime()),
    };
  }, [now, selectedCity]);

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return CITIES;
    return CITIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.province.toLowerCase().includes(q),
    );
  }, [cityQuery]);

  const activeTrack = ADZAN_TRACKS.find((t) => t.id === selectedTrackId) || ADZAN_TRACKS[0];

  return (
    <div className="space-y-6">
      {/* 1. Topmost Hidayah & Istiqamah Dalil Section (Compact & Readable) */}
      <section
        aria-label="Dalil Hidayah agar Tetap dalam Beragama"
        className="rounded-2xl border border-amber-500/30 bg-white p-5 space-y-3.5"
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <BookMarked className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-medium text-emerald-900/65">{activeDalil.source}</p>
              <h2 className="font-display text-lg sm:text-xl font-bold text-emerald-950">
                {activeDalil.title}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-emerald-950/5 p-1">
              {HIDAYAH_DALIL_LIST.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDalilIdx(idx)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    dalilIdx === idx
                      ? 'bg-[#044E3B] text-amber-100 shadow-sm'
                      : 'text-emerald-900/75 hover:text-emerald-950'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => speakArabicLesson(activeDalil.arabic, activeDalil.latin)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-emerald-900/15 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-950 hover:bg-emerald-900 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>Dengarkan</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-amber-500/20 bg-[#FBF6EA] p-4 sm:p-5 space-y-2.5">
          <p
            className="font-arabic text-2xl sm:text-3xl text-emerald-950 text-right leading-[2.85] py-1"
            lang="ar"
          >
            {toQuranicSukun(activeDalil.arabic)}
          </p>
          <p className="text-xs sm:text-sm font-semibold text-emerald-900">{activeDalil.latin}</p>
          <p className="text-xs sm:text-sm text-emerald-950/85 leading-relaxed">
            &ldquo;{activeDalil.meaning}&rdquo;
          </p>
        </div>
      </section>

      {/* 2. Hero Schedule & Mobile Adzan Controls */}
      <div className="relative overflow-hidden rounded-3xl border border-emerald-900/15 bg-[#033A2C] text-white shadow-sm">
        <img
          src="/src/assets/images/hero_mosque_emerald_1797430664377.jpg"
          alt="Arsitektur masjid islami bernuansa emerald dan emas"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#022C22]/95 via-[#033A2C]/88 to-[#022C22]/80" />

        <div className="relative grid grid-cols-1 gap-6 p-5 sm:p-7 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-amber-200">
              <MapPin className="h-3.5 w-3.5" />
              <span>
                {selectedCity.name}, {selectedCity.province}
              </span>
              <span aria-hidden="true">·</span>
              <span>{todayIndo}</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-amber-300">{todayHijri.formatted}</span>
            </div>

            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight [text-wrap:balance]">
              Jadwal Sholat &amp; Adzan Harian
            </h2>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onDetectGps}
                disabled={gpsLoading}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-emerald-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LocateFixed className={`h-4 w-4 ${gpsLoading ? 'animate-spin' : ''}`} />
                <span>{gpsLoading ? 'Deteksi GPS...' : 'Lokasi GPS'}</span>
              </button>

              <button
                type="button"
                onClick={onTestFullAdzan}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-300/45 bg-emerald-950/75 px-4 py-2 text-xs font-semibold text-amber-100 hover:bg-emerald-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Volume2 className="h-4 w-4 text-amber-300" />
                <span>Tes Notice &amp; Suara Adzan</span>
              </button>

              <div
                role="tablist"
                aria-label="Status Notifikasi Adzan"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-amber-300/35 bg-emerald-950/75 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={adzanNotifActive}
                  onClick={() => onToggleAdzanNotif(true)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    adzanNotifActive
                      ? 'bg-amber-400 text-emerald-950 shadow-sm'
                      : 'text-emerald-100/80 hover:text-white'
                  }`}
                >
                  <BellRing className="h-3.5 w-3.5" />
                  <span>Aktif</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={!adzanNotifActive}
                  onClick={() => onToggleAdzanNotif(false)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    !adzanNotifActive
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'text-emerald-100/80 hover:text-white'
                  }`}
                >
                  <BellOff className="h-3.5 w-3.5" />
                  <span>Non Aktif</span>
                </button>
              </div>
            </div>

            {adzanNotifNote && <p className="text-xs text-amber-200/90">{adzanNotifNote}</p>}
            {gpsError && <p className="text-xs text-amber-300">{gpsError}</p>}
          </div>

          {/* Countdown Card */}
          <div className="lg:col-span-5 rounded-2xl border border-amber-400/30 bg-[#02241B]/85 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-amber-200/85">Menuju Waktu Sholat</span>
              <span className="font-mono tabular-nums text-emerald-100/85">
                Imsyak {formatTime(imsyakTime, selectedCity.timeZone)}
              </span>
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="font-display text-3xl font-bold text-white">{nextName}</span>
              <span className="font-mono text-lg font-semibold tabular-nums text-amber-300">
                {formatTime(nextTime, selectedCity.timeZone)}
              </span>
            </div>
            <div className="mt-4 border-t border-amber-400/20 pt-3.5">
              <p className="text-[11px] text-emerald-100/70">Hitung mundur adzan ({activeTrack.name})</p>
              <p className="mt-1 font-mono text-3xl sm:text-4xl font-bold tracking-wider tabular-nums text-amber-300">
                {countdownText}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Autoplay Fallback / Audio Error Banner */}
      {(adzanError || adzanAutoplayBlocked) && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-amber-500/50 bg-amber-50 px-5 py-4 text-emerald-950">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm space-y-0.5">
              <p className="font-semibold">
                {adzanError || 'Browser HP menahan pemutaran otomatis suara Adzan.'}
              </p>
              <p className="text-emerald-900/75">
                Ketuk tombol di samping untuk memutar kumandang {activeTrack.name} sekarang.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onPlayAdzanNow}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#044E3B] px-4 py-2 text-xs font-semibold text-amber-100 hover:bg-[#065F46] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="h-4 w-4" />
            <span>Putar Suara Adzan Sekarang</span>
          </button>
        </div>
      )}

      {/* Live Audio Phase Notice */}
      {adzanPhase !== 'idle' && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-emerald-700/30 bg-emerald-50 px-5 py-4 text-emerald-950">
          <div className="flex items-center gap-3">
            <Volume2 className="h-5 w-5 text-emerald-800 shrink-0" />
            <div className="text-sm">
              <p className="font-semibold">
                {adzanPhase === 'beduk' && 'Memukul Beduk Peringatan Masuk Waktu Sholat...'}
                {adzanPhase === 'voice' &&
                  '"Kita akan mendengarkan suara adzan dari Luthfi Hijrah"'}
                {adzanPhase === 'adzan' && `Mengumandangkan ${activeTrack.name}...`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onStopAudio}
            className="self-start sm:self-auto min-h-[40px] rounded-xl bg-emerald-900 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
          >
            Hentikan Suara
          </button>
        </div>
      )}

      {/* 3. 7 Prayer & Imsyak Times Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {prayers.map((p) => {
          const isNext = p.isPrayer && p.name === nextName;
          const isImsyak = p.key === 'imsyak';
          return (
            <div
              key={p.key}
              className={`rounded-2xl border p-4 transition-colors ${
                isNext
                  ? 'border-amber-500 bg-[#044E3B] text-white shadow-sm'
                  : isImsyak
                    ? 'border-amber-500/40 bg-[#FBF6EA] text-emerald-950'
                    : 'border-emerald-900/10 bg-white text-emerald-950'
              }`}
            >
              <p
                className={`text-xs font-medium ${
                  isNext ? 'text-amber-200' : isImsyak ? 'text-amber-800' : 'text-emerald-900/65'
                }`}
              >
                {p.name}
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold tabular-nums">
                {formatTime(p.time, selectedCity.timeZone)}
              </p>
              <p
                className={`mt-1 text-[11px] ${
                  isNext ? 'text-emerald-100/85' : 'text-emerald-900/55'
                }`}
              >
                {isNext ? 'Berikutnya' : p.desc}
              </p>
            </div>
          );
        })}
      </div>

      {/* 4. Quick Feature Shortcuts (Simple & Easy to Understand) */}
      {onOpenIbadahTool && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {(
            [
              { id: 'praktek', label: 'Wudhu & Sholat', sub: 'Niat & tata cara', icon: HandHeart },
              { id: 'tasbih', label: 'Tasbih Digital', sub: 'Dzikir & bacaan', icon: Sparkles },
              { id: 'kiblat', label: 'Arah Kiblat', sub: 'Kompas Ka’bah', icon: Compass },
              { id: 'kalender', label: 'Kalender Hijriyah', sub: 'Hijriah & Masehi', icon: CalendarDays },
              { id: 'pengingat', label: 'Pengingat Ibadah', sub: 'Alarm & notifikasi', icon: Bell },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenIbadahTool(item.id)}
                className="flex items-center gap-3 rounded-2xl border border-emerald-900/10 bg-white p-3.5 text-left hover:border-amber-500/60 hover:bg-emerald-50/40 transition-colors cursor-pointer"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#044E3B] text-amber-200">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-emerald-950 truncate">{item.label}</p>
                  <p className="text-[11px] text-emerald-900/60 truncate">{item.sub}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* 5. Consolidated Settings Card: 6 Suara Adzan OR Pilih Kota */}
      <div className="rounded-2xl border border-emerald-900/10 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl font-bold text-emerald-950">
              {setupTab === 'adzan'
                ? 'Suara Adzan MP3 & Alarm Beduk'
                : 'Pilih Kota / Wilayah Jadwal Sholat'}
            </h3>
            <p className="text-xs text-emerald-900/70 mt-0.5">
              {setupTab === 'adzan'
                ? 'Aktif saat waktu sholat tiba (sudah tersimpan offline di perangkat).'
                : `Kota aktif: ${selectedCity.name}, ${selectedCity.province}`}
            </p>
          </div>

          <div className="inline-flex rounded-xl bg-emerald-950/5 p-1 self-start">
            <button
              type="button"
              onClick={() => setSetupTab('adzan')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                setupTab === 'adzan'
                  ? 'bg-[#044E3B] text-amber-100 shadow-sm'
                  : 'text-emerald-900/75 hover:text-emerald-950'
              }`}
            >
              6 Suara Adzan
            </button>
            <button
              type="button"
              onClick={() => setSetupTab('city')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                setupTab === 'city'
                  ? 'bg-[#044E3B] text-amber-100 shadow-sm'
                  : 'text-emerald-900/75 hover:text-emerald-950'
              }`}
            >
              Pilih Kota
            </button>
          </div>
        </div>

        {setupTab === 'adzan' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center justify-between rounded-xl border border-emerald-900/10 bg-emerald-50/50 p-3.5 cursor-pointer">
                <div className="pr-3">
                  <p className="text-xs font-semibold text-emerald-950">Adzan Otomatis 5 Waktu</p>
                  <p className="text-[11px] text-emerald-900/70">Putar suara saat waktu sholat tiba</p>
                </div>
                <input
                  type="checkbox"
                  checked={autoAdzanEnabled}
                  onChange={(e) => onToggleAutoAdzan(e.target.checked)}
                  className="h-5 w-5 accent-emerald-800"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-emerald-900/10 bg-emerald-50/50 p-3.5 cursor-pointer">
                <div className="pr-3">
                  <p className="text-xs font-semibold text-emerald-950">Beduk + Suara Pengantar</p>
                  <p className="text-[11px] text-emerald-900/70">
                    Bunyi beduk &amp; pengantar sebelum adzan
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={bedukEnabled}
                  onChange={(e) => onToggleBeduk(e.target.checked)}
                  className="h-5 w-5 accent-emerald-800"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {ADZAN_TRACKS.map((track, idx) => {
                const selected = track.id === selectedTrackId;
                return (
                  <div
                    key={track.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                      selected
                        ? 'border-amber-500 bg-amber-50/60'
                        : 'border-emerald-900/10 hover:bg-emerald-50/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectTrack(track.id)}
                      className="flex flex-1 items-center gap-3 text-left cursor-pointer min-w-0"
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                          selected
                            ? 'bg-emerald-900 text-amber-300'
                            : 'bg-emerald-950/5 text-emerald-900'
                        }`}
                      >
                        0{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-emerald-950 truncate">{track.name}</p>
                        <p className="text-xs text-emerald-900/65 truncate">
                          {track.muezzin} · {track.durationHint}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onSelectTrack(track.id);
                        onPlayAdzanTrack(track.url);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-900/15 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-900 hover:text-white transition-colors shrink-0 cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Putar</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <input
              type="text"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder="Cari kota (misal: Jakarta, Bandung, Surabaya, Makassar)..."
              className="w-full min-h-[44px] rounded-xl border border-emerald-900/15 px-3.5 py-2.5 text-sm text-emerald-950 focus:border-emerald-700 focus:outline-none"
            />
            <div className="max-h-64 overflow-y-auto divide-y divide-emerald-900/10 rounded-xl border border-emerald-900/10">
              {filteredCities.map((city) => {
                const active = city.id === selectedCity.id;
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => onSelectCity(city)}
                    className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm transition-colors cursor-pointer ${
                      active ? 'bg-emerald-900 text-white' : 'hover:bg-emerald-50 text-emerald-950'
                    }`}
                  >
                    <div>
                      <p className="font-semibold">{city.name}</p>
                      <p className={`text-xs ${active ? 'text-emerald-100/80' : 'text-emerald-900/60'}`}>
                        {city.province}
                      </p>
                    </div>
                    <span className={`font-mono text-xs ${active ? 'text-amber-300' : 'text-emerald-900/50'}`}>
                      {city.timeZone.replace('Asia/', '')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
