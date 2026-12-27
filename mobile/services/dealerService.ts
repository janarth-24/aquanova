import { doc, updateDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions, isFirebaseConfigured } from './firebase';

export async function applyForDealerCallable(params: {
  userId?: string;
  businessName: string;
  gstNumber?: string;
  licenseNumber?: string;
}): Promise<void> {
  if (!isFirebaseConfigured || !functions) {
    throw new Error('Firebase is not configured yet.');
  }

  try {
    const fn = httpsCallable(functions, 'applyForDealer');
    await fn({
      businessName: params.businessName,
      gstNumber: params.gstNumber,
      licenseNumber: params.licenseNumber,
    });
  } catch (err) {
    if (params.userId && db) {
      await updateDoc(doc(db, 'users', params.userId), {
        dealerDetails: {
          businessName: params.businessName.trim(),
          gstNumber: params.gstNumber?.trim() || '',
          licenseNumber: params.licenseNumber?.trim() || '',
          approvalStatus: 'pending',
          rejectionReason: '',
        },
        updatedAt: new Date().toISOString(),
      });
      return;
    }
    throw err;
  }
}
