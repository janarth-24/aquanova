import * as crypto from 'node:crypto';
import * as admin from 'firebase-admin';
import { HttpsError, onCall, onRequest } from 'firebase-functions/v2/https';

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();

export const healthCheck = onRequest((_req, res) => {
  res.status(200).json({
    ok: true,
    service: 'califnco-backend',
    timestamp: new Date().toISOString(),
  });
});

interface CreateOrderItemInput {
  productId: string;
  quantity: number;
}

interface AddressInput {
  id?: string;
  label?: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  latitude?: number;
  longitude?: number;
  isDefault?: boolean;
}

export const createOrder = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'You must be signed in to place an order.');
  }

  const uid = request.auth.uid;
  const data = request.data as { items?: CreateOrderItemInput[]; shippingAddress?: AddressInput };
  const rawItems = Array.isArray(data?.items) ? data.items : [];
  const addr = data?.shippingAddress;

  if (rawItems.length === 0) {
    throw new HttpsError('invalid-argument', 'Cart cannot be empty.');
  }

  if (
    !addr ||
    !addr.fullName?.trim() ||
    !addr.phone?.trim() ||
    !addr.street?.trim() ||
    !addr.city?.trim() ||
    !addr.state?.trim() ||
    !addr.postalCode?.trim()
  ) {
    throw new HttpsError('invalid-argument', 'Complete shipping address is required.');
  }

  // Merge duplicate productIds and validate positive integer quantities
  const qtyByProduct = new Map<string, number>();
  for (const item of rawItems) {
    if (!item.productId || typeof item.quantity !== 'number' || !Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new HttpsError('invalid-argument', 'Invalid product or quantity.');
    }
    qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) ?? 0) + item.quantity);
  }

  const orderRef = db.collection('orders').doc();
  const now = new Date().toISOString();

  const createdOrder = await db.runTransaction(async (tx) => {
    const userSnap = await tx.get(db.collection('users').doc(uid));
    const userData = userSnap.data() as
      | { role?: string; dealerDetails?: { approvalStatus?: string } }
      | undefined;

    const isApprovedDealer =
      userData?.role === 'dealer' && userData?.dealerDetails?.approvalStatus === 'approved';
    const userRole: 'customer' | 'dealer' = isApprovedDealer ? 'dealer' : 'customer';

    const orderItems = [];
    let subtotal = 0;

    for (const [productId, quantity] of qtyByProduct.entries()) {
      const productRef = db.collection('products').doc(productId);
      const productSnap = await tx.get(productRef);

      if (!productSnap.exists) {
        throw new HttpsError('not-found', `Product ${productId} not found.`);
      }

      const product = productSnap.data() as {
        name: string;
        isActive: boolean;
        stock: number;
        retailPrice: number;
        wholesalePrice: number;
        minBulkQuantity: number;
        imageUrls?: string[];
      };

      if (!product.isActive) {
        throw new HttpsError('failed-precondition', `${product.name} is no longer available.`);
      }

      if (product.stock < quantity) {
        throw new HttpsError('failed-precondition', `Insufficient stock for ${product.name}.`);
      }

      const qualifiesWholesale = isApprovedDealer && quantity >= (product.minBulkQuantity || 1);
      const unitPrice = qualifiesWholesale ? product.wholesalePrice : product.retailPrice;
      const lineTotal = unitPrice * quantity;
      subtotal += lineTotal;

      tx.update(productRef, {
        stock: product.stock - quantity,
        updatedAt: now,
      });

      orderItems.push({
        productId,
        productName: product.name,
        imageUrl: product.imageUrls?.[0] ?? '',
        quantity,
        unitPrice,
        lineTotal,
        pricingTier: qualifiesWholesale ? 'wholesale' : 'retail',
      });
    }

    const taxAmount = Math.round(subtotal * 0.18);
    const deliveryFee = subtotal >= 5000 ? 0 : 199;
    const totalAmount = subtotal + taxAmount + deliveryFee;

    const orderDoc = {
      id: orderRef.id,
      userId: uid,
      userRole,
      items: orderItems,
      subtotal,
      taxAmount,
      deliveryFee,
      totalAmount,
      shippingAddress: {
        id: addr.id || 'default',
        label: addr.label || 'Delivery',
        fullName: addr.fullName.trim(),
        phone: addr.phone.trim(),
        street: addr.street.trim(),
        city: addr.city.trim(),
        state: addr.state.trim(),
        postalCode: addr.postalCode.trim(),
        latitude: addr.latitude ?? 0,
        longitude: addr.longitude ?? 0,
        isDefault: Boolean(addr.isDefault),
      },
      orderStatus: 'placed',
      paymentStatus: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    tx.set(orderRef, orderDoc);
    return orderDoc;
  });

  return createdOrder;
});

export const applyForDealer = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Please sign in to apply as a dealer.');
  }

  const uid = request.auth.uid;
  const data = request.data as {
    businessName?: string;
    gstNumber?: string;
    licenseNumber?: string;
  };

  const businessName = data?.businessName?.trim() ?? '';
  if (!businessName) {
    throw new HttpsError('invalid-argument', 'Business name is required.');
  }

  const now = new Date().toISOString();
  const userRef = db.collection('users').doc(uid);
  const userSnap = await userRef.get();

  if (!userSnap.exists) {
    throw new HttpsError('not-found', 'User profile not found.');
  }

  const existing = userSnap.data() as { role?: string };
  if (existing.role === 'admin') {
    throw new HttpsError('failed-precondition', 'Admin accounts cannot apply as dealers.');
  }

  const dealerDetails = {
    businessName,
    gstNumber: data?.gstNumber?.trim() || '',
    licenseNumber: data?.licenseNumber?.trim() || '',
    approvalStatus: 'pending',
    rejectionReason: '',
  };

  await userRef.update({
    dealerDetails,
    updatedAt: now,
  });

  return { ok: true, dealerDetails };
});

export const reviewDealerApplication = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const callerSnap = await db.collection('users').doc(request.auth.uid).get();
  const caller = callerSnap.data() as { role?: string } | undefined;
  if (!caller || caller.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Only admins can review dealer applications.');
  }

  const data = request.data as {
    targetUid?: string;
    decision?: 'approved' | 'rejected';
    rejectionReason?: string;
  };

  if (!data?.targetUid || (data.decision !== 'approved' && data.decision !== 'rejected')) {
    throw new HttpsError('invalid-argument', 'Valid targetUid and decision are required.');
  }

  const targetRef = db.collection('users').doc(data.targetUid);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) {
    throw new HttpsError('not-found', 'Target user not found.');
  }

  const now = new Date().toISOString();
  const nextRole = data.decision === 'approved' ? 'dealer' : 'customer';

  await targetRef.update({
    role: nextRole,
    'dealerDetails.approvalStatus': data.decision,
    'dealerDetails.rejectionReason':
      data.decision === 'rejected' ? data.rejectionReason?.trim() || 'Application declined.' : '',
    'dealerDetails.reviewedAt': now,
    updatedAt: now,
  });

  return { ok: true, decision: data.decision, role: nextRole };
});

export const createRazorpayOrder = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in required to initiate payment.');
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new HttpsError(
      'failed-precondition',
      'Razorpay test keys are not configured in backend/functions/.env.'
    );
  }

  const data = request.data as { orderId?: string };
  const orderId = data?.orderId?.trim();
  if (!orderId) {
    throw new HttpsError('invalid-argument', 'orderId is required.');
  }

  const orderRef = db.collection('orders').doc(orderId);
  const orderSnap = await orderRef.get();
  if (!orderSnap.exists) {
    throw new HttpsError('not-found', 'Order not found.');
  }

  const order = orderSnap.data() as {
    userId: string;
    totalAmount: number;
    paymentStatus: string;
  };

  if (order.userId !== request.auth.uid) {
    throw new HttpsError('permission-denied', 'You can only pay for your own orders.');
  }

  if (order.paymentStatus === 'paid') {
    throw new HttpsError('failed-precondition', 'Order is already paid.');
  }

  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  const amountPaise = Math.round(order.totalAmount * 100);

  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authHeader}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: amountPaise,
      currency: 'INR',
      receipt: orderId,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new HttpsError('internal', `Razorpay order creation failed: ${errText}`);
  }

  const rzpOrder = (await response.json()) as { id: string; amount: number; currency: string };
  await orderRef.update({
    razorpayOrderId: rzpOrder.id,
    updatedAt: new Date().toISOString(),
  });

  return {
    razorpayOrderId: rzpOrder.id,
    amount: rzpOrder.amount,
    currency: rzpOrder.currency,
    keyId,
  };
});

export const verifyRazorpayPayment = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in required.');
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    throw new HttpsError('failed-precondition', 'Razorpay secret not configured.');
  }

  const data = request.data as {
    orderId?: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
  };

  if (
    !data?.orderId ||
    !data?.razorpayOrderId ||
    !data?.razorpayPaymentId ||
    !data?.razorpaySignature
  ) {
    throw new HttpsError('invalid-argument', 'Missing payment verification fields.');
  }

  const orderRef = db.collection('orders').doc(data.orderId);
  const orderSnap = await orderRef.get();
  if (!orderSnap.exists) {
    throw new HttpsError('not-found', 'Order not found.');
  }

  const order = orderSnap.data() as { userId: string; razorpayOrderId?: string };
  if (order.userId !== request.auth.uid) {
    throw new HttpsError('permission-denied', 'Unauthorized order access.');
  }
  if (order.razorpayOrderId !== data.razorpayOrderId) {
    throw new HttpsError('invalid-argument', 'Razorpay order ID mismatch.');
  }

  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${data.razorpayOrderId}|${data.razorpayPaymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const receivedBuf = Buffer.from(data.razorpaySignature, 'utf8');
  const isValid =
    expectedBuf.length === receivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, receivedBuf);

  const now = new Date().toISOString();
  if (!isValid) {
    await orderRef.update({ paymentStatus: 'failed', updatedAt: now });
    throw new HttpsError('permission-denied', 'Invalid Razorpay payment signature.');
  }

  await orderRef.update({
    paymentStatus: 'paid',
    orderStatus: 'confirmed',
    razorpayPaymentId: data.razorpayPaymentId,
    updatedAt: now,
  });

  return { ok: true, paymentStatus: 'paid', orderStatus: 'confirmed' };
});

export const sendNotification = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const callerSnap = await db.collection('users').doc(request.auth.uid).get();
  const caller = callerSnap.data() as { role?: string } | undefined;
  if (!caller || caller.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Only admins can send notifications.');
  }

  const data = request.data as {
    userId?: string;
    title?: string;
    body?: string;
    type?: 'order' | 'dealer' | 'service' | 'system';
  };

  if (!data?.userId?.trim() || !data?.title?.trim() || !data?.body?.trim()) {
    throw new HttpsError('invalid-argument', 'userId, title, and body are required.');
  }

  const now = new Date().toISOString();
  const notifRef = db.collection('notifications').doc();
  const notifDoc = {
    id: notifRef.id,
    userId: data.userId.trim(),
    title: data.title.trim(),
    body: data.body.trim(),
    type: data.type ?? 'system',
    isRead: false,
    createdAt: now,
  };

  await notifRef.set(notifDoc);

  // Optional FCM Push + Email/SMS Webhook dispatch
  const targetSnap = await db.collection('users').doc(notifDoc.userId).get();
  const targetUser = targetSnap.data() as {
    email?: string;
    phone?: string;
    fcmTokens?: string[];
  } | undefined;

  let fcmSent = 0;
  if (targetUser?.fcmTokens && targetUser.fcmTokens.length > 0) {
    const fcmRes = await admin.messaging().sendEachForMulticast({
      tokens: targetUser.fcmTokens,
      notification: { title: notifDoc.title, body: notifDoc.body },
    });
    fcmSent = fcmRes.successCount;
  }

  if (process.env.EMAIL_WEBHOOK_URL && targetUser?.email) {
    await fetch(process.env.EMAIL_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: targetUser.email, subject: notifDoc.title, text: notifDoc.body }),
    }).catch(() => {});
  }

  if (process.env.SMS_WEBHOOK_URL && targetUser?.phone) {
    await fetch(process.env.SMS_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: targetUser.phone, message: `${notifDoc.title}: ${notifDoc.body}` }),
    }).catch(() => {});
  }

  return { ok: true, id: notifDoc.id, fcmSent };
});
