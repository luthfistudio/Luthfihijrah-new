import React, { useState } from 'react';
import { Bell, BellRing, CheckCircle2, Clock } from 'lucide-react';
import {
  dispatchIslamicNotification,
  dispatchRandomHadithNotification,
  requestBrowserNotificationPermission,
  type ReminderSettings,
} from '../lib/notifications';

interface ReminderSettingsPanelProps {
  settings: ReminderSettings;
  onChange: (next: ReminderSettings) => void;
  onTestFullAdzan?: () => void;
}

export const ReminderSettingsPanel: React.FC<ReminderSettingsPanelProps> = ({
  settings,
  onChange,
  onTestFullAdzan,
}) => {
  const [perm, setPerm] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });
  const [feedback, setFeedback] = useState('');

  const handleEnableNotifications = async () => {
    const res = await requestBrowserNotificationPermission();
    setPerm(res);
    if (res === 'granted') {
      await dispatchIslamicNotification(
        'Luthfi Hijrah — Pengingat Aktif',
        'Notifikasi Adzan, Tilawah Subuh & Maghrib, Mengaji Harian, serta Doa Pagi & Sore telah aktif.',
      );
      setFeedback('Izin notifikasi browser aktif dan notifikasi uji telah dikirim.');
    } else if (res === 'denied') {
      setFeedback('Izin notifikasi ditolak browser. Aktifkan melalui ikon gembok di bilah alamat.');
    } else {
      setFeedback('Browser ini tidak mendukung Web Notification API.');
    }
  };

  const handleTestItem = async (title: string, body: string, silent = false) => {
    if (perm !== 'granted') {
      const res = await requestBrowserNotificationPermission();
      setPerm(res);
    }
    const sent = await dispatchIslamicNotification(title, body, undefined, { silent });
    setFeedback(
      sent
        ? `Notifikasi uji "${title}" berhasil dikirim.`
        : 'Suara pengingat diputar (aktifkan izin notifikasi browser untuk pop-up sistem).',
    );
  };

  const handleTestRandomHadith = async (slot: 'Pagi' | 'Malam') => {
    if (perm !== 'granted') {
      const res = await requestBrowserNotificationPermission();
      setPerm(res);
    }
    const { sent, title, body } = await dispatchRandomHadithNotification(slot);
    setFeedback(
      sent
        ? `Terkirim: ${title} — ${body}`
        : `Contoh Hadits ${slot}: ${title} — ${body} (aktifkan izin notifikasi browser untuk pop-up sistem).`,
    );
  };

  const schedules: Array<{
    key: 'quranSubuh' | 'quranMaghrib' | 'mengajiHarian' | 'doaPagi' | 'doaSore';
    timeKey: 'quranSubuhTime' | 'quranMaghribTime' | 'mengajiHarianTime' | 'doaPagiTime' | 'doaSoreTime';
    title: string;
    desc: string;
    sampleBody: string;
  }> = [
    {
      key: 'quranSubuh',
      timeKey: 'quranSubuhTime',
      title: "Baca Al-Qur'an Ba'da Subuh",
      desc: 'Pengingat tilawah Al-Qur’an di waktu fajar yang penuh keberkahan.',
      sampleBody: "Waktunya tilawah Al-Qur'an Ba'da Subuh bersama Luthfi Hijrah.",
    },
    {
      key: 'quranMaghrib',
      timeKey: 'quranMaghribTime',
      title: "Baca Al-Qur'an Ba'da Maghrib",
      desc: 'Pengingat membaca ayat suci Al-Qur’an antara Maghrib dan Isya.',
      sampleBody: "Saatnya melanjutkan bacaan Al-Qur'an Ba'da Maghrib Anda.",
    },
    {
      key: 'mengajiHarian',
      timeKey: 'mengajiHarianTime',
      title: 'Mengaji Harian (Iqra & Tajwid)',
      desc: 'Pengingat latihan makhraj huruf hijaiyah, Iqra, dan kaidah tajwid.',
      sampleBody: 'Ayo luangkan 10 menit belajar mengaji Iqra & Tajwid hari ini.',
    },
    {
      key: 'doaPagi',
      timeKey: 'doaPagiTime',
      title: 'Dzikir & Doa Pagi',
      desc: 'Pengingat membaca doa perlindungan dan dzikir pagi sebelum beraktivitas.',
      sampleBody: 'Awali pagi dengan Dzikir & Doa Pagi agar senantiasa dalam lindungan Allah.',
    },
    {
      key: 'doaSore',
      timeKey: 'doaSoreTime',
      title: 'Dzikir & Doa Sore',
      desc: 'Pengingat membaca dzikir petang dan doa syukur menjelang malam.',
      sampleBody: 'Waktunya Dzikir & Doa Sore untuk ketenangan hati di penghujung hari.',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-emerald-900/15 bg-[#044E3B] p-6 text-white">
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-bold text-amber-100">
            Pengingat Ibadah &amp; Notifikasi Browser
          </h2>
          <p className="text-sm text-emerald-100/80 max-w-xl">
            Atur pengingat otomatis untuk setiap waktu Adzan, tilawah Subuh &amp; Maghrib, mengaji
            harian, serta doa pagi dan sore.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleEnableNotifications()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-xs font-semibold text-emerald-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <BellRing className="h-4 w-4" />
          <span>
            {perm === 'granted' ? 'Notifikasi Browser Aktif' : 'Aktifkan Notifikasi Browser'}
          </span>
        </button>
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Adzan 5 Waktu Card */}
      <div className="rounded-2xl border border-emerald-900/10 bg-white p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-emerald-950">Notifikasi &amp; Suara Adzan (5 Waktu)</h3>
          <p className="text-xs text-emerald-900/70">
            Mengirim notice dan memutar beduk + pengantar + suara adzan lengkap saat masuk waktu sholat.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onTestFullAdzan && (
            <button
              type="button"
              onClick={() => {
                onTestFullAdzan();
                void handleTestItem(
                  'Waktu Sholat Telah Tiba — Luthfi Hijrah',
                  'Memutar beduk, suara pengantar, dan kumandang adzan.',
                  true,
                );
              }}
              className="rounded-lg bg-[#044E3B] px-3 py-2 text-xs font-semibold text-amber-100 hover:bg-[#065F46] cursor-pointer"
            >
              Tes Notice + Adzan (HP)
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              void handleTestItem(
                'Waktu Sholat Telah Tiba — Luthfi Hijrah',
                'Mari bersiap menunaikan sholat fardhu tepat waktu.',
              )
            }
            className="rounded-lg border border-emerald-900/15 px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 cursor-pointer"
          >
            Tes Notice Saja
          </button>
          <input
            type="checkbox"
            checked={settings.adzanAlert}
            onChange={(e) => onChange({ ...settings, adzanAlert: e.target.checked })}
            className="h-5 w-5 accent-emerald-800 cursor-pointer"
          />
        </div>
      </div>

      {/* Custom Time Reminders */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {schedules.map((item) => (
          <div
            key={item.key}
            className="rounded-2xl border border-emerald-900/10 bg-white p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-emerald-950">{item.title}</h3>
                <p className="mt-1 text-xs text-emerald-900/70 leading-relaxed">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={settings[item.key]}
                onChange={(e) => onChange({ ...settings, [item.key]: e.target.checked })}
                className="mt-1 h-5 w-5 accent-emerald-800 cursor-pointer shrink-0"
              />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-emerald-900/10 pt-3.5">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-emerald-900">
                <Clock className="h-4 w-4 text-amber-600" />
                <span>Jam Pengingat:</span>
                <input
                  type="time"
                  value={settings[item.timeKey]}
                  onChange={(e) => onChange({ ...settings, [item.timeKey]: e.target.value })}
                  className="rounded-lg border border-emerald-900/15 px-2.5 py-1 font-mono text-xs text-emerald-950 focus:border-emerald-700 focus:outline-none"
                />
              </label>

              <button
                type="button"
                onClick={() => void handleTestItem(item.title, item.sampleBody)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-900/15 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-50 cursor-pointer"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>Tes</span>
              </button>
            </div>
          </div>
        ))}

        {/* Random Pagi & Malam Hadith Reminders (Synced to 9 Kutubut Tis'ah Books) */}
        {(
          [
            {
              key: 'hadithPagi',
              timeKey: 'hadithPagiTime',
              slot: 'Pagi',
              title: 'Notice Hadits Acak Pagi',
              desc: 'Mengirimkan 1 riwayat hadits pilihan secara acak setiap pagi dari 9 kitab Kutubut Tis’ah.',
            },
            {
              key: 'hadithMalam',
              timeKey: 'hadithMalamTime',
              slot: 'Malam',
              title: 'Notice Hadits Acak Malam',
              desc: 'Mengirimkan 1 riwayat hadits pilihan secara acak setiap malam dari 9 kitab Kutubut Tis’ah.',
            },
          ] as const
        ).map((item) => (
          <div
            key={item.key}
            className="rounded-2xl border border-amber-500/35 bg-[#FCF9F0] p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-emerald-950">{item.title}</h3>
                <p className="mt-1 text-xs text-emerald-900/75 leading-relaxed">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={settings[item.key]}
                onChange={(e) => onChange({ ...settings, [item.key]: e.target.checked })}
                className="mt-1 h-5 w-5 accent-emerald-800 cursor-pointer shrink-0"
              />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-amber-500/20 pt-3.5">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-emerald-900">
                <Clock className="h-4 w-4 text-amber-600" />
                <span>Jam Hadits {item.slot}:</span>
                <input
                  type="time"
                  value={settings[item.timeKey]}
                  onChange={(e) => onChange({ ...settings, [item.timeKey]: e.target.value })}
                  className="rounded-lg border border-emerald-900/15 bg-white px-2.5 py-1 font-mono text-xs text-emerald-950 focus:border-emerald-700 focus:outline-none"
                />
              </label>

              <button
                type="button"
                onClick={() => void handleTestRandomHadith(item.slot)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#044E3B] px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-[#065F46] cursor-pointer whitespace-nowrap"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>Tes Hadits Acak</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
