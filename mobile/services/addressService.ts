import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
} from 'firebase/firestore';
import type { Address } from '@shared/types';
import { db, isFirebaseConfigured } from './firebase';

export interface OsmSearchResult {
  placeId: string;
  displayName: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  latitude: number;
  longitude: number;
}

export async function searchAddressOSM(queryText: string): Promise<OsmSearchResult[]> {
  const q = queryText.trim();
  if (!q) return [];

  const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'CalifncoWaterPurifierApp/1.0',
    },
  });

  if (!res.ok) {
    throw new Error('OpenStreetMap address search failed.');
  }

  const rows = (await res.json()) as Array<{
    place_id: number;
    display_name: string;
    lat: string;
    lon: string;
    address?: {
      road?: string;
      suburb?: string;
      city?: string;
      town?: string;
      village?: string;
      state?: string;
      postcode?: string;
    };
  }>;

  return rows.map((row) => ({
    placeId: String(row.place_id),
    displayName: row.display_name,
    street: [row.address?.road, row.address?.suburb].filter(Boolean).join(', ') || row.display_name.split(',')[0] || '',
    city: row.address?.city || row.address?.town || row.address?.village || '',
    state: row.address?.state || '',
    postalCode: row.address?.postcode || '',
    latitude: Number(row.lat),
    longitude: Number(row.lon),
  }));
}

export async function fetchSavedAddresses(userId: string): Promise<Address[]> {
  if (!isFirebaseConfigured || !db || !userId) return [];
  const snap = await getDocs(collection(db, 'users', userId, 'addresses'));
  return snap.docs.map((d) => ({ ...(d.data() as Omit<Address, 'id'>), id: d.id }));
}

export async function saveUserAddress(
  userId: string,
  address: Omit<Address, 'id'>
): Promise<string> {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured yet.');
  }
  const ref = await addDoc(collection(db, 'users', userId, 'addresses'), address);
  return ref.id;
}

export async function deleteUserAddress(userId: string, addressId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await deleteDoc(doc(db, 'users', userId, 'addresses', addressId));
}
