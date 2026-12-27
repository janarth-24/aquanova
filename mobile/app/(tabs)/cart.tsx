import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useCart } from '@/hooks/useCart';
import { formatINR } from '@/services/productService';

export default function CartScreen() {
  const router = useRouter();
  const { items, estimatedSubtotal, updateQuantity, removeItem, getUnitPrice } = useCart();

  if (items.length === 0) {
    return (
      <View style={styles.center}>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Your Cart is Empty</Text>
          <Text style={styles.muted}>
            Browse our RO + UV water purifiers to add items to your cart.
          </Text>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => router.push('/(tabs)/catalog')}
          >
            <Text style={styles.primaryText}>Browse Purifiers</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.product.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const { unitPrice, tier } = getUnitPrice(item);
          return (
            <View style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <Text style={styles.itemTitle}>{item.product.name}</Text>
                <Pressable onPress={() => removeItem(item.product.id)}>
                  <Text style={styles.removeText}>Remove</Text>
                </Pressable>
              </View>

              <View style={styles.priceRow}>
                <Text style={styles.unitPrice}>{formatINR(unitPrice)} / unit</Text>
                <Text style={styles.tierBadge}>
                  {tier === 'wholesale' ? 'Wholesale' : 'Retail'}
                </Text>
              </View>

              <View style={styles.qtyRow}>
                <View style={styles.qtyControls}>
                  <Pressable
                    style={styles.qtyBtn}
                    onPress={() => updateQuantity(item.product.id, item.quantity - 1)}
                  >
                    <Text style={styles.qtyBtnText}>-</Text>
                  </Pressable>
                  <Text style={styles.qtyValue}>{item.quantity}</Text>
                  <Pressable
                    style={styles.qtyBtn}
                    onPress={() => updateQuantity(item.product.id, item.quantity + 1)}
                  >
                    <Text style={styles.qtyBtnText}>+</Text>
                  </Pressable>
                </View>

                <Text style={styles.lineTotal}>
                  {formatINR(unitPrice * item.quantity)}
                </Text>
              </View>
            </View>
          );
        }}
      />

      <View style={styles.footer}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Estimated Subtotal</Text>
          <Text style={styles.totalAmount}>{formatINR(estimatedSubtotal)}</Text>
        </View>
        <Text style={styles.noteText}>
          Final tax & pricing are verified securely on the server at checkout.
        </Text>
        <Pressable
          style={styles.primaryBtn}
          onPress={() => router.push('/checkout')}
        >
          <Text style={styles.primaryText}>Proceed to Checkout</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f1f5f9' },
  center: { flex: 1, backgroundColor: '#f1f5f9', justifyContent: 'center', padding: 16 },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
    gap: 10,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  muted: { fontSize: 14, color: '#475569', textAlign: 'center' },
  listContent: {
    padding: 14,
    gap: 12,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  itemCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 8,
  },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a', flex: 1 },
  removeText: { fontSize: 13, fontWeight: '600', color: '#dc2626' },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  unitPrice: { fontSize: 14, color: '#475569' },
  tierBadge: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0284c7',
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  qtyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qtyBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fafc',
  },
  qtyBtnText: { fontSize: 18, fontWeight: '700', color: '#0f172a' },
  qtyValue: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  lineTotal: { fontSize: 16, fontWeight: '700', color: '#0284c7' },
  footer: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    gap: 8,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 15, fontWeight: '600', color: '#334155' },
  totalAmount: { fontSize: 20, fontWeight: '700', color: '#0f172a' },
  noteText: { fontSize: 12, color: '#64748b' },
  primaryBtn: {
    backgroundColor: '#0284c7',
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 18,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
});
