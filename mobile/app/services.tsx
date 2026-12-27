import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import type { Address, ServiceBooking, ServiceType } from '@shared/types';
import { useMobileAuth } from '@/hooks/useAuth';
import { fetchSavedAddresses } from '@/services/addressService';
import {
  createServiceBooking,
  subscribeMyServiceBookings,
} from '@/services/bookingService';

const SERVICE_TYPES: { key: ServiceType; label: string }[] = [
  { key: 'installation', label: 'Installation' },
  { key: 'repair', label: 'Repair' },
  { key: 'filter_replacement', label: 'Filter Change' },
  { key: 'amc_checkup', label: 'AMC Checkup' },
];

const TIME_SLOTS = [
  '10:00 AM - 12:00 PM',
  '02:00 PM - 04:00 PM',
  '04:00 PM - 06:00 PM',
];

export default function ServicesScreen() {
  const router = useRouter();
  const { user, profile } = useMobileAuth();

  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [serviceType, setServiceType] = useState<ServiceType>('installation');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTime, setPreferredTime] = useState(TIME_SLOTS[0]);
  const [productName, setProductName] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    void fetchSavedAddresses(user.uid)
      .then((list) => {
        setAddresses(list);
        if (list[0]) setSelectedAddress(list[0]);
      })
      .catch(() => {});

    const unsub = subscribeMyServiceBookings(
      user.uid,
      (list) => {
        setBookings(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return unsub;
  }, [user]);

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Sign in to book installation, repair, or AMC services.</Text>
        <Pressable style={styles.primaryBtn} onPress={() => router.push('/auth')}>
          <Text style={styles.primaryText}>Sign In</Text>
        </Pressable>
      </View>
    );
  }

  const handleSubmit = async () => {
    setError(null);
    if (!preferredDate.trim()) {
      setError('Please enter a preferred date (e.g., 2026-12-28).');
      return;
    }

    const addressToUse: Address = selectedAddress ?? {
      id: 'manual',
      label: 'Service Address',
      fullName: profile?.displayName || 'Customer',
      phone: profile?.phone || 'N/A',
      street: 'Saved address not selected',
      city: 'India',
      state: 'IN',
      postalCode: '000000',
      latitude: 0,
      longitude: 0,
      isDefault: false,
    };

    if (!selectedAddress) {
      setError('Please save/select a service address first in Saved Addresses.');
      return;
    }

    setSubmitting(true);
    setSuccessMsg(null);
    try {
      await createServiceBooking({
        userId: user.uid,
        serviceType,
        preferredDate,
        preferredTime,
        productName,
        notes,
        address: addressToUse,
      });
      setPreferredDate('');
      setProductName('');
      setNotes('');
      setSuccessMsg('Service request submitted! You can track it below.');
      Alert.alert('Service Booked', 'Your service request has been submitted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to book service.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Book Purifier Service</Text>

        {error && <Text style={styles.errorText}>{error}</Text>}
        {successMsg && <Text style={styles.techText}>{successMsg}</Text>}

        <Text style={styles.label}>Service Type</Text>
        <View style={styles.chipRow}>
          {SERVICE_TYPES.map((t) => (
            <Pressable
              key={t.key}
              style={[styles.chip, serviceType === t.key && styles.chipActive]}
              onPress={() => setServiceType(t.key)}
            >
              <Text style={[styles.chipText, serviceType === t.key && styles.chipTextActive]}>
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Purifier Model (Optional)</Text>
        <TextInput
          style={styles.input}
          value={productName}
          onChangeText={setProductName}
          placeholder="e.g., Califnco AquaPure 12L"
        />

        <Text style={styles.label}>Preferred Date</Text>
        <TextInput
          style={styles.input}
          value={preferredDate}
          onChangeText={setPreferredDate}
          placeholder="YYYY-MM-DD (e.g., 2026-12-28)"
        />

        <Text style={styles.label}>Preferred Time Slot</Text>
        <View style={styles.chipRow}>
          {TIME_SLOTS.map((slot) => (
            <Pressable
              key={slot}
              style={[styles.chip, preferredTime === slot && styles.chipActive]}
              onPress={() => setPreferredTime(slot)}
            >
              <Text style={[styles.chipText, preferredTime === slot && styles.chipTextActive]}>
                {slot}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Service Address</Text>
        {addresses.length === 0 ? (
          <Pressable style={styles.secondaryBtn} onPress={() => router.push('/addresses')}>
            <Text style={styles.secondaryText}>Add Address in Saved Addresses</Text>
          </Pressable>
        ) : (
          <View style={styles.chipRow}>
            {addresses.map((addr) => (
              <Pressable
                key={addr.id}
                style={[styles.chip, selectedAddress?.id === addr.id && styles.chipActive]}
                onPress={() => setSelectedAddress(addr)}
              >
                <Text
                  style={[
                    styles.chipText,
                    selectedAddress?.id === addr.id && styles.chipTextActive,
                  ]}
                >
                  {addr.label} ({addr.city})
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        <Text style={styles.label}>Issue / Notes (Optional)</Text>
        <TextInput
          style={styles.input}
          value={notes}
          onChangeText={setNotes}
          placeholder="Low water flow, TDS check, filter change..."
        />

        <Pressable
          style={[styles.primaryBtn, submitting && styles.disabledBtn]}
          disabled={submitting}
          onPress={() => void handleSubmit()}
        >
          {submitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.primaryText}>Submit Service Request</Text>
          )}
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>My Service Bookings ({bookings.length})</Text>
      {loading ? (
        <ActivityIndicator color="#0284c7" />
      ) : bookings.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.muted}>No service bookings yet.</Text>
        </View>
      ) : (
        bookings.map((b) => (
          <View key={b.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.bookingTitle}>{b.serviceType.replace('_', ' ').toUpperCase()}</Text>
              <Text style={styles.statusBadge}>{b.status.toUpperCase()}</Text>
            </View>
            <Text style={styles.muted}>
              Preferred Date: {b.preferredDate} {b.preferredTime ? `(${b.preferredTime})` : ''}
            </Text>
            {b.productName ? <Text style={styles.muted}>Model: {b.productName}</Text> : null}
            {b.technicianName ? (
              <Text style={styles.techText}>Assigned Technician: {b.technicianName}</Text>
            ) : null}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f1f5f9' },
  container: { padding: 16, gap: 12 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, gap: 12 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 8,
  },
  title: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginTop: 4 },
  label: { fontSize: 13, fontWeight: '600', color: '#334155', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    backgroundColor: '#ffffff',
    color: '#0f172a',
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  chipActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  chipTextActive: { color: '#ffffff' },
  primaryBtn: {
    marginTop: 8,
    backgroundColor: '#0284c7',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  disabledBtn: { opacity: 0.65 },
  primaryText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: '#0284c7',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  secondaryText: { color: '#0284c7', fontWeight: '600', fontSize: 13 },
  errorText: { fontSize: 13, color: '#b91c1c' },
  muted: { fontSize: 13, color: '#475569' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bookingTitle: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  statusBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284c7',
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  techText: { fontSize: 13, fontWeight: '600', color: '#047857' },
});
