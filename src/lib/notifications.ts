import { playSoftReminderChime } from './audioEngine';

export interface ReminderSettings {
  adzanAlert: boolean;
  quranSubuh: boolean;
  quranSubuhTime: string;
  quranMaghrib: boolean;
  quranMaghribTime: string;
  mengajiHarian: boolean;
  mengajiHarianTime: string;
  doaPagi: boolean;
  doaPagiTime: string;
  doaSore: boolean;
  doaSoreTime: string;
}

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  adzanAlert: true,
  quranSubuh: true,
  quranSubuhTime: '05:15',
  quranMaghrib: true,
  quranMaghribTime: '18:20',
  mengajiHarian: true,
  mengajiHarianTime: '19:30',
  doaPagi: true,
  doaPagiTime: '06:00',
  doaSore: true,
  doaSoreTime: '17:00',
};

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  try {
    const res = await Notification.requestPermission();
    return res;
  } catch {
    return 'default';
  }
}

export async function dispatchIslamicNotification(
  title: string,
  body: string,
  tag?: string,
  options?: { silent?: boolean },
): Promise<boolean> {
  if (!options?.silent) {
    playSoftReminderChime();
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: tag || 'luthfi-hijrah-reminder',
          renotify: true,
          vibrate: [200, 100, 200],
        } as NotificationOptions);
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      tag: tag || 'luthfi-hijrah-reminder',
    });
    return true;
  } catch {
    return false;
  }
}
