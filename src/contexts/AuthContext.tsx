import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  OWNER_EMAIL,
} from '../lib/firebase';

export interface AppUser {
  uid: string;
  displayName: string;
  email?: string;
  emailVerified?: boolean;
  photoURL?: string;
  whatsappNumber?: string;
  loginMethod: 'google' | 'whatsapp';
  city?: string;
  lastReadSurah?: number;
  lastReadAyah?: number;
  lastReadSurahName?: string;
}

export interface LastReadProgress {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  updatedAt: string;
}

interface AuthContextValue {
  user: AppUser | null;
  firebaseUser: FirebaseUser | null;
  authReady: boolean;
  isOwner: boolean;
  lastRead: LastReadProgress | null;
  favoriteHadithIds: string[];
  favoriteDoaIds: string[];
  signInWithGoogle: () => Promise<void>;
  setWhatsAppSession: (user: AppUser, token: string) => void;
  updateWhatsAppNumber: (phone: string) => Promise<void>;
  saveLastRead: (surahNumber: number, surahName: string, ayahNumber: number) => Promise<void>;
  toggleFavoriteHadith: (id: string) => Promise<void>;
  toggleFavoriteDoa: (id: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const WA_TOKEN_KEY = 'luthfi_hijrah_wa_token';
const LAST_READ_KEY = 'luthfi_hijrah_last_read';
const FAV_HADITH_KEY = 'luthfi_hijrah_fav_hadith';
const FAV_DOA_KEY = 'luthfi_hijrah_fav_doa';

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [lastRead, setLastRead] = useState<LastReadProgress | null>(() =>
    readLocalJson<LastReadProgress | null>(LAST_READ_KEY, null),
  );
  const [favoriteHadithIds, setFavoriteHadithIds] = useState<string[]>(() =>
    readLocalJson<string[]>(FAV_HADITH_KEY, []),
  );
  const [favoriteDoaIds, setFavoriteDoaIds] = useState<string[]>(() =>
    readLocalJson<string[]>(FAV_DOA_KEY, []),
  );

  const syncGoogleProfile = useCallback(async (fbUser: FirebaseUser) => {
    const userRef = doc(db, 'users', fbUser.uid);
    let existingSnap;
    try {
      existingSnap = await getDoc(userRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}`);
    }

    const displayName = (fbUser.displayName || fbUser.email?.split('@')[0] || 'Sahabat Hijrah').slice(0, 120);
    const email = (fbUser.email || '').slice(0, 160);
    const photoURL = (fbUser.photoURL || '').slice(0, 512);

    if (existingSnap && existingSnap.exists()) {
      const data = existingSnap.data();
      try {
        await updateDoc(userRef, {
          displayName,
          photoURL,
          lastLoginAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${fbUser.uid}`);
      }

      if (typeof data.lastReadSurah === 'number' && typeof data.lastReadAyah === 'number') {
        const progress: LastReadProgress = {
          surahNumber: data.lastReadSurah,
          ayahNumber: data.lastReadAyah,
          surahName: String(data.lastReadSurahName || `Surah ${data.lastReadSurah}`),
          updatedAt: new Date().toISOString(),
        };
        setLastRead(progress);
        localStorage.setItem(LAST_READ_KEY, JSON.stringify(progress));
      }

      setUser({
        uid: fbUser.uid,
        displayName,
        email,
        emailVerified: fbUser.emailVerified,
        photoURL,
        whatsappNumber: typeof data.whatsappNumber === 'string' ? data.whatsappNumber : undefined,
        loginMethod: 'google',
        city: typeof data.city === 'string' ? data.city : undefined,
        lastReadSurah: typeof data.lastReadSurah === 'number' ? data.lastReadSurah : undefined,
        lastReadAyah: typeof data.lastReadAyah === 'number' ? data.lastReadAyah : undefined,
        lastReadSurahName: typeof data.lastReadSurahName === 'string' ? data.lastReadSurahName : undefined,
      });
    } else {
      try {
        await setDoc(userRef, {
          uid: fbUser.uid,
          email,
          displayName,
          photoURL,
          loginMethod: 'google',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          lastLoginAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${fbUser.uid}`);
      }

      setUser({
        uid: fbUser.uid,
        displayName,
        email,
        emailVerified: fbUser.emailVerified,
        photoURL,
        loginMethod: 'google',
      });
    }

    // Load user favorites from Firestore if present
    const favRef = doc(db, 'users', fbUser.uid, 'preferences', 'favorites');
    try {
      const favSnap = await getDoc(favRef);
      if (favSnap.exists()) {
        const favData = favSnap.data();
        const hadithList = Array.isArray(favData.favoriteHadithIds)
          ? favData.favoriteHadithIds.filter((x): x is string => typeof x === 'string').slice(0, 200)
          : [];
        const doaList = Array.isArray(favData.favoriteDoaIds)
          ? favData.favoriteDoaIds.filter((x): x is string => typeof x === 'string').slice(0, 200)
          : [];
        setFavoriteHadithIds(hadithList);
        setFavoriteDoaIds(doaList);
        localStorage.setItem(FAV_HADITH_KEY, JSON.stringify(hadithList));
        localStorage.setItem(FAV_DOA_KEY, JSON.stringify(doaList));
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${fbUser.uid}/preferences/favorites`);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser && fbUser.emailVerified) {
        localStorage.removeItem(WA_TOKEN_KEY);
        try {
          await syncGoogleProfile(fbUser);
        } catch (err) {
          console.error(err);
        }
        setAuthReady(true);
        return;
      }

      // Check existing WhatsApp session token if not signed in with Google
      const waToken = localStorage.getItem(WA_TOKEN_KEY);
      if (waToken) {
        try {
          const resp = await fetch('/api/auth/whatsapp/me', {
            headers: { Authorization: `Bearer ${waToken}` },
          });
          if (resp.ok) {
            const data = (await resp.json()) as {
              user: {
                uid: string;
                phone: string;
                displayName: string;
                city?: string;
                lastReadSurah?: number;
                lastReadAyah?: number;
                lastReadSurahName?: string;
              };
            };
            setUser({
              uid: data.user.uid,
              displayName: data.user.displayName,
              whatsappNumber: data.user.phone,
              loginMethod: 'whatsapp',
              city: data.user.city,
              lastReadSurah: data.user.lastReadSurah,
              lastReadAyah: data.user.lastReadAyah,
              lastReadSurahName: data.user.lastReadSurahName,
            });
            if (data.user.lastReadSurah && data.user.lastReadAyah) {
              const progress: LastReadProgress = {
                surahNumber: data.user.lastReadSurah,
                ayahNumber: data.user.lastReadAyah,
                surahName: data.user.lastReadSurahName || `Surah ${data.user.lastReadSurah}`,
                updatedAt: new Date().toISOString(),
              };
              setLastRead(progress);
              localStorage.setItem(LAST_READ_KEY, JSON.stringify(progress));
            }
          } else {
            localStorage.removeItem(WA_TOKEN_KEY);
            setUser(null);
          }
        } catch {
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setAuthReady(true);
    });

    return unsubscribe;
  }, [syncGoogleProfile]);

  const signInWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    if (result.user) {
      localStorage.removeItem(WA_TOKEN_KEY);
      await syncGoogleProfile(result.user);
    }
  };

  const setWhatsAppSession = (waUser: AppUser, token: string) => {
    localStorage.setItem(WA_TOKEN_KEY, token);
    setUser(waUser);
  };

  const updateWhatsAppNumber = async (phone: string) => {
    const cleaned = phone.trim().slice(0, 32);
    if (firebaseUser && user?.loginMethod === 'google') {
      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        await updateDoc(userRef, {
          whatsappNumber: cleaned,
          updatedAt: serverTimestamp(),
        });
        setUser((prev) => (prev ? { ...prev, whatsappNumber: cleaned } : prev));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    }
  };

  const saveLastRead = async (surahNumber: number, surahName: string, ayahNumber: number) => {
    const progress: LastReadProgress = {
      surahNumber,
      surahName,
      ayahNumber,
      updatedAt: new Date().toISOString(),
    };
    setLastRead(progress);
    localStorage.setItem(LAST_READ_KEY, JSON.stringify(progress));

    if (firebaseUser && user?.loginMethod === 'google') {
      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        await updateDoc(userRef, {
          lastReadSurah: surahNumber,
          lastReadAyah: ayahNumber,
          lastReadSurahName: surahName.slice(0, 80),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    } else {
      const waToken = localStorage.getItem(WA_TOKEN_KEY);
      if (waToken) {
        await fetch('/api/auth/whatsapp/progress', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${waToken}`,
          },
          body: JSON.stringify({
            lastReadSurah: surahNumber,
            lastReadAyah: ayahNumber,
            lastReadSurahName: surahName.slice(0, 80),
          }),
        }).catch(() => undefined);
      }
    }
  };

  const persistFavoritesToFirestore = async (nextHadiths: string[], nextDuas: string[]) => {
    if (!firebaseUser || user?.loginMethod !== 'google') return;
    const favRef = doc(db, 'users', firebaseUser.uid, 'preferences', 'favorites');
    try {
      const existingFav = await getDoc(favRef);
      if (existingFav.exists()) {
        await updateDoc(favRef, {
          favoriteHadithIds: nextHadiths.slice(0, 200),
          favoriteDoaIds: nextDuas.slice(0, 200),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(favRef, {
          uid: firebaseUser.uid,
          favoriteHadithIds: nextHadiths.slice(0, 200),
          favoriteDoaIds: nextDuas.slice(0, 200),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}/preferences/favorites`);
    }
  };

  const toggleFavoriteHadith = async (id: string) => {
    const next = favoriteHadithIds.includes(id)
      ? favoriteHadithIds.filter((item) => item !== id)
      : [...favoriteHadithIds, id].slice(0, 200);
    setFavoriteHadithIds(next);
    localStorage.setItem(FAV_HADITH_KEY, JSON.stringify(next));
    await persistFavoritesToFirestore(next, favoriteDoaIds);
  };

  const toggleFavoriteDoa = async (id: string) => {
    const next = favoriteDoaIds.includes(id)
      ? favoriteDoaIds.filter((item) => item !== id)
      : [...favoriteDoaIds, id].slice(0, 200);
    setFavoriteDoaIds(next);
    localStorage.setItem(FAV_DOA_KEY, JSON.stringify(next));
    await persistFavoritesToFirestore(favoriteHadithIds, next);
  };

  const logout = async () => {
    localStorage.removeItem(WA_TOKEN_KEY);
    if (auth.currentUser) {
      await signOut(auth);
    }
    setUser(null);
    setFirebaseUser(null);
  };

  const isOwner = Boolean(
    user?.loginMethod === 'google' &&
      user.email === OWNER_EMAIL &&
      user.emailVerified === true,
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseUser,
        authReady,
        isOwner,
        lastRead,
        favoriteHadithIds,
        favoriteDoaIds,
        signInWithGoogle,
        setWhatsAppSession,
        updateWhatsAppNumber,
        saveLastRead,
        toggleFavoriteHadith,
        toggleFavoriteDoa,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return ctx;
}
