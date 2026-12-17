import { Capacitor, registerPlugin } from '@capacitor/core';
import type { CityOption } from '../data/cities';

interface WidgetBridgePlugin {
  syncCity(options: {
    id: string;
    name: string;
    province: string;
    lat: number;
    lng: number;
    timeZone: string;
  }): Promise<{ updated: boolean }>;
  refreshAllWidgets(): Promise<{ updated: boolean }>;
}

const WidgetBridge = registerPlugin<WidgetBridgePlugin>('WidgetBridge');

export async function syncCityToNativeWidgets(city: CityOption): Promise<void> {
  try {
    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
      return;
    }
    await WidgetBridge.syncCity({
      id: city.id,
      name: city.name,
      province: city.province,
      lat: city.lat,
      lng: city.lng,
      timeZone: city.timeZone,
    });
  } catch {
    // Web/PWA or older build without native widget plugin: safely ignore
  }
}

export async function refreshNativeAndroidWidgets(): Promise<void> {
  try {
    if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
      return;
    }
    await WidgetBridge.refreshAllWidgets();
  } catch {
    // safely ignore
  }
}
