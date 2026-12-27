import {
  addDoc,
  collection,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import type { Address, ServiceBooking, ServiceType } from '@shared/types';
import { db, isFirebaseConfigured } from './firebase';

export async function createServiceBooking(params: {
  userId: string;
  serviceType: ServiceType;
  preferredDate: string;
  preferredTime?: string;
  notes?: string;
  productName?: string;
  address: Address;
}): Promise<string> {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured yet.');
  }
  const now = new Date().toISOString();
  const ref = await addDoc(collection(db, 'serviceBookings'), {
    userId: params.userId,
    productName: params.productName?.trim() || '',
    serviceType: params.serviceType,
    preferredDate: params.preferredDate.trim(),
    preferredTime: params.preferredTime?.trim() || '10:00 AM - 12:00 PM',
    notes: params.notes?.trim() || '',
    address: params.address,
    status: 'requested',
    technicianName: '',
    createdAt: now,
    updatedAt: now,
  });
  return ref.id;
}

export function subscribeMyServiceBookings(
  userId: string,
  onData: (bookings: ServiceBooking[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db || !userId) {
    onData([]);
    return () => {};
  }
  const q = query(collection(db, 'serviceBookings'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as Omit<ServiceBooking, 'id'>), id: d.id }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (err) => onError(err)
  );
}
