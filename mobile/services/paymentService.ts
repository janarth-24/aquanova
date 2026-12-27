import { httpsCallable } from 'firebase/functions';
import { functions, isFirebaseConfigured } from './firebase';

export interface RazorpayOrderPayload {
  razorpayOrderId: string;
  amount: number;
  currency: string;
  keyId: string;
}

export async function createRazorpayOrderCallable(
  orderId: string
): Promise<RazorpayOrderPayload> {
  if (!isFirebaseConfigured || !functions) {
    throw new Error('Firebase is not configured yet.');
  }
  const fn = httpsCallable<{ orderId: string }, RazorpayOrderPayload>(
    functions,
    'createRazorpayOrder'
  );
  const res = await fn({ orderId });
  return res.data;
}

export async function verifyRazorpayPaymentCallable(params: {
  orderId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<{ ok: boolean; paymentStatus: string; orderStatus: string }> {
  if (!isFirebaseConfigured || !functions) {
    throw new Error('Firebase is not configured yet.');
  }
  const fn = httpsCallable<
    typeof params,
    { ok: boolean; paymentStatus: string; orderStatus: string }
  >(functions, 'verifyRazorpayPayment');
  const res = await fn(params);
  return res.data;
}
