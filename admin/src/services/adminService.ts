import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import type {
  Category,
  Order,
  OrderStatus,
  Product,
  ServiceBooking,
  ServiceStatus,
  UserProfile,
} from '@shared/types';
import { db, functions } from './firebase';

function requireDb() {
  if (!db) throw new Error('Firebase Firestore is not configured.');
  return db;
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export async function fetchAllCategories(): Promise<Category[]> {
  const snap = await getDocs(collection(requireDb(), 'categories'));
  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<Category, 'id'>), id: d.id }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function createCategory(input: {
  name: string;
  description?: string;
}): Promise<void> {
  const name = input.name.trim();
  if (!name) throw new Error('Category name is required.');

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const now = new Date().toISOString();

  await addDoc(collection(requireDb(), 'categories'), {
    name,
    slug,
    description: input.description?.trim() || '',
    isActive: true,
    createdAt: now,
  });
}

export async function toggleCategoryActive(id: string, nextActive: boolean): Promise<void> {
  await updateDoc(doc(requireDb(), 'categories', id), { isActive: nextActive });
}

export async function fetchAllProducts(): Promise<Product[]> {
  const snap = await getDocs(collection(requireDb(), 'products'));
  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<Product, 'id'>), id: d.id }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createProduct(input: {
  name: string;
  categoryId: string;
  description: string;
  retailPrice: number;
  wholesalePrice: number;
  minBulkQuantity: number;
  stock: number;
  imageUrl?: string;
}): Promise<void> {
  const name = input.name.trim();
  if (!name || !input.categoryId) {
    throw new Error('Product name and category are required.');
  }
  if (input.retailPrice < 0 || input.wholesalePrice < 0 || input.stock < 0) {
    throw new Error('Prices and stock must be zero or positive.');
  }

  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const now = new Date().toISOString();

  await addDoc(collection(requireDb(), 'products'), {
    name,
    slug,
    categoryId: input.categoryId,
    description: input.description.trim(),
    specifications: {},
    retailPrice: input.retailPrice,
    wholesalePrice: input.wholesalePrice,
    minBulkQuantity: Math.max(1, input.minBulkQuantity),
    stock: input.stock,
    imageUrls: input.imageUrl?.trim() ? [input.imageUrl.trim()] : [],
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });
}

export async function updateProductFields(
  id: string,
  fields: Partial<Pick<Product, 'name' | 'retailPrice' | 'wholesalePrice' | 'minBulkQuantity' | 'stock' | 'isActive'>>
): Promise<void> {
  await updateDoc(doc(requireDb(), 'products', id), {
    ...fields,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteProduct(id: string): Promise<void> {
  await deleteDoc(doc(requireDb(), 'products', id));
}

export async function fetchAllOrders(): Promise<Order[]> {
  const snap = await getDocs(collection(requireDb(), 'orders'));
  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<Order, 'id'>), id: d.id }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function updateOrderStatus(orderId: string, orderStatus: OrderStatus): Promise<void> {
  await updateDoc(doc(requireDb(), 'orders', orderId), {
    orderStatus,
    updatedAt: new Date().toISOString(),
  });
}

export function subscribeAllProducts(
  onData: (products: Product[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!db) {
    onData([]);
    return () => {};
  }
  return onSnapshot(
    collection(db, 'products'),
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as Omit<Product, 'id'>), id: d.id }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (err) => onError(err)
  );
}

export function subscribeAllOrders(
  onData: (orders: Order[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!db) {
    onData([]);
    return () => {};
  }
  return onSnapshot(
    collection(db, 'orders'),
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as Omit<Order, 'id'>), id: d.id }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (err) => onError(err)
  );
}

export async function fetchAllUsers(): Promise<UserProfile[]> {
  const snap = await getDocs(collection(requireDb(), 'users'));
  return snap.docs
    .map((d) => d.data() as UserProfile)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

export async function reviewDealerApplication(params: {
  targetUid: string;
  decision: 'approved' | 'rejected';
  rejectionReason?: string;
}): Promise<void> {
  try {
    if (!functions) throw new Error('Functions not configured');
    const fn = httpsCallable(functions, 'reviewDealerApplication');
    await fn(params);
  } catch {
    const now = new Date().toISOString();
    await updateDoc(doc(requireDb(), 'users', params.targetUid), {
      role: params.decision === 'approved' ? 'dealer' : 'customer',
      'dealerDetails.approvalStatus': params.decision,
      'dealerDetails.rejectionReason':
        params.decision === 'rejected' ? params.rejectionReason?.trim() || 'Application declined.' : '',
      'dealerDetails.reviewedAt': now,
      updatedAt: now,
    });
  }
}

export function subscribeAllServiceBookings(
  onData: (bookings: ServiceBooking[]) => void,
  onError: (err: Error) => void
): () => void {
  if (!db) {
    onData([]);
    return () => {};
  }
  return onSnapshot(
    collection(db, 'serviceBookings'),
    (snap) => {
      const list = snap.docs
        .map((d) => ({ ...(d.data() as Omit<ServiceBooking, 'id'>), id: d.id }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(list);
    },
    (err) => onError(err)
  );
}

export async function updateServiceBooking(
  bookingId: string,
  fields: { status: ServiceStatus; technicianName?: string }
): Promise<void> {
  await updateDoc(doc(requireDb(), 'serviceBookings', bookingId), {
    ...fields,
    updatedAt: new Date().toISOString(),
  });
}

export async function sendAdminNotification(params: {
  userId: string;
  title: string;
  body: string;
  type: 'order' | 'dealer' | 'service' | 'system';
}): Promise<void> {
  try {
    if (!functions) throw new Error('Functions not configured');
    const fn = httpsCallable(functions, 'sendNotification');
    await fn(params);
  } catch {
    const now = new Date().toISOString();
    await addDoc(collection(requireDb(), 'notifications'), {
      userId: params.userId.trim(),
      title: params.title.trim(),
      body: params.body.trim(),
      type: params.type,
      isRead: false,
      createdAt: now,
    });
  }
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function formatCategoryLabel(categoryId: string): string {
  const labels: Record<string, string> = {
    cat_ro: 'RO Purifiers',
    cat_ro_uv: 'RO + UV Purifiers',
    cat_ro_uv_uf: 'RO + UV + UF Purifiers',
    cat_uv: 'UV Purifiers',
    cat_uf: 'UF Purifiers',
    cat_ro_uf: 'RO + UF Purifiers',
    cat_commercial: 'Commercial & Industrial RO',
    cat_spare: 'Spare Parts',
    cat_accessory: 'Accessories & Kits',
  };
  return (
    labels[categoryId] ||
    categoryId.replace(/^cat_/, '').replace(/_/g, ' ').toUpperCase()
  );
}

export async function bulkImportProductsFromCsv(
  rawCsv: string
): Promise<{ productsAdded: number; categoriesCreated: number; duplicatesSkipped: number }> {
  const firestore = requireDb();
  const cleaned = rawCsv.replace(/^\uFEFF/, '').trim();
  const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error('CSV must include a header row and at least one product row.');
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (key: string) => headers.indexOf(key.toLowerCase());

  const nameIdx = idx('name');
  const catIdx = idx('categoryId');
  const descIdx = idx('description');
  const retailIdx = idx('retailPrice');
  const wholesaleIdx = idx('wholesalePrice');
  const minBulkIdx = idx('minBulkQuantity');
  const stockIdx = idx('stock');
  const imgIdx = idx('imageUrl');

  if (nameIdx === -1 || catIdx === -1 || retailIdx === -1) {
    throw new Error('CSV header must include name, categoryId, and retailPrice.');
  }

  const [existingCatsList, existingProductsList] = await Promise.all([
    fetchAllCategories(),
    fetchAllProducts(),
  ]);
  const existingCats = new Set(existingCatsList.map((c) => c.id));
  const existingSlugs = new Set(existingProductsList.map((p) => p.slug));
  const newCategoryIds = new Set<string>();
  const now = new Date().toISOString();

  const batch = writeBatch(firestore);
  let productsAdded = 0;
  let duplicatesSkipped = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const name = cols[nameIdx]?.trim();
    const categoryId = cols[catIdx]?.trim();
    if (!name || !categoryId) continue;

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    if (existingSlugs.has(slug)) {
      duplicatesSkipped++;
      continue;
    }
    existingSlugs.add(slug);

    if (!existingCats.has(categoryId) && !newCategoryIds.has(categoryId)) {
      newCategoryIds.add(categoryId);
      await setDoc(doc(firestore, 'categories', categoryId), {
        name: formatCategoryLabel(categoryId),
        slug: categoryId.replace(/_/g, '-'),
        description: `${formatCategoryLabel(categoryId)} category`,
        isActive: true,
        createdAt: now,
      });
    }

    const rawImg = imgIdx >= 0 ? cols[imgIdx]?.trim() || '' : '';
    const imageUrls =
      rawImg.startsWith('http://') || rawImg.startsWith('https://')
        ? [rawImg]
        : rawImg
          ? [`/products/${rawImg.replace(/^\/?products\//, '')}`]
          : [];

    const prodRef = doc(collection(firestore, 'products'));
    batch.set(prodRef, {
      name,
      slug,
      categoryId,
      description: descIdx >= 0 ? cols[descIdx]?.trim() || '' : '',
      specifications: {},
      retailPrice: Number(cols[retailIdx]) || 0,
      wholesalePrice: wholesaleIdx >= 0 ? Number(cols[wholesaleIdx]) || 0 : 0,
      minBulkQuantity: minBulkIdx >= 0 ? Math.max(1, Number(cols[minBulkIdx]) || 1) : 1,
      stock: stockIdx >= 0 ? Math.max(0, Number(cols[stockIdx]) || 0) : 0,
      imageUrls,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
    productsAdded++;
  }

  if (productsAdded === 0 && duplicatesSkipped === 0) {
    throw new Error('No valid product rows found in CSV.');
  }

  if (productsAdded > 0) {
    await batch.commit();
  }
  return { productsAdded, categoriesCreated: newCategoryIds.size, duplicatesSkipped };
}

export async function linkSequentialProductImages(): Promise<number> {
  const firestore = requireDb();
  const products = await fetchAllProducts();
  const sorted = [...products].sort((a, b) => a.name.localeCompare(b.name));
  const batch = writeBatch(firestore);
  const now = new Date().toISOString();
  let updated = 0;

  sorted.forEach((p, idx) => {
    if (p.imageUrls && p.imageUrls.length > 0) return;
    const num = String((idx % 50) + 1).padStart(3, '0');
    batch.update(doc(firestore, 'products', p.id), {
      imageUrls: [`/products/WP${num}.jpg`],
      updatedAt: now,
    });
    updated++;
  });

  if (updated > 0) {
    await batch.commit();
  }
  return updated;
}
