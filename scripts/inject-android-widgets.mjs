import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const androidMain = path.join(root, 'android', 'app', 'src', 'main');
const srcWidgets = path.join(root, 'scripts', 'android-widgets');

if (!fs.existsSync(androidMain)) {
  console.error('android/app/src/main not found; run npx cap add android first.');
  process.exit(1);
}

// 1. Copy Java widget files & XML resources
fs.cpSync(path.join(srcWidgets, 'java'), path.join(androidMain, 'java'), {
  recursive: true,
  force: true,
});
fs.cpSync(path.join(srcWidgets, 'res'), path.join(androidMain, 'res'), {
  recursive: true,
  force: true,
});

// 2. Patch MainActivity.java to register WidgetBridgePlugin
const mainActivityPath = path.join(
  androidMain,
  'java',
  'com',
  'luthfihijrah',
  'app',
  'MainActivity.java',
);
const mainActivitySource = `package com.luthfihijrah.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.luthfihijrah.app.widgets.WidgetBridgePlugin;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    registerPlugin(WidgetBridgePlugin.class);
    super.onCreate(savedInstanceState);
  }
}
`;
fs.writeFileSync(mainActivityPath, mainActivitySource, 'utf8');

// 3. Patch AndroidManifest.xml with Widget receivers & daily auto-refresh receiver
const manifestPath = path.join(androidMain, 'AndroidManifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');

const widgetReceiversXml = `
        <receiver
            android:name="com.luthfihijrah.app.widgets.AdzanWidgetProvider"
            android:exported="true"
            android:label="Luthfi Hijrah · Jadwal Adzan">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
                <action android:name="com.luthfihijrah.app.ACTION_REFRESH_ADZAN" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/widget_adzan_info" />
        </receiver>

        <receiver
            android:name="com.luthfihijrah.app.widgets.CalendarWidgetProvider"
            android:exported="true"
            android:label="Luthfi Hijrah · Kalender Hijriyah">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/widget_calendar_info" />
        </receiver>

        <receiver
            android:name="com.luthfihijrah.app.widgets.DailyVerseWidgetProvider"
            android:exported="true"
            android:label="Luthfi Hijrah · Ayat / Hadits / Doa Harian">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
                <action android:name="com.luthfihijrah.app.ACTION_SHUFFLE_DAILY" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/widget_daily_verse_info" />
        </receiver>

        <receiver
            android:name="com.luthfihijrah.app.widgets.QiblaWidgetProvider"
            android:exported="true"
            android:label="Luthfi Hijrah · Arah Kiblat">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data
                android:name="android.appwidget.provider"
                android:resource="@xml/widget_qibla_info" />
        </receiver>

        <receiver
            android:name="com.luthfihijrah.app.widgets.WidgetRefreshReceiver"
            android:exported="true">
            <intent-filter>
                <action android:name="com.luthfihijrah.app.ACTION_DAILY_WIDGET_UPDATE" />
                <action android:name="android.intent.action.DATE_CHANGED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
                <action android:name="android.intent.action.BOOT_COMPLETED" />
            </intent-filter>
        </receiver>
`;

if (!manifest.includes('AdzanWidgetProvider')) {
  manifest = manifest.replace('</application>', `${widgetReceiversXml}\n    </application>`);
  fs.writeFileSync(manifestPath, manifest, 'utf8');
}

console.log('Injected 4 native Android home screen widgets successfully.');
