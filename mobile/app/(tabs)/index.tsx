import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMobileAuth } from '@/hooks/useAuth';
import { useCart } from '@/hooks/useCart';

const QUICK_MODULES = [
  {
    title: 'RO + UV Water Purifiers',
    subtitle: 'Explore 50+ home & commercial purifiers',
    status: 'Shop Catalog',
    route: '/(tabs)/catalog',
  },
  {
    title: 'My Cart & Checkout',
    subtitle: 'Review items, pin address, place order',
    status: 'Open Cart',
    route: '/(tabs)/cart',
  },
  {
    title: 'My Orders & Tracking',
    subtitle: 'Track live purifier delivery status',
    status: 'View Orders',
    route: '/orders',
  },
  {
    title: 'Dealer Wholesale Portal',
    subtitle: 'Apply as a dealer or access bulk pricing',
    status: 'Open Dealer Portal',
    route: '/dealer',
  },
  {
    title: 'Book Installation / AMC',
    subtitle: 'Schedule technician visit or filter change',
    status: 'Book Service',
    route: '/services',
  },
];

export default function CustomerDashboardScreen() {
  const router = useRouter();
  const { profile, loading, isApprovedDealer } = useMobileAuth();
  const { itemCount } = useCart();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      {/* Amazon/Flipkart style top dark header banner */}
      <View style={styles.topStrip}>
        <View>
          <Text style={styles.brandName}>AquaNova</Text>
          <Text style={styles.brandSub}>Pure Water Store</Text>
        </View>
        <View style={styles.topActions}>
          <Pressable style={styles.cartBadge} onPress={() => router.push('/(tabs)/cart')}>
            <Text style={styles.cartBadgeText}>Cart ({itemCount})</Text>
          </Pressable>
          {!profile && !loading && (
            <Pressable style={styles.signInPill} onPress={() => router.push('/auth')}>
              <Text style={styles.signInPillText}>Sign In</Text>
            </Pressable>
          )}
        </View>
      </View>

      <View style={styles.heroCard}>
        <Text style={styles.badge}>DEALS & WHOLESALE STORE</Text>
        <Text style={styles.heroTitle}>
          {loading
            ? 'Loading account...'
            : profile
              ? `Hello, ${profile.displayName}`
              : 'Pure Water for Every Home'}
        </Text>
        <Text style={styles.heroSub}>
          {profile
            ? isApprovedDealer
              ? 'Approved Dealer Account · Wholesale bulk pricing unlocked'
              : 'Free delivery on orders ₹5,000+ · Verified RO, UV & Commercial purifiers'
            : 'Sign in to shop 50+ purifiers, save OpenStreetMap addresses, and track orders.'}
        </Text>

        <View style={styles.heroBtnRow}>
          <Pressable style={styles.amberBtn} onPress={() => router.push('/(tabs)/catalog')}>
            <Text style={styles.amberBtnText}>Shop 50+ Purifiers</Text>
          </Pressable>
          {!profile && !loading && (
            <Pressable style={styles.outlineBtn} onPress={() => router.push('/auth')}>
              <Text style={styles.outlineBtnText}>Sign In / Register</Text>
            </Pressable>
          )}
        </View>
      </View>

      <Text style={styles.sectionTitle}>Shop & Services</Text>
      {QUICK_MODULES.map((item) => (
        <Pressable
          key={item.title}
          style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
          onPress={() => router.push(item.route as never)}
        >
          <View style={styles.cardRow}>
            <View style={styles.cardTextCol}>
              <Text style={styles.cardTitle}>{item.title}</Text>
              <Text style={styles.cardSub}>{item.subtitle}</Text>
              <Text style={styles.cardTag}>{item.status}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f4f7fa' },
  container: {
    padding: 14,
    gap: 12,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  topStrip: {
    backgroundColor: '#0b3954',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandName: { color: '#ffffff', fontSize: 19, fontWeight: '800' },
  brandSub: { color: '#bae6fd', fontSize: 11, fontWeight: '600' },
  topActions: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  cartBadge: {
    backgroundColor: '#0ea5e9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  cartBadgeText: { color: '#ffffff', fontWeight: '700', fontSize: 12 },
  signInPill: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  signInPillText: { color: '#0b3954', fontWeight: '700', fontSize: 12 },
  heroCard: {
    backgroundColor: '#0f4c75',
    borderRadius: 14,
    padding: 20,
    gap: 8,
  },
  badge: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontWeight: '700',
    color: '#bae6fd',
    backgroundColor: 'rgba(186, 230, 253, 0.16)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  heroTitle: { fontSize: 22, fontWeight: '800', color: '#ffffff' },
  heroSub: { fontSize: 13, color: '#e0f2fe', lineHeight: 19 },
  heroBtnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
  amberBtn: {
    backgroundColor: '#0ea5e9',
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  amberBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
  outlineBtn: {
    borderWidth: 1,
    borderColor: '#94a3b8',
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  outlineBtnText: { color: '#ffffff', fontWeight: '600', fontSize: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', marginTop: 4 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 15,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardPressed: { opacity: 0.85, backgroundColor: '#f8fafc' },
  cardRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  cardTextCol: { flex: 1 },
  chevron: { fontSize: 24, color: '#94a3b8', fontWeight: '600' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  cardSub: { fontSize: 13, color: '#475569', marginTop: 3 },
  cardTag: {
    alignSelf: 'flex-start',
    marginTop: 8,
    fontSize: 11,
    fontWeight: '700',
    color: '#2874f0',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
});
