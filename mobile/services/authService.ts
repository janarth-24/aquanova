import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import type { UserProfile } from '@shared/types';
import { auth, db, isFirebaseConfigured } from './firebase';

export async function fetchMobileUserProfile(uid: string): Promise<UserProfile | null> {
  if (!db) return null;
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

export async function signUpCustomer(params: {
  email: string;
  password: string;
  displayName: string;
  phone?: string;
}): Promise<UserProfile> {
  if (!isFirebaseConfigured || !auth || !db) {
    throw new Error('Firebase is not configured yet. Add keys to mobile/.env.');
  }

  const email = params.email.trim();
  const displayName = params.displayName.trim();
  if (!email || !params.password || !displayName) {
    throw new Error('Name, email, and password are required.');
  }

  const credential = await createUserWithEmailAndPassword(auth, email, params.password);
  const now = new Date().toISOString();

  const profile: UserProfile = {
    uid: credential.user.uid,
    email,
    displayName,
    phone: params.phone?.trim() ?? '',
    role: 'customer',
    dealerDetails: {
      businessName: '',
      approvalStatus: 'none',
    },
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(doc(db, 'users', credential.user.uid), profile);
  return profile;
}

export async function signInMobile(email: string, password: string): Promise<UserProfile | null> {
  if (!isFirebaseConfigured || !auth || !db) {
    throw new Error('Firebase is not configured yet. Add keys to mobile/.env.');
  }

  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  const existing = await fetchMobileUserProfile(credential.user.uid);
  if (existing) return existing;

  // Recover if Auth account exists without a Firestore profile document
  const now = new Date().toISOString();
  const fallbackProfile: UserProfile = {
    uid: credential.user.uid,
    email: credential.user.email ?? email.trim(),
    displayName: credential.user.displayName ?? email.split('@')[0] ?? 'Customer',
    phone: '',
    role: 'customer',
    dealerDetails: {
      businessName: '',
      approvalStatus: 'none',
    },
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(db, 'users', credential.user.uid), fallbackProfile);
  return fallbackProfile;
}

export async function signOutMobile(): Promise<void> {
  if (!auth) return;
  await firebaseSignOut(auth);
}

export async function resetMobilePassword(email: string): Promise<void> {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase is not configured yet.');
  }
  const trimmed = email.trim();
  if (!trimmed) throw new Error('Enter your email address first.');
  await sendPasswordResetEmail(auth, trimmed);
}

export async function sendMobileEmailVerification(): Promise<void> {
  if (!auth?.currentUser) {
    throw new Error('Please sign in first.');
  }
  await sendEmailVerification(auth.currentUser);
}

export function subscribeToMobileAuth(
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
      const profile = await fetchMobileUserProfile(firebaseUser.uid);
      callback(firebaseUser, profile);
    } catch {
      callback(firebaseUser, null);
    }
  });
}
