import React, { useState } from 'react';
import { Volume2 } from 'lucide-react';
import {
  HIJAIYAH_LETTERS,
  IQRA_LESSONS,
  TAJWID_RULES,
  type TajwidRule,
} from '../data/mengajiData';
import { speakArabicLesson } from '../lib/audioEngine';

type MengajiTab = 'hijaiyah' | 'iqra' | 'tajwid';
type HarakatMode = 'asli' | 'fathah' | 'kasrah' | 'dhammah';

export const MengajiPanel: React.FC = () => {
  const [tab, setTab] = useState<MengajiTab>('hijaiyah');
  const [harakat, setHarakat] = useState<HarakatMode>('fathah');
  const [activeJilid, setActiveJilid] = useState<number>(1);
  const [tajwidCategory, setTajwidCategory] = useState<'Semua' | TajwidRule['category']>('Semua');
  const [activeSoundLabel, setActiveSoundLabel] = useState<string>('');

  const handlePlaySound = (arabic: string, label: string) => {
    setActiveSoundLabel(`${arabic} (${label})`);
    speakArabicLesson(arabic, label);
  };

  const renderWithHarakat = (letter: string, mode: HarakatMode): string => {
    if (mode === 'fathah') return `${letter}\u064E`;
    if (mode === 'kasrah') return `${letter}\u0650`;
    if (mode === 'dhammah') return `${letter}\u064F`;
    return letter;
  };

  const currentIqra = IQRA_LESSONS.find((l) => l.jilid === activeJilid) || IQRA_LESSONS[0];
  const filteredTajwid =
    tajwidCategory === 'Semua'
      ? TAJWID_RULES
      : TAJWID_RULES.filter((r) => r.category === tajwidCategory);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-amber-700">Akademi Al-Qur&apos;an Interaktif</p>
          <h2 className="mt-1 font-display text-3xl font-bold text-emerald-950">
            Belajar Mengaji Mudah
          </h2>
          <p className="mt-1 text-sm text-emerald-900/75 max-w-2xl">
            Pelajari 29 Huruf Hijaiyah beserta makhrajnya, latihan Iqra Jilid 1 hingga 6, dan
            panduan hukum Tajwid lengkap dengan tombol suara pengucapan.
          </p>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex items-center gap-1 rounded-xl bg-emerald-950/5 p-1 self-start sm:self-auto">
          {(
            [
              { id: 'hijaiyah', label: 'Huruf Hijaiyah' },
              { id: 'iqra', label: 'Iqra Jilid 1–6' },
              { id: 'tajwid', label: 'Panduan Tajwid' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                tab === t.id
                  ? 'bg-[#044E3B] text-amber-100 shadow-sm'
                  : 'text-emerald-900/70 hover:text-emerald-950'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {activeSoundLabel && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-400/40 bg-amber-50 px-4 py-2.5 text-xs font-medium text-emerald-950">
          <Volume2 className="h-4 w-4 text-amber-700 shrink-0" />
          <span>Melafalkan: {activeSoundLabel}</span>
        </div>
      )}

      {/* TAB 1: HURUF HIJAIYAH */}
      {tab === 'hijaiyah' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-900/10 bg-white p-4">
            <p className="text-xs font-medium text-emerald-900/75">
              Pilih harakat untuk berlatih pengucapan setiap huruf:
            </p>
            <div className="flex flex-wrap items-center gap-1 rounded-xl bg-emerald-950/5 p-1">
              {(
                [
                  { id: 'asli', label: 'Huruf Asli' },
                  { id: 'fathah', label: 'Fathah (ـَ)' },
                  { id: 'kasrah', label: 'Kasrah (ـِ)' },
                  { id: 'dhammah', label: 'Dhammah (ـُ)' },
                ] as const
              ).map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setHarakat(h.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    harakat === h.id
                      ? 'bg-white text-emerald-950 shadow-sm'
                      : 'text-emerald-900/70 hover:text-emerald-950'
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5" dir="rtl">
            {HIJAIYAH_LETTERS.map((item) => {
              const glyph = renderWithHarakat(item.letter, harakat);
              const soundLabel =
                harakat === 'fathah'
                  ? item.fathahSound
                  : harakat === 'kasrah'
                    ? item.kasrahSound
                    : harakat === 'dhammah'
                      ? item.dhammahSound
                      : item.name;

              return (
                <div
                  key={item.id}
                  dir="ltr"
                  className="flex flex-col justify-between rounded-2xl border border-emerald-900/10 bg-white p-4 hover:border-amber-500/60 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <span className="font-mono text-[11px] text-emerald-900/45 tabular-nums">
                      #{item.id}
                    </span>
                    <button
                      type="button"
                      onClick={() => handlePlaySound(glyph, soundLabel)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-900/5 text-emerald-900 hover:bg-emerald-900 hover:text-amber-200 transition-colors cursor-pointer"
                      aria-label={`Putar suara huruf ${item.name}`}
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="my-3 text-center">
                    <p className="font-arabic text-5xl text-emerald-950 leading-normal" lang="ar">
                      {glyph}
                    </p>
                    <p className="mt-2 text-sm font-bold text-emerald-950">
                      {item.name} · <span className="text-amber-700">{soundLabel}</span>
                    </p>
                  </div>

                  <p className="text-[11px] text-emerald-900/65 text-center leading-snug">
                    {item.makhraj}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: IQRA JILID 1-6 */}
      {tab === 'iqra' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {IQRA_LESSONS.map((lesson) => (
              <button
                key={lesson.jilid}
                type="button"
                onClick={() => setActiveJilid(lesson.jilid)}
                className={`rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  activeJilid === lesson.jilid
                    ? 'bg-[#044E3B] text-amber-200'
                    : 'border border-emerald-900/15 bg-white text-emerald-900 hover:bg-emerald-50'
                }`}
              >
                Iqra Jilid {lesson.jilid}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-emerald-900/10 bg-white p-6">
            <h3 className="font-display text-2xl font-bold text-emerald-950">
              {currentIqra.title}
            </h3>
            <p className="mt-1 text-sm text-emerald-900/75">{currentIqra.subtitle}</p>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {currentIqra.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex flex-col justify-between rounded-2xl border border-emerald-900/10 bg-[#F9FAF8] p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-emerald-900/50">
                      Latihan {idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handlePlaySound(item.arabic, item.latin)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-semibold text-emerald-950 hover:bg-amber-400 transition-colors cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Dengar</span>
                    </button>
                  </div>

                  <p className="my-5 font-arabic text-3xl text-center text-emerald-950" lang="ar">
                    {item.arabic}
                  </p>

                  <div className="border-t border-emerald-900/10 pt-3">
                    <p className="text-sm font-bold text-amber-800">{item.latin}</p>
                    <p className="mt-1 text-xs text-emerald-900/70">{item.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PANDUAN TAJWID */}
      {tab === 'tajwid' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {(
              [
                'Semua',
                'Nun Sukun & Tanwin',
                'Mim Sukun',
                'Hukum Mad',
                'Qalqalah & Alif Lam',
              ] as const
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setTajwidCategory(cat)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  tajwidCategory === cat
                    ? 'bg-[#044E3B] text-amber-200'
                    : 'border border-emerald-900/15 bg-white text-emerald-900 hover:bg-emerald-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredTajwid.map((rule) => (
              <article
                key={rule.id}
                className="rounded-2xl border border-emerald-900/10 bg-white p-6 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-amber-700">{rule.category}</p>
                      <h3 className="mt-0.5 font-display text-2xl font-bold text-emerald-950">
                        {rule.name}
                      </h3>
                    </div>
                    <span className="font-arabic text-xl text-emerald-900" lang="ar">
                      {rule.arabicTitle}
                    </span>
                  </div>

                  <p className="mt-3 text-xs font-semibold text-emerald-900">
                    Huruf: <span className="font-arabic text-base mx-1">{rule.letters}</span>
                  </p>
                  <p className="mt-2 text-sm text-emerald-900/80 leading-relaxed">
                    {rule.explanation}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-900/10 bg-emerald-50/50 p-4">
                  <div>
                    <p className="font-arabic text-2xl text-emerald-950" lang="ar">
                      {rule.exampleArabic}
                    </p>
                    <p className="text-xs font-semibold text-amber-800 mt-1">
                      {rule.exampleLatin}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePlaySound(rule.exampleArabic, rule.exampleLatin)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-3.5 py-2.5 text-xs font-semibold text-amber-200 hover:bg-emerald-800 transition-colors cursor-pointer shrink-0"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Suara</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
