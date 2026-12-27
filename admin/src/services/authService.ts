import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import type { UserProfile } from '@shared/types';
import { auth, db, isFirebaseConfigured } from './firebase';

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  if (!db) return null;
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

export async function signInAdmin(email: string, password: string): Promise<UserProfile> {
  if (!isFirebaseConfigured || !auth || !db) {
    throw new Error('Firebase is not configured yet. Add your keys in admin/.env first.');
  }

  const trimmedEmail = email.trim();
  if (!trimmedEmail || !password) {
    throw new Error('Please enter both email and password.');
  }

  const credential = await signInWithEmailAndPassword(auth, trimmedEmail, password);
  const profile = await fetchUserProfile(credential.user.uid);

  if (!profile || profile.role !== 'admin') {
    await firebaseSignOut(auth);
    throw new Error('Access denied. This account does not have admin privileges.');
  }

  return profile;
}

export async function signOutAdmin(): Promise<void> {
  if (!auth) return;
  await firebaseSignOut(auth);
}

export async function resetAdminPassword(email: string): Promise<void> {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase is not configured yet.');
  }
  const trimmed = email.trim();
  if (!trimmed) throw new Error('Enter your admin email first.');
  await sendPasswordResetEmail(auth, trimmed);
}

export function subscribeToAdminAuth(
  callback: (user: User | null, profile: UserProfile | null) => void
): () => void {
  if (!isFirebaseConfigured || !auth) {
    callback(null, null);
    return () => {};
  }

  return onAuthStateChanged(auth, async (firebaseUser) => {
    if (!firebaseUser) {
      callback(null, null);
      return;
    }

    try {
      const profile = await fetchUserProfile(firebaseUser.uid);
      if (!profile || profile.role !== 'admin') {
        await firebaseSignOut(auth!);
        callback(null, null);
        return;
      }
      callback(firebaseUser, profile);
    } catch {
      callback(null, null);
    }
  });
}
