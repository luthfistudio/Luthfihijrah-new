import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import dotenv from 'dotenv';

dotenv.config();

interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

interface WhatsAppUserRecord {
  uid: string;
  phone: string;
  displayName: string;
  loginMethod: 'whatsapp';
  city?: string;
  lastReadSurah?: number;
  lastReadAyah?: number;
  lastReadSurahName?: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
}

interface PendingOtp {
  code: string;
  fullName: string;
  mode: 'login' | 'register';
  expiresAt: number;
  attempts: number;
}

const OWNER_EMAIL = 'ahmadlthfi10@gmail.com';
const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const DATA_DIR = path.join(ROOT_DIR, '.data');
const WA_USERS_FILE = path.join(DATA_DIR, 'whatsapp_users.json');

const configPath = path.join(ROOT_DIR, 'firebase-applet-config.json');
const firebaseConfig: FirebaseAppletConfig = fs.existsSync(configPath)
  ? (JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseAppletConfig)
  : { projectId: '' };

const SESSION_SECRET =
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update(`${firebaseConfig.projectId || 'luthfi-hijrah'}:wa-session-key`).digest('hex');

const otpStore = new Map<string, PendingOtp>();
let cachedCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readWhatsAppUsers(): WhatsAppUserRecord[] {
  ensureDataDir();
  if (!fs.existsSync(WA_USERS_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(WA_USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WhatsAppUserRecord[]) : [];
  } catch {
    return [];
  }
}

function writeWhatsAppUsers(users: WhatsAppUserRecord[]): void {
  ensureDataDir();
  fs.writeFileSync(WA_USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

function normalizePhone(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, '');
  if (!digits) return null;
  let cleaned = digits;
  if (cleaned.startsWith('0')) {
    cleaned = '+62' + cleaned.slice(1);
  } else if (cleaned.startsWith('62')) {
    cleaned = '+' + cleaned;
  } else if (!cleaned.startsWith('+')) {
    cleaned = '+62' + cleaned;
  }
  const justNums = cleaned.replace(/\D/g, '');
  if (justNums.length < 9 || justNums.length > 15) {
    return null;
  }
  return '+' + justNums;
}

function signWaToken(uid: string, phone: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid, phone, iat: Date.now(), exp: Date.now() + 1000 * 60 * 60 * 24 * 30 }),
    'utf8',
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyWaToken(token: string): { uid: string; phone: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid: string;
      phone: string;
      exp: number;
    };
    if (!parsed.uid || !parsed.phone || parsed.exp < Date.now()) return null;
    return { uid: parsed.uid, phone: parsed.phone };
  } catch {
    return null;
  }
}

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  if (cachedCerts && cachedCerts.expiresAt > Date.now()) {
    return cachedCerts.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
  );
  if (!resp.ok) {
    throw new Error('Gagal memuat sertifikat verifikasi Firebase');
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  const certs = (await resp.json()) as Record<string, string>;
  cachedCerts = { certs, expiresAt: Date.now() + maxAgeSec * 1000 };
  return certs;
}

async function verifyFirebaseIdToken(idToken: string): Promise<{
  uid: string;
  email?: string;
  email_verified?: boolean;
}> {
  const parts = idToken.split('.');
  if (parts.length !== 3) {
    throw new Error('Format token tidak valid');
  }
  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8')) as {
    alg?: string;
    kid?: string;
  };
  const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
    iss?: string;
    aud?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  };

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Algoritma token tidak didukung');
  }
  const certs = await getFirebasePublicCerts();
  const cert = certs[header.kid];
  if (!cert) {
    throw new Error('Kunci publik Firebase tidak ditemukan');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  const signature = Buffer.from(sigB64, 'base64url');
  if (!verifier.verify(cert, signature)) {
    throw new Error('Tanda tangan token tidak valid');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const projectId = firebaseConfig.projectId;
  if (!projectId) {
    throw new Error('Konfigurasi Firebase projectId tidak ditemukan');
  }
  if (payload.aud !== projectId || payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error('Audience atau issuer token tidak cocok');
  }
  if (!payload.sub || !payload.exp || payload.exp <= nowSec) {
    throw new Error('Token sudah kedaluwarsa');
  }

  return {
    uid: payload.sub,
    email: payload.email,
    email_verified: payload.email_verified,
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'luthfi-hijrah' });
  });

  app.post('/api/auth/whatsapp/request-otp', (req: Request, res: Response) => {
    const body = (req.body || {}) as {
      phone?: string;
      fullName?: string;
      mode?: 'login' | 'register';
    };
    const normalized = normalizePhone(String(body.phone || ''));
    if (!normalized) {
      res.status(400).json({ error: 'Nomor WhatsApp tidak valid. Gunakan format seperti 081234567890.' });
      return;
    }

    const mode = body.mode === 'register' ? 'register' : 'login';
    const fullName = String(body.fullName || '').trim().slice(0, 120);
    const users = readWhatsAppUsers();
    const existingUser = users.find((u) => u.phone === normalized);

    if (mode === 'register' && !fullName) {
      res.status(400).json({ error: 'Nama lengkap wajib diisi untuk registrasi WhatsApp.' });
      return;
    }
    if (mode === 'login' && !existingUser && !fullName) {
      res.status(404).json({
        error: 'Nomor WhatsApp belum terdaftar. Silakan pindah ke tab Registrasi WhatsApp terlebih dahulu.',
      });
      return;
    }

    const code = String(crypto.randomInt(100000, 999999));
    otpStore.set(normalized, {
      code,
      fullName: fullName || existingUser?.displayName || 'Sahabat Hijrah',
      mode,
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: 0,
    });

    const waDigits = normalized.replace(/\D/g, '');
    const waText = encodeURIComponent(
      `Assalamu'alaikum, kode verifikasi Luthfi Hijrah saya adalah ${code}`,
    );

    res.json({
      ok: true,
      normalizedPhone: normalized,
      demoOtp: code,
      whatsappUrl: `https://wa.me/${waDigits}?text=${waText}`,
      expiresInSeconds: 300,
    });
  });

  app.post('/api/auth/whatsapp/verify-otp', (req: Request, res: Response) => {
    const body = (req.body || {}) as { phone?: string; code?: string; city?: string };
    const normalized = normalizePhone(String(body.phone || ''));
    const code = String(body.code || '').trim();

    if (!normalized || !code) {
      res.status(400).json({ error: 'Nomor WhatsApp dan kode OTP wajib diisi.' });
      return;
    }

    const pending = otpStore.get(normalized);
    if (!pending || pending.expiresAt < Date.now()) {
      otpStore.delete(normalized);
      res.status(400).json({ error: 'Kode OTP sudah kedaluwarsa. Silakan minta kode baru.' });
      return;
    }

    pending.attempts += 1;
    if (pending.attempts > 5) {
      otpStore.delete(normalized);
      res.status(429).json({ error: 'Terlalu banyak percobaan OTP. Silakan minta kode baru.' });
      return;
    }

    if (pending.code !== code) {
      res.status(401).json({ error: 'Kode OTP tidak sesuai. Silakan periksa kembali.' });
      return;
    }

    otpStore.delete(normalized);
    const now = new Date().toISOString();
    const users = readWhatsAppUsers();
    const idx = users.findIndex((u) => u.phone === normalized);

    let record: WhatsAppUserRecord;
    if (idx >= 0) {
      record = {
        ...users[idx],
        displayName: pending.mode === 'register' ? pending.fullName : users[idx].displayName,
        city: body.city ? String(body.city).slice(0, 80) : users[idx].city,
        updatedAt: now,
        lastLoginAt: now,
      };
      users[idx] = record;
    } else {
      const uid = `wa_${crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 16)}`;
      record = {
        uid,
        phone: normalized,
        displayName: pending.fullName,
        loginMethod: 'whatsapp',
        city: body.city ? String(body.city).slice(0, 80) : 'Jakarta',
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now,
      };
      users.push(record);
    }

    writeWhatsAppUsers(users);
    const token = signWaToken(record.uid, record.phone);
    res.json({ ok: true, user: record, token });
  });

  app.get('/api/auth/whatsapp/me', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const verified = token ? verifyWaToken(token) : null;
    if (!verified) {
      res.status(401).json({ error: 'Sesi WhatsApp tidak valid' });
      return;
    }
    const users = readWhatsAppUsers();
    const user = users.find((u) => u.uid === verified.uid);
    if (!user) {
      res.status(404).json({ error: 'Akun WhatsApp tidak ditemukan' });
      return;
    }
    res.json({ user });
  });

  app.patch('/api/auth/whatsapp/progress', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    const verified = token ? verifyWaToken(token) : null;
    if (!verified) {
      res.status(401).json({ error: 'Sesi WhatsApp tidak valid' });
      return;
    }
    const body = (req.body || {}) as {
      lastReadSurah?: number;
      lastReadAyah?: number;
      lastReadSurahName?: string;
      city?: string;
    };
    const users = readWhatsAppUsers();
    const idx = users.findIndex((u) => u.uid === verified.uid);
    if (idx < 0) {
      res.status(404).json({ error: 'Akun WhatsApp tidak ditemukan' });
      return;
    }

    const updated: WhatsAppUserRecord = {
      ...users[idx],
      ...(typeof body.lastReadSurah === 'number' ? { lastReadSurah: body.lastReadSurah } : {}),
      ...(typeof body.lastReadAyah === 'number' ? { lastReadAyah: body.lastReadAyah } : {}),
      ...(typeof body.lastReadSurahName === 'string'
        ? { lastReadSurahName: body.lastReadSurahName.slice(0, 80) }
        : {}),
      ...(typeof body.city === 'string' ? { city: body.city.slice(0, 80) } : {}),
      updatedAt: new Date().toISOString(),
    };
    users[idx] = updated;
    writeWhatsAppUsers(users);
    res.json({ user: updated });
  });

  app.get('/api/owner/whatsapp-users', async (req: Request, res: Response) => {
    try {
      const authHeader = req.headers.authorization || '';
      const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
      if (!idToken) {
        res.status(401).json({ error: 'Token otorisasi diperlukan' });
        return;
      }
      const decoded = await verifyFirebaseIdToken(idToken);
      if (decoded.email !== OWNER_EMAIL || decoded.email_verified !== true) {
        res.status(403).json({ error: 'Akses ditolak. Khusus Owner Luthfi Hijrah.' });
        return;
      }
      const users = readWhatsAppUsers().sort(
        (a, b) => new Date(b.lastLoginAt).getTime() - new Date(a.lastLoginAt).getTime(),
      );
      res.json({ users });
    } catch (err) {
      res.status(403).json({
        error: err instanceof Error ? err.message : 'Verifikasi owner gagal',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
        const sheetsMap = new Map();
        export function updateStyle(id, content) {
          let style = sheetsMap.get(id);
          if (!style) {
            style = document.createElement('style');
            style.setAttribute('type', 'text/css');
            style.setAttribute('data-vite-dev-id', id);
            style.textContent = content;
            document.head.appendChild(style);
            sheetsMap.set(id, style);
          } else {
            style.textContent = content;
          }
        }
        export function removeStyle(id) {
          const style = sheetsMap.get(id);
          if (style) {
            document.head.removeChild(style);
            sheetsMap.delete(id);
          }
        }
        export function createHotContext() {
          return {
            data: {},
            accept() {},
            dispose() {},
            prune() {},
            invalidate() {},
            decline() {},
            on() {},
            off() {},
            send() {},
          };
        }
        export function injectQuery(url, queryToInject) {
          if (url[0] !== '.' && url[0] !== '/') return url;
          const pathname = url.replace(/[?#].*$/, '');
          const { search, hash } = new URL(url, 'http://vite.dev');
          return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
        }
        export class ErrorOverlay {}
      `);
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Luthfi Hijrah server berjalan di port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server Luthfi Hijrah:', err);
  process.exit(1);
});
