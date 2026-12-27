import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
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
import { useCart } from '@/hooks/useCart';
import { fetchSavedAddresses } from '@/services/addressService';
import { placeOrderCallable } from '@/services/orderService';
import { createRazorpayOrderCallable } from '@/services/paymentService';
import { formatINR } from '@/services/productService';

export default function CheckoutScreen() {
  const router = useRouter();
  const { user, profile } = useMobileAuth();
  const { items, estimatedSubtotal, getUnitPrice, clearCart } = useCart();

  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [fullName, setFullName] = useState(profile?.displayName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [latitude, setLatitude] = useState(0);
  const [longitude, setLongitude] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    void fetchSavedAddresses(user.uid).then(setSavedAddresses).catch(() => {});
  }, [user]);

  const applySavedAddress = (addr: Address) => {
    setFullName(addr.fullName);
    setPhone(addr.phone);
    setStreet(addr.street);
    setCity(addr.city);
    setStateName(addr.state);
    setPostalCode(addr.postalCode);
    setLatitude(addr.latitude);
    setLongitude(addr.longitude);
  };

  const handlePlaceOrder = async () => {
    setError(null);

    if (!user) {
      router.push('/auth');
      return;
    }

    if (items.length === 0) {
      setError('Your cart is empty.');
      return;
    }

    if (
      !fullName.trim() ||
      !phone.trim() ||
      !street.trim() ||
      !city.trim() ||
      !stateName.trim() ||
      !postalCode.trim()
    ) {
      setError('Please complete all delivery address fields.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await placeOrderCallable({
        userId: user.uid,
        items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
        shippingAddress: {
          id: 'checkout',
          label: 'Delivery',
          fullName: fullName.trim(),
          phone: phone.trim(),
          street: street.trim(),
          city: city.trim(),
          state: stateName.trim(),
          postalCode: postalCode.trim(),
          latitude,
          longitude,
          isDefault: true,
        },
      });

      clearCart();
      setPlacedOrderId(order.id);

      try {
        const rzp = await createRazorpayOrderCallable(order.id);
        if (Platform.OS !== 'web') {
          Alert.alert(
            'Order & Razorpay Test Order Ready',
            `Order #${order.id.slice(0, 8)} (${formatINR(order.totalAmount)})\nRazorpay Order: ${rzp.razorpayOrderId}`,
            [{ text: 'View Orders', onPress: () => router.replace('/orders') }]
          );
        }
      } catch {
        if (Platform.OS !== 'web') {
          Alert.alert(
            'Order Placed (Payment Pending)',
            `Order #${order.id.slice(0, 8)} created for ${formatINR(order.totalAmount)}.`,
            [{ text: 'View Orders', onPress: () => router.replace('/orders') }]
          );
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to place order.';
      setError(
        msg.includes('internal') || msg.includes('not-found') || msg.includes('CORS')
          ? 'Cloud Function "createOrder" is not deployed yet. Deploy backend/functions (Firebase Blaze plan) to place orders.'
          : msg
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      {!user && (
        <View style={styles.warnBox}>
          <Text style={styles.warnText}>Please sign in before placing your order.</Text>
          <Pressable style={styles.signInBtn} onPress={() => router.push('/auth')}>
            <Text style={styles.signInText}>Sign In</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Delivery Address</Text>

        {savedAddresses.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>
            {savedAddresses.map((addr) => (
              <Pressable
                key={addr.id}
                style={[styles.signInBtn, { marginRight: 8 }]}
                onPress={() => applySavedAddress(addr)}
              >
                <Text style={styles.signInText}>Use {addr.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <Text style={styles.label}>Full Name</Text>
        <TextInput style={styles.input} value={fullName} onChangeText={setFullName} placeholder="Recipient name" placeholderTextColor="#94a3b8" />

        <Text style={styles.label}>Phone Number</Text>
        <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="+91 98765 43210" placeholderTextColor="#94a3b8" keyboardType="phone-pad" />

        <Text style={styles.label}>Street / House No.</Text>
        <TextInput style={styles.input} value={street} onChangeText={setStreet} placeholder="123 Main Street, Apartment 4B" placeholderTextColor="#94a3b8" />

        <Text style={styles.label}>City</Text>
        <TextInput style={styles.input} value={city} onChangeText={setCity} placeholder="City" placeholderTextColor="#94a3b8" />

        <Text style={styles.label}>State</Text>
        <TextInput style={styles.input} value={stateName} onChangeText={setStateName} placeholder="State" placeholderTextColor="#94a3b8" />

        <Text style={styles.label}>Postal Code</Text>
        <TextInput style={styles.input} value={postalCode} onChangeText={setPostalCode} placeholder="600001" placeholderTextColor="#94a3b8" keyboardType="number-pad" />
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Order Summary</Text>
        {items.map((item) => {
          const { unitPrice } = getUnitPrice(item);
          return (
            <View key={item.product.id} style={styles.summaryRow}>
              <Text style={styles.summaryName}>
                {item.product.name} × {item.quantity}
              </Text>
              <Text style={styles.summaryPrice}>{formatINR(unitPrice * item.quantity)}</Text>
            </View>
          );
        })}

        <View style={styles.divider} />

        <View style={styles.summaryRow}>
          <Text style={styles.totalLabel}>Estimated Subtotal</Text>
          <Text style={styles.totalValue}>{formatINR(estimatedSubtotal)}</Text>
        </View>

        <Pressable
          style={[styles.primaryBtn, submitting && styles.disabledBtn]}
          onPress={() => void handlePlaceOrder()}
          disabled={submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.primaryText}>
              {user ? 'Place Order' : 'Sign In to Place Order'}
            </Text>
          )}
        </Pressable>

        {placedOrderId && (
          <View style={styles.successBox}>
            <Text style={styles.successText}>
              Order #{placedOrderId.slice(0, 8)} placed!
            </Text>
            <Pressable style={styles.signInBtn} onPress={() => router.replace('/orders')}>
              <Text style={styles.signInText}>View My Orders →</Text>
            </Pressable>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f1f5f9' },
  container: { padding: 16, gap: 14 },
  warnBox: {
    backgroundColor: '#fffbeb',
    borderColor: '#fde68a',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  warnText: { fontSize: 13, color: '#92400e', fontWeight: '600' },
  signInBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#0284c7',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
  },
  signInText: { color: '#ffffff', fontWeight: '600', fontSize: 13 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 6,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#0f172a', marginBottom: 4 },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
  },
  errorText: { fontSize: 13, color: '#b91c1c' },
  label: { fontSize: 13, fontWeight: '600', color: '#334155', marginTop: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 15,
    backgroundColor: '#ffffff',
    color: '#0f172a',
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  summaryName: { fontSize: 14, color: '#334155', flex: 1 },
  summaryPrice: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  divider: { height: 1, backgroundColor: '#e2e8f0', marginVertical: 6 },
  totalLabel: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  totalValue: { fontSize: 18, fontWeight: '700', color: '#0284c7' },
  primaryBtn: {
    marginTop: 12,
    backgroundColor: '#0284c7',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  disabledBtn: { opacity: 0.65 },
  primaryText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  successBox: {
    marginTop: 10,
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  successText: { fontSize: 14, fontWeight: '700', color: '#047857' },
});
