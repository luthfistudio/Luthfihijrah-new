let activeAudio: HTMLAudioElement | null = null;
let activeBedukTimer: ReturnType<typeof globalThis.setTimeout>[] = [];
let sequenceCancelled = false;

export type AdzanPhase = 'idle' | 'beduk' | 'voice' | 'adzan';

function createAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return Ctx ? new Ctx() : null;
}

function triggerBedukStrike(ctx: AudioContext, startTime: number, accent = 1): void {
  const osc = ctx.createOscillator();
  const sub = ctx.createOscillator();
  const gain = ctx.createGain();
  const subGain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(118 * accent, startTime);
  osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.48);

  sub.type = 'triangle';
  sub.frequency.setValueAtTime(75, startTime);
  sub.frequency.exponentialRampToValueAtTime(34, startTime + 0.55);

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.linearRampToValueAtTime(0.85 * accent, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.72);

  subGain.gain.setValueAtTime(0.001, startTime);
  subGain.gain.linearRampToValueAtTime(0.45 * accent, startTime + 0.02);
  subGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.65);

  osc.connect(gain);
  sub.connect(subGain);
  gain.connect(ctx.destination);
  subGain.connect(ctx.destination);

  osc.start(startTime);
  sub.start(startTime);
  osc.stop(startTime + 0.75);
  sub.stop(startTime + 0.7);
}

export function playBedukPattern(): Promise<void> {
  return new Promise((resolve) => {
    const ctx = createAudioContext();
    if (!ctx) {
      const t = globalThis.setTimeout(resolve, 1200);
      activeBedukTimer.push(t);
      return;
    }

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime + 0.05;
    // Traditional Indonesian Mosque Beduk cadence: DUM ... DUM ... DUM-DUM-DUM!
    const strikes = [
      { offset: 0.0, accent: 1.0 },
      { offset: 0.85, accent: 1.05 },
      { offset: 1.7, accent: 0.95 },
      { offset: 2.1, accent: 1.0 },
      { offset: 2.5, accent: 1.15 },
    ];

    for (const s of strikes) {
      triggerBedukStrike(ctx, now + s.offset, s.accent);
    }

    const doneTimer = globalThis.setTimeout(() => {
      void ctx.close().catch(() => undefined);
      resolve();
    }, 3400);
    activeBedukTimer.push(doneTimer);
  });
}

export function speakAdzanAnnouncement(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      const t = globalThis.setTimeout(resolve, 1500);
      activeBedukTimer.push(t);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(
        'Kita akan mendengarkan suara adzan dari Luthfi Hijrah',
      );
      const voices = window.speechSynthesis.getVoices();
      const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
      if (idVoice) {
        utterance.voice = idVoice;
      }
      utterance.lang = 'id-ID';
      utterance.rate = 0.94;
      utterance.pitch = 1.0;

      let settled = false;
      const finish = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };

      utterance.onend = finish;
      utterance.onerror = finish;
      window.speechSynthesis.speak(utterance);

      const fallbackTimer = globalThis.setTimeout(finish, 6200);
      activeBedukTimer.push(fallbackTimer);
    } catch {
      resolve();
    }
  });
}

export function stopAdzanSequence(): void {
  sequenceCancelled = true;
  for (const id of activeBedukTimer) {
    globalThis.clearTimeout(id);
  }
  activeBedukTimer = [];
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
}

export async function triggerFullAdzanSequence(
  trackUrl: string,
  options?: {
    withBeduk?: boolean;
    onPhaseChange?: (phase: AdzanPhase) => void;
    onEnded?: () => void;
    onError?: (msg: string) => void;
  },
): Promise<void> {
  stopAdzanSequence();
  sequenceCancelled = false;
  const withBeduk = options?.withBeduk ?? true;

  try {
    if (withBeduk) {
      options?.onPhaseChange?.('beduk');
      await playBedukPattern();
      if (sequenceCancelled) return;

      options?.onPhaseChange?.('voice');
      await speakAdzanAnnouncement();
      if (sequenceCancelled) return;
    }

    options?.onPhaseChange?.('adzan');
    const audio = new Audio(trackUrl);
    activeAudio = audio;
    audio.onended = () => {
      activeAudio = null;
      options?.onPhaseChange?.('idle');
      options?.onEnded?.();
    };
    audio.onerror = () => {
      activeAudio = null;
      options?.onPhaseChange?.('idle');
      options?.onError?.('Gagal memutar berkas audio adzan.');
    };
    await audio.play();
  } catch {
    options?.onPhaseChange?.('idle');
    options?.onError?.('Klik tombol putar sekali untuk mengizinkan pemutaran audio di browser.');
  }
}

export function playSoftReminderChime(): void {
  const ctx = createAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();

  const notes = [523.25, 659.25, 783.99];
  const now = ctx.currentTime + 0.02;
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.14);
    gain.gain.setValueAtTime(0.001, now + idx * 0.14);
    gain.gain.linearRampToValueAtTime(0.18, now + idx * 0.14 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.14);
    osc.stop(now + idx * 0.14 + 0.6);
  });
  window.setTimeout(() => {
    void ctx.close().catch(() => undefined);
  }, 1500);
}

export function speakArabicLesson(arabicText: string, phoneticFallback?: string): void {
  if (typeof window === 'undefined') return;
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const voices = window.speechSynthesis.getVoices();
    const arVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
    const utterance = new SpeechSynthesisUtterance(arVoice ? arabicText : phoneticFallback || arabicText);
    if (arVoice) {
      utterance.voice = arVoice;
      utterance.lang = arVoice.lang;
    } else {
      utterance.lang = phoneticFallback ? 'id-ID' : 'ar-SA';
    }
    utterance.rate = 0.82;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  }
  playSoftReminderChime();
}

export function playTasbihTick(completedTarget = false): void {
  const ctx = createAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();

  const now = ctx.currentTime + 0.005;
  if (completedTarget) {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.001, now + idx * 0.08);
      gain.gain.linearRampToValueAtTime(0.16, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.5);
    });
    window.setTimeout(() => void ctx.close().catch(() => undefined), 1000);
    return;
  }

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(640, now);
  osc.frequency.exponentialRampToValueAtTime(220, now + 0.045);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.14, now + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.065);
  window.setTimeout(() => void ctx.close().catch(() => undefined), 200);
}

