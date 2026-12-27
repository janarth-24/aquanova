import { useCallback, useEffect, useState } from 'react';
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
import type { Address } from '@shared/types';
import { useMobileAuth } from '@/hooks/useAuth';
import {
  deleteUserAddress,
  fetchSavedAddresses,
  saveUserAddress,
  searchAddressOSM,
  type OsmSearchResult,
} from '@/services/addressService';

export default function AddressesScreen() {
  const router = useRouter();
  const { user, profile } = useMobileAuth();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [searchText, setSearchText] = useState('');
  const [osmResults, setOsmResults] = useState<OsmSearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  const [label, setLabel] = useState('Home');
  const [fullName, setFullName] = useState(profile?.displayName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [latitude, setLatitude] = useState(0);
  const [longitude, setLongitude] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadAddresses = useCallback(async () => {
    if (!user) return;
    try {
      setAddresses(await fetchSavedAddresses(user.uid));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load addresses.');
    }
  }, [user]);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Sign in to manage delivery addresses.</Text>
        <Pressable style={styles.primaryBtn} onPress={() => router.push('/auth')}>
          <Text style={styles.primaryText}>Sign In</Text>
        </Pressable>
      </View>
    );
  }

  const handleSearchOSM = async () => {
    setError(null);
    setSearching(true);
    try {
      const results = await searchAddressOSM(searchText);
      setOsmResults(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OpenStreetMap search failed.');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectOSM = (item: OsmSearchResult) => {
    setStreet(item.street);
    setCity(item.city);
    setStateName(item.state);
    setPostalCode(item.postalCode);
    setLatitude(item.latitude);
    setLongitude(item.longitude);
    setOsmResults([]);
  };

  const handleSave = async () => {
    setError(null);
    if (!fullName.trim() || !phone.trim() || !street.trim() || !city.trim() || !stateName.trim() || !postalCode.trim()) {
      setError('Please fill in all address fields.');
      return;
    }

    setSaving(true);
    setSuccessMsg(null);
    try {
      await saveUserAddress(user.uid, {
        label: label.trim() || 'Home',
        fullName: fullName.trim(),
        phone: phone.trim(),
        street: street.trim(),
        city: city.trim(),
        state: stateName.trim(),
        postalCode: postalCode.trim(),
        latitude,
        longitude,
        isDefault: addresses.length === 0,
      });
      setStreet('');
      setCity('');
      setStateName('');
      setPostalCode('');
      setLatitude(0);
      setLongitude(0);
      await loadAddresses();
      setSuccessMsg('Address saved with OpenStreetMap coordinates!');
      Alert.alert('Saved', 'Address saved with OpenStreetMap coordinates.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save address.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Search Address (OpenStreetMap)</Text>
        <View style={styles.searchRow}>
          <TextInput
            style={[styles.input, styles.flex1]}
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Search area, street, or city..."
          />
          <Pressable style={styles.searchBtn} onPress={() => void handleSearchOSM()}>
            {searching ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text style={styles.searchBtnText}>Find</Text>
            )}
          </Pressable>
        </View>

        {osmResults.map((res) => (
          <Pressable
            key={res.placeId}
            style={styles.osmResult}
            onPress={() => handleSelectOSM(res)}
          >
            <Text style={styles.osmText}>{res.displayName}</Text>
            <Text style={styles.osmCoords}>
              Lat: {res.latitude.toFixed(4)}, Lng: {res.longitude.toFixed(4)}
            </Text>
          </Pressable>
        ))}

        {error && <Text style={styles.errorText}>{error}</Text>}
        {successMsg && <Text style={styles.osmCoords}>{successMsg}</Text>}

        <Text style={styles.label}>Label (Home / Office / Warehouse)</Text>
        <TextInput style={styles.input} value={label} onChangeText={setLabel} />

        <Text style={styles.label}>Full Name</Text>
        <TextInput style={styles.input} value={fullName} onChangeText={setFullName} />

        <Text style={styles.label}>Phone</Text>
        <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />

        <Text style={styles.label}>Street</Text>
        <TextInput style={styles.input} value={street} onChangeText={setStreet} />

        <Text style={styles.label}>City</Text>
        <TextInput style={styles.input} value={city} onChangeText={setCity} />

        <Text style={styles.label}>State</Text>
        <TextInput style={styles.input} value={stateName} onChangeText={setStateName} />

        <Text style={styles.label}>Postal Code</Text>
        <TextInput style={styles.input} value={postalCode} onChangeText={setPostalCode} keyboardType="number-pad" />

        {latitude !== 0 && (
          <Text style={styles.osmCoords}>
            Pinned Coordinates: {latitude.toFixed(5)}, {longitude.toFixed(5)}
          </Text>
        )}

        <Pressable
          style={[styles.primaryBtn, saving && styles.disabledBtn]}
          disabled={saving}
          onPress={() => void handleSave()}
        >
          <Text style={styles.primaryText}>{saving ? 'Saving...' : 'Save Address'}</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>Saved Addresses ({addresses.length})</Text>
      {addresses.map((addr) => (
        <View key={addr.id} style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.addrLabel}>{addr.label}</Text>
            <Pressable onPress={() => void deleteUserAddress(user.uid, addr.id).then(() => loadAddresses())}>
              <Text style={styles.deleteText}>Delete</Text>
            </Pressable>
          </View>
          <Text style={styles.muted}>{addr.fullName} · {addr.phone}</Text>
          <Text style={styles.muted}>
            {addr.street}, {addr.city}, {addr.state} - {addr.postalCode}
          </Text>
          {addr.latitude !== 0 && (
            <Text style={styles.osmCoords}>
              GPS: {addr.latitude.toFixed(4)}, {addr.longitude.toFixed(4)}
            </Text>
          )}
        </View>
      ))}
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
    gap: 6,
  },
  title: { fontSize: 17, fontWeight: '700', color: '#0f172a', marginBottom: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginTop: 4 },
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  flex1: { flex: 1 },
  searchBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 10,
  },
  searchBtnText: { color: '#ffffff', fontWeight: '700' },
  osmResult: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 10,
    gap: 2,
  },
  osmText: { fontSize: 13, color: '#0f172a' },
  osmCoords: { fontSize: 11, color: '#0284c7', fontWeight: '600' },
  label: { fontSize: 12, fontWeight: '600', color: '#334155', marginTop: 4 },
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
  primaryBtn: {
    marginTop: 10,
    backgroundColor: '#0284c7',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  disabledBtn: { opacity: 0.65 },
  primaryText: { color: '#ffffff', fontWeight: '700', fontSize: 15 },
  errorText: { fontSize: 13, color: '#b91c1c' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addrLabel: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  deleteText: { fontSize: 13, fontWeight: '600', color: '#dc2626' },
  muted: { fontSize: 13, color: '#475569' },
});
