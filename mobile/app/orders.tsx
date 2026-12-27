import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import type { Order, OrderStatus } from '@shared/types';
import { useMobileAuth } from '@/hooks/useAuth';
import { cancelMyOrder, subscribeMyOrders } from '@/services/orderService';
import { formatINR } from '@/services/productService';

const TRACKING_STEPS: OrderStatus[] = [
  'placed',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
];

export default function OrdersScreen() {
  const router = useRouter();
  const { user } = useMobileAuth();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    setError(null);
    setLoading(true);
    const unsubscribe = subscribeMyOrders(
      user.uid,
      (list) => {
        setOrders(list);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [user]);

  if (!user) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Sign in to view your order history and tracking.</Text>
        <Pressable style={styles.btn} onPress={() => router.push('/auth')}>
          <Text style={styles.btnText}>Sign In</Text>
        </Pressable>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0284c7" />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No Orders Yet</Text>
            <Text style={styles.muted}>Your placed water purifier orders will appear here.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const currentStepIdx = TRACKING_STEPS.indexOf(item.orderStatus);
          return (
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.orderId}>Order #{item.id.slice(0, 8)}</Text>
                <Text style={styles.statusBadge}>{item.orderStatus.toUpperCase()}</Text>
              </View>

              <Text style={styles.dateText}>
                {new Date(item.createdAt).toLocaleDateString('en-IN')} · Payment:{' '}
                {item.paymentStatus.toUpperCase()}
              </Text>

              {item.items.map((line) => (
                <Text key={line.productId} style={styles.lineText}>
                  • {line.productName} × {line.quantity} ({formatINR(line.lineTotal)})
                </Text>
              ))}

              <View style={styles.pipelineRow}>
                {TRACKING_STEPS.map((step, idx) => {
                  const active = currentStepIdx >= idx && item.orderStatus !== 'cancelled';
                  return (
                    <View key={step} style={styles.stepCol}>
                      <View style={[styles.dot, active && styles.dotActive]} />
                      <Text style={[styles.stepLabel, active && styles.stepLabelActive]}>
                        {step}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <View style={styles.rowBetween}>
                <Text style={styles.totalLabel}>Total (incl. GST & Delivery)</Text>
                <Text style={styles.totalValue}>{formatINR(item.totalAmount)}</Text>
              </View>

              {item.orderStatus === 'placed' && (
                <Pressable
                  style={styles.cancelBtn}
                  onPress={() =>
                    void cancelMyOrder(item.id).catch((err) =>
                      setError(err instanceof Error ? err.message : 'Unable to cancel order.')
                    )
                  }
                >
                  <Text style={styles.cancelText}>Cancel Order</Text>
                </Pressable>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f1f5f9' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, gap: 12 },
  muted: { fontSize: 14, color: '#64748b', textAlign: 'center' },
  btn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  btnText: { color: '#ffffff', fontWeight: '700' },
  errorBox: { margin: 14, backgroundColor: '#fef2f2', padding: 10, borderRadius: 10 },
  errorText: { color: '#b91c1c', fontSize: 13 },
  listContent: { padding: 14, gap: 12 },
  emptyCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 6,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 8,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderId: { fontSize: 15, fontWeight: '700', color: '#0f172a' },
  statusBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284c7',
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  dateText: { fontSize: 12, color: '#64748b' },
  lineText: { fontSize: 13, color: '#334155' },
  pipelineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  stepCol: { alignItems: 'center', gap: 4, flex: 1 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#cbd5e1' },
  dotActive: { backgroundColor: '#0284c7' },
  stepLabel: { fontSize: 10, color: '#94a3b8', textTransform: 'capitalize' },
  stepLabelActive: { color: '#0284c7', fontWeight: '700' },
  totalLabel: { fontSize: 13, fontWeight: '600', color: '#334155' },
  totalValue: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  cancelBtn: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#ef4444',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  cancelText: { color: '#ef4444', fontWeight: '700', fontSize: 13 },
});
