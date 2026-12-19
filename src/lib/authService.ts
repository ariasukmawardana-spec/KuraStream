import {
  createUserWithEmailAndPassword,
  deleteUser,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  runTransaction,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  FIREBASE_PROJECT_ID,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from './firebase';

export class AuthErrorWithHelp extends Error {
  providerDisabled?: boolean;
  consoleUrl?: string;

  constructor(message: string, opts?: {providerDisabled?: boolean}) {
    super(message);
    this.name = 'AuthErrorWithHelp';
    this.providerDisabled = opts?.providerDisabled;
    if (opts?.providerDisabled) {
      this.consoleUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/providers`;
    }
  }
}

export function normalizeUsername(raw: string): {
  display: string;
  lower: string;
  syntheticEmail: string;
} {
  const cleaned = raw.trim().replace(/^@+/, '');
  if (!/^[a-zA-Z0-9_.]{3,24}$/.test(cleaned)) {
    throw new AuthErrorWithHelp(
      'Username harus 3–24 karakter dan hanya boleh huruf, angka, underscore (_), atau titik (.).',
    );
  }
  const lower = cleaned.toLowerCase();
  return {
    display: cleaned,
    lower,
    syntheticEmail: `${lower}@users.kurastream.app`,
  };
}

export async function ensureUserProfileTransaction(
  user: User,
  options: {provider: 'google' | 'username'; username?: string},
): Promise<{memberId: string; isNew: boolean}> {
  const userRef = doc(db, 'users', user.uid);
  const counterRef = doc(db, 'counters', 'members');
  const unameLower = options.username?.toLowerCase();
  const unameRef = unameLower ? doc(db, 'usernames', unameLower) : null;

  let result: {memberId: string; isNew: boolean};
  try {
    result = await runTransaction(db, async (tx) => {
      const userSnap = await tx.get(userRef);
      if (userSnap.exists()) {
        const existingData = userSnap.data();
        return {
          memberId: String(existingData.memberId || existingData.memberNumber || '1'),
          isNew: false,
        };
      }

      const counterSnap = await tx.get(counterRef);
      const unameSnap = unameRef ? await tx.get(unameRef) : null;

      if (unameSnap && unameSnap.exists() && unameSnap.data().uid !== user.uid) {
        throw new AuthErrorWithHelp('Username tersebut sudah digunakan akun lain.');
      }

      const assignedNumber = counterSnap.exists()
        ? Math.max(1, Number(counterSnap.data().lastId || 0) + 1)
        : 1;

      if (!counterSnap.exists()) {
        tx.set(counterRef, {
          lastId: 1,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.update(counterRef, {
          lastId: assignedNumber,
          updatedAt: serverTimestamp(),
        });
      }

      if (unameRef && options.username) {
        tx.set(unameRef, {
          uid: user.uid,
          username: options.username.slice(0, 24),
          memberNumber: assignedNumber,
          createdAt: serverTimestamp(),
        });
      }

      const displayName = (options.username || user.displayName || 'Otaku KuraStream')
        .trim()
        .slice(0, 50);

      const profileDoc: Record<string, unknown> = {
        uid: user.uid,
        memberNumber: assignedNumber,
        memberId: String(assignedNumber),
        name: displayName,
        provider: options.provider,
        watchSeconds: 0,
        isPremium: false,
        bannerId: 'shadow-monarch',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      if (options.username && unameLower) {
        profileDoc.username = options.username.slice(0, 24);
        profileDoc.usernameLower = unameLower.slice(0, 24);
      }

      tx.set(userRef, profileDoc);

      return {
        memberId: String(assignedNumber),
        isNew: true,
      };
    });
  } catch (error) {
    if (error instanceof AuthErrorWithHelp) {
      throw error;
    }
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    }
    throw error;
  }

  if (options.provider === 'google' && user.email) {
    setDoc(
      doc(db, 'users', user.uid, 'private', 'account'),
      {
        email: user.email,
        updatedAt: serverTimestamp(),
      },
      {merge: true},
    ).catch(() => {});
  }

  return result;
}

function mapFirebaseAuthError(error: unknown): AuthErrorWithHelp {
  if (error instanceof AuthErrorWithHelp) return error;
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as {code?: unknown}).code)
      : '';

  if (code === 'auth/operation-not-allowed' || code === 'auth/admin-restricted-operation') {
    return new AuthErrorWithHelp(
      'Login Username/Password perlu diaktifkan dulu di Firebase Console (Authentication → Sign-in method → Email/Password). Atau gunakan Masuk dengan Google yang sudah aktif sekarang.',
      {providerDisabled: true},
    );
  }
  if (code === 'auth/email-already-in-use') {
    return new AuthErrorWithHelp(
      'Username tersebut sudah terdaftar. Silakan pindah ke tab Masuk atau gunakan username lain.',
    );
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return new AuthErrorWithHelp('Username atau kata sandi tidak cocok.');
  }
  if (code === 'auth/weak-password') {
    return new AuthErrorWithHelp('Kata sandi minimal 6 karakter.');
  }
  if (code === 'auth/popup-closed-by-user') {
    return new AuthErrorWithHelp('Jendela login Google ditutup sebelum selesai.');
  }
  if (code === 'auth/popup-blocked') {
    return new AuthErrorWithHelp(
      'Popup login Google diblokir browser. Izinkan popup lalu coba lagi.',
    );
  }
  if (code === 'auth/too-many-requests') {
    return new AuthErrorWithHelp('Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.');
  }
  return new AuthErrorWithHelp(
    error instanceof Error ? error.message : 'Gagal melakukan autentikasi.',
  );
}

export async function loginWithGoogle(): Promise<{memberId: string; isNew: boolean}> {
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    return await ensureUserProfileTransaction(cred.user, {provider: 'google'});
  } catch (error) {
    throw mapFirebaseAuthError(error);
  }
}

export async function registerWithUsername(
  rawUsername: string,
  password: string,
): Promise<{memberId: string; isNew: boolean}> {
  const {display, syntheticEmail} = normalizeUsername(rawUsername);
  if (password.length < 6) {
    throw new AuthErrorWithHelp('Kata sandi minimal 6 karakter.');
  }

  let createdUser: User | null = null;
  try {
    const cred = await createUserWithEmailAndPassword(auth, syntheticEmail, password);
    createdUser = cred.user;
    await updateProfile(cred.user, {displayName: display}).catch(() => {});
    return await ensureUserProfileTransaction(cred.user, {
      provider: 'username',
      username: display,
    });
  } catch (error) {
    if (createdUser) {
      await deleteUser(createdUser).catch(() => {});
    }
    throw mapFirebaseAuthError(error);
  }
}

export async function loginWithUsername(
  rawUsername: string,
  password: string,
): Promise<{memberId: string; isNew: boolean}> {
  const {display, syntheticEmail} = normalizeUsername(rawUsername);
  if (!password) {
    throw new AuthErrorWithHelp('Masukkan kata sandi akun kamu.');
  }

  try {
    const cred = await signInWithEmailAndPassword(auth, syntheticEmail, password);
    return await ensureUserProfileTransaction(cred.user, {
      provider: 'username',
      username: display,
    });
  } catch (error) {
    throw mapFirebaseAuthError(error);
  }
}

export async function logoutAccount(): Promise<void> {
  await signOut(auth);
}
