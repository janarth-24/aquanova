import {
  collection,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { AppNotification } from '@shared/types';
import { db, isFirebaseConfigured } from './firebase';

export function subscribeMyNotifications(
  userId: string,
  onData: (items: AppNotification[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db || !userId) {
    onData([]);
    return () => {};
  }

  const q = query(collection(db, 'notifications'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as Omit<AppNotification, 'id'>), id: d.id }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (err) => onError(err)
  );
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
}
