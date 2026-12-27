import { collection, doc, getDoc, getDocs, onSnapshot, query, where } from 'firebase/firestore';
import type { Category, Product } from '@shared/types';
import { db, isFirebaseConfigured } from './firebase';

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export async function fetchActiveCategories(): Promise<Category[]> {
  if (!isFirebaseConfigured || !db) return [];

  const q = query(collection(db, 'categories'), where('isActive', '==', true));
  const snap = await getDocs(q);

  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<Category, 'id'>), id: d.id }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function fetchActiveProducts(): Promise<Product[]> {
  if (!isFirebaseConfigured || !db) return [];

  const q = query(collection(db, 'products'), where('isActive', '==', true));
  const snap = await getDocs(q);

  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<Product, 'id'>), id: d.id }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function fetchProductById(productId: string): Promise<Product | null> {
  if (!isFirebaseConfigured || !db || !productId) return null;

  const snap = await getDoc(doc(db, 'products', productId));
  if (!snap.exists()) return null;

  const data = snap.data() as Omit<Product, 'id'>;
  if (!data.isActive) return null;

  return { ...data, id: snap.id };
}

export function subscribeActiveProducts(
  onData: (products: Product[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db) {
    onData([]);
    return () => {};
  }

  const q = query(collection(db, 'products'), where('isActive', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as Omit<Product, 'id'>), id: d.id }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (err) => onError(err)
  );
}
