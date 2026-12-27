import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import type { Address, CartItem, Order, OrderItem } from '@shared/types';
import { db, functions, isFirebaseConfigured } from './firebase';

async function placeOrderSparkFallback(
  userId: string,
  params: { items: CartItem[]; shippingAddress: Address }
): Promise<Order> {
  if (!db) throw new Error('Firestore is not configured.');

  const userSnap = await getDoc(doc(db, 'users', userId));
  const userData = userSnap.data() as
    | { role?: string; dealerDetails?: { approvalStatus?: string } }
    | undefined;

  const isApprovedDealer =
    userData?.role === 'dealer' && userData?.dealerDetails?.approvalStatus === 'approved';
  const userRole: 'customer' | 'dealer' = isApprovedDealer ? 'dealer' : 'customer';

  const orderItems: OrderItem[] = [];
  let subtotal = 0;

  for (const item of params.items) {
    const productSnap = await getDoc(doc(db, 'products', item.productId));
    if (!productSnap.exists()) {
      throw new Error(`Product ${item.productId} not found.`);
    }
    const product = productSnap.data() as {
      name: string;
      retailPrice: number;
      wholesalePrice: number;
      minBulkQuantity: number;
      imageUrls?: string[];
    };

    const qualifiesWholesale = isApprovedDealer && item.quantity >= (product.minBulkQuantity || 1);
    const unitPrice = qualifiesWholesale ? product.wholesalePrice : product.retailPrice;
    const lineTotal = unitPrice * item.quantity;
    subtotal += lineTotal;

    orderItems.push({
      productId: item.productId,
      productName: product.name,
      imageUrl: product.imageUrls?.[0] ?? '',
      quantity: item.quantity,
      unitPrice,
      lineTotal,
      pricingTier: qualifiesWholesale ? 'wholesale' : 'retail',
    });
  }

  const taxAmount = Math.round(subtotal * 0.18);
  const deliveryFee = subtotal >= 5000 ? 0 : 199;
  const totalAmount = subtotal + taxAmount + deliveryFee;
  const now = new Date().toISOString();

  const orderPayload: Omit<Order, 'id'> = {
    userId,
    userRole,
    items: orderItems,
    subtotal,
    taxAmount,
    deliveryFee,
    totalAmount,
    shippingAddress: params.shippingAddress,
    orderStatus: 'placed',
    paymentStatus: 'pending',
    createdAt: now,
    updatedAt: now,
  };

  const docRef = await addDoc(collection(db, 'orders'), orderPayload);
  return { ...orderPayload, id: docRef.id };
}

export async function placeOrderCallable(params: {
  items: CartItem[];
  shippingAddress: Address;
  userId?: string;
}): Promise<Order> {
  if (!isFirebaseConfigured || !functions) {
    throw new Error('Firebase is not configured yet.');
  }

  try {
    const createOrderFn = httpsCallable<
      { items: CartItem[]; shippingAddress: Address },
      Order
    >(functions, 'createOrder');

    const result = await createOrderFn({
      items: params.items,
      shippingAddress: params.shippingAddress,
    });
    return result.data;
  } catch (err) {
    if (params.userId) {
      return placeOrderSparkFallback(params.userId, {
        items: params.items,
        shippingAddress: params.shippingAddress,
      });
    }
    throw err;
  }
}

export async function fetchMyOrders(userId: string): Promise<Order[]> {
  if (!isFirebaseConfigured || !db || !userId) return [];

  const q = query(collection(db, 'orders'), where('userId', '==', userId));
  const snap = await getDocs(q);

  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<Order, 'id'>), id: d.id }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function cancelMyOrder(orderId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured yet.');
  }
  await updateDoc(doc(db, 'orders', orderId), {
    orderStatus: 'cancelled',
    updatedAt: new Date().toISOString(),
  });
}

export function subscribeMyOrders(
  userId: string,
  onData: (orders: Order[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!isFirebaseConfigured || !db || !userId) {
    onData([]);
    return () => {};
  }

  const q = query(collection(db, 'orders'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as Omit<Order, 'id'>), id: d.id }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (err) => onError(err)
  );
}
